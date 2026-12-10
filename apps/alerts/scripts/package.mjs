import { execFileSync } from "node:child_process"
import { access, cp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

/**
 * Build a self-contained Azure Functions deploy folder:
 *
 *   apps/alerts/dist-package/
 *     host.json
 *     package.json          (runtime dependencies only)
 *     dist/                 (compiled function app)
 *     node_modules/         (production dependencies, incl. compliance-rules)
 *
 * The shared workspace package is copied into the deploy folder because it is
 * not published to a registry. Everything else is installed with npm.
 */

const alertsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
)
const rootDir = path.resolve(alertsDir, "..", "..")
const rulesDir = path.join(rootDir, "packages", "compliance-rules")
const outputDir = path.join(alertsDir, "dist-package")
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm"

execFileSync("npm", ["run", "build", "--workspace=compliance-rules"], {
  cwd: rootDir,
  stdio: "inherit",
})

await rm(outputDir, { recursive: true, force: true })
await mkdir(outputDir, { recursive: true })

await cp(path.join(alertsDir, "host.json"), path.join(outputDir, "host.json"))
await cp(path.join(alertsDir, "dist"), path.join(outputDir, "dist"), {
  recursive: true,
})

const alertsPackage = JSON.parse(
  await readFile(path.join(alertsDir, "package.json"), "utf8")
)
const dependencies = { ...alertsPackage.dependencies }

// The shared package is copied above, so npm must not try to fetch it.
delete dependencies["compliance-rules"]

await writeFile(
  path.join(outputDir, "package.json"),
  `${JSON.stringify(
    {
      name: "eldov-bidos-alerts",
      version: alertsPackage.version,
      private: true,
      main: "dist/index.js",
      engines: { node: ">=20" },
      dependencies,
    },
    null,
    2
  )}\n`
)

execFileSync(
  npmCommand,
  [
    "install",
    "--omit=dev",
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    "--no-package-lock",
  ],
  { cwd: outputDir, stdio: "inherit" }
)

// Copy the shared package after npm install: npm prunes a package that is not
// listed in the deploy package.json, and compliance-rules is not published.
const rulesTarget = path.join(outputDir, "node_modules", "compliance-rules")
await mkdir(rulesTarget, { recursive: true })
await cp(path.join(rulesDir, "dist"), path.join(rulesTarget, "dist"), {
  recursive: true,
})
await writeFile(
  path.join(rulesTarget, "package.json"),
  `${JSON.stringify(
    {
      name: "compliance-rules",
      version: "0.1.0",
      private: true,
      main: "dist/index.js",
      types: "dist/index.d.ts",
    },
    null,
    2
  )}\n`
)

await access(path.join(rulesTarget, "dist", "index.js"))

console.log(`\nDeploy package ready: ${outputDir}`)
