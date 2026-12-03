// Local development seed.
//   npm run db:seed            -> admin user + settings
//   npm run db:seed -- --demo  -> also sample documents and bids
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import { hashPassword } from "../src/lib/auth/password";
import { todayIn } from "../src/lib/dates";

function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Don't seed production. Use the /setup page to create the first admin.");
  }
  const db = getDb();
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@eldov.local").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe-12345";

  await db.insert(schema.settings).values({ id: 1, orgName: "Eldov" }).onConflictDoNothing();

  let [admin] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  if (!admin) {
    [admin] = await db
      .insert(schema.users)
      .values({ email, name: "Eldov Admin", passwordHash: await hashPassword(password), role: "admin" })
      .returning();
    console.info(`Created admin ${email} / ${password}`);
  } else {
    console.info(`Admin ${email} already exists`);
  }

  if (!process.argv.includes("--demo")) return;

  const existing = await db.select({ id: schema.complianceDocuments.id }).from(schema.complianceDocuments).limit(1);
  if (existing.length > 0) {
    console.info("Demo data already present, skipping.");
    return;
  }

  const today = todayIn();
  const docs = await db
    .insert(schema.complianceDocuments)
    .values([
      { title: "CAC Certificate of Incorporation", docType: "CAC Certificate of Incorporation", category: "Corporate registration", referenceNumber: "RC 1439826", issuingAuthority: "Corporate Affairs Commission", issueDate: "2019-04-18", expiryDate: null, createdById: admin.id, ownerId: admin.id },
      { title: "Tax Clearance Certificate 2026", docType: "Tax Clearance Certificate", category: "Tax and statutory", referenceNumber: "TCC-2026-88213", issuingAuthority: "Federal Inland Revenue Service", issueDate: addDays(today, -340), expiryDate: addDays(today, 12), createdById: admin.id, ownerId: admin.id },
      { title: "PENCOM Compliance Certificate", docType: "PENCOM Compliance Certificate", category: "Tax and statutory", referenceNumber: "PEN-55102", issuingAuthority: "National Pension Commission", issueDate: addDays(today, -380), expiryDate: addDays(today, -6), createdById: admin.id, ownerId: admin.id },
      { title: "ITF Compliance Certificate", docType: "ITF Compliance Certificate", category: "Tax and statutory", referenceNumber: "ITF-23009", issuingAuthority: "Industrial Training Fund", issueDate: addDays(today, -200), expiryDate: addDays(today, 165), createdById: admin.id, ownerId: admin.id },
      { title: "NSITF Compliance Certificate", docType: "NSITF Compliance Certificate", category: "Tax and statutory", referenceNumber: "NSITF-7781", issuingAuthority: "Nigeria Social Insurance Trust Fund", issueDate: addDays(today, -300), expiryDate: addDays(today, 27), createdById: admin.id, ownerId: admin.id },
      { title: "BPP IRR Certificate", docType: "BPP IRR Certificate", category: "Procurement registration", referenceNumber: "IRR-2026-1932", issuingAuthority: "Bureau of Public Procurement", issueDate: addDays(today, -120), expiryDate: addDays(today, 245), createdById: admin.id, ownerId: admin.id },
      { title: "Audited Financial Statements 2025", docType: "Audited Financial Statements", category: "Financial capacity", issuingAuthority: "External auditors", issueDate: addDays(today, -150), expiryDate: addDays(today, 215), createdById: admin.id, ownerId: admin.id },
    ])
    .returning();

  const byType = (t: string) => docs.find((d) => d.docType === t)?.id ?? null;

  const deadline = (days: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(10, 0, 0, 0); // 11:00 Lagos time
    return d;
  };

  const bids = await db
    .insert(schema.opportunities)
    .values([
      { title: "Supply of ICT equipment to secondary schools", buyer: "Rivers State Ministry of Education", referenceNumber: "RSMOE/ICT/2026/014", location: "Port Harcourt, Rivers", stage: "preparing", submissionDeadline: deadline(5), estimatedValueKobo: BigInt(48_500_000_00), createdById: admin.id, ownerId: admin.id },
      { title: "Network upgrade for general hospital", buyer: "Federal Medical Centre, Owerri", referenceNumber: "FMCO/PROC/2026/031", location: "Owerri, Imo", stage: "identified", submissionDeadline: deadline(19), estimatedValueKobo: BigInt(126_000_000_00), createdById: admin.id, ownerId: admin.id },
      { title: "Solar street lights, phase 2", buyer: "Enugu State Ministry of Works", referenceNumber: "ENSMW/2026/SL/02", location: "Enugu", stage: "submitted", submissionDeadline: deadline(-9), estimatedValueKobo: BigInt(73_250_000_00), createdById: admin.id, ownerId: admin.id },
    ])
    .returning();

  const [ict, network] = bids;
  await db.insert(schema.opportunityRequirements).values([
    { opportunityId: ict.id, label: "CAC Certificate of Incorporation", documentId: byType("CAC Certificate of Incorporation") },
    { opportunityId: ict.id, label: "Valid Tax Clearance Certificate (last 3 years)", documentId: byType("Tax Clearance Certificate") },
    { opportunityId: ict.id, label: "PENCOM Compliance Certificate", documentId: byType("PENCOM Compliance Certificate") },
    { opportunityId: ict.id, label: "BPP IRR Certificate", documentId: byType("BPP IRR Certificate") },
    { opportunityId: ict.id, label: "Sworn affidavit of non-bankruptcy", documentId: null },
    { opportunityId: network.id, label: "CAC Certificate of Incorporation", documentId: byType("CAC Certificate of Incorporation") },
    { opportunityId: network.id, label: "Audited accounts (last 3 years)", documentId: byType("Audited Financial Statements") },
  ]);
  await db.insert(schema.tasks).values([
    { opportunityId: ict.id, title: "Renew PENCOM certificate", assigneeId: admin.id, dueDate: addDays(today, 2) },
    { opportunityId: ict.id, title: "Get sworn affidavit from High Court", assigneeId: admin.id, dueDate: addDays(today, 3) },
    { opportunityId: ict.id, title: "Request supplier quotes for laptops", dueDate: addDays(today, 1), done: true },
    { opportunityId: network.id, title: "Site visit to hospital", dueDate: addDays(today, 7) },
  ]);
  console.info("Demo data created.");
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
