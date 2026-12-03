// Private document storage. STORAGE_DRIVER=local (default, for development)
// or STORAGE_DRIVER=s3 (production, private bucket, access via short-lived links).
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB ?? "10") * 1024 * 1024;

const ALLOWED: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
};

export const ACCEPT_ATTRIBUTE = Object.values(ALLOWED).flat().join(",");

export interface StoredFile {
  storageKey: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  sha256: string;
}

function driver(): "local" | "s3" {
  return process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";
}

function localRoot(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_LOCAL_DIR ?? ".data/uploads");
}

let s3: S3Client | undefined;
function s3Client(): S3Client {
  // Credentials come from the default AWS chain (IAM role on ECS/App Runner).
  s3 ??= new S3Client({ region: process.env.AWS_REGION });
  return s3;
}

function bucket(): string {
  const name = process.env.S3_BUCKET;
  if (!name) throw new Error("S3_BUCKET is not set");
  return name;
}

function hasValidSignature(contentType: string, bytes: Buffer): boolean {
  const starts = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  switch (contentType) {
    case "application/pdf":
      return starts([0x25, 0x50, 0x44, 0x46]); // %PDF
    case "image/png":
      return starts([0x89, 0x50, 0x4e, 0x47]);
    case "image/jpeg":
      return starts([0xff, 0xd8, 0xff]);
    default:
      return starts([0x50, 0x4b, 0x03, 0x04]); // docx/xlsx are zip files
  }
}

export function safeFileName(name: string): string {
  const base = path.basename(name).replace(/[^\w.\- ]+/g, "_").trim();
  return base.slice(-120) || "file";
}

/** Validates a browser upload. Returns an error message, or null when it's acceptable. */
export async function validateUpload(file: File): Promise<string | null> {
  if (file.size === 0) return "The file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return `The file is larger than ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`;
  }
  const ext = path.extname(file.name).toLowerCase();
  const allowedExts = ALLOWED[file.type];
  if (!allowedExts || !allowedExts.includes(ext)) {
    return "Only PDF, PNG, JPG, DOCX and XLSX files are allowed.";
  }
  const head = Buffer.from(await file.slice(0, 8).arrayBuffer());
  if (!hasValidSignature(file.type, head)) {
    return "The file contents don't match its type.";
  }
  return null;
}

export async function storeFile(prefix: string, file: File): Promise<StoredFile> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const originalName = safeFileName(file.name);
  const storageKey = `${prefix}/${randomUUID()}-${originalName}`;

  if (driver() === "s3") {
    await s3Client().send(
      new PutObjectCommand({
        Bucket: bucket(),
        Key: storageKey,
        Body: bytes,
        ContentType: file.type,
        ServerSideEncryption: "AES256",
        ChecksumAlgorithm: "SHA256",
      }),
    );
  } else {
    const target = path.join(localRoot(), storageKey);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }

  return { storageKey, originalName, contentType: file.type, sizeBytes: bytes.length, sha256 };
}

export async function deleteStoredFile(storageKey: string): Promise<void> {
  if (driver() === "s3") {
    await s3Client().send(new DeleteObjectCommand({ Bucket: bucket(), Key: storageKey }));
    return;
  }
  await unlink(path.join(localRoot(), storageKey)).catch(() => undefined);
}

export type FileAccess =
  | { kind: "redirect"; url: string }
  | { kind: "bytes"; body: Buffer };

/** S3: a 5-minute signed link. Local: the file contents. */
export async function getFileAccess(storageKey: string, downloadName: string, contentType: string): Promise<FileAccess> {
  if (driver() === "s3") {
    const url = await getSignedUrl(
      s3Client(),
      new GetObjectCommand({
        Bucket: bucket(),
        Key: storageKey,
        ResponseContentType: contentType,
        ResponseContentDisposition: `inline; filename="${downloadName.replace(/"/g, "")}"`,
      }),
      { expiresIn: 300 },
    );
    return { kind: "redirect", url };
  }
  const resolved = path.resolve(localRoot(), storageKey);
  if (!resolved.startsWith(localRoot() + path.sep)) throw new Error("Invalid storage key");
  return { kind: "bytes", body: await readFile(resolved) };
}
