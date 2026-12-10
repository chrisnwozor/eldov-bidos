# Eldov BidOS compliance expiry alerts

Azure Functions app (Node.js, programming model v4, TypeScript) that sends one
daily email summary of compliance documents that are expired or expiring within
7, 14 or 30 days.

The function reads the existing `compliance_documents` table from PostgreSQL.
It never writes to the database and never runs migrations. The expiry rules come
from the shared package [`compliance-rules`](../../packages/compliance-rules), so
the app and this job always use the same windows.

## Triggers

| Trigger | Name | Purpose |
| --- | --- | --- |
| Timer | `dailyExpiryAlert` | Runs on the NCRONTAB schedule in `ALERT_SCHEDULE`. Default `0 0 12 * * *` = 12:00 UTC = 07:00 Toronto in winter. |
| HTTP POST | `runExpiryAlertNow` | Runs the same job immediately for testing. `authLevel: "function"`, POST only. |

The HTTP response contains counts and status flags only. It never returns
document details or email addresses:

```json
{
  "ok": true,
  "status": "sent",
  "emailSent": true,
  "counts": { "expired": 3, "within7": 1, "within14": 0, "within30": 2, "total": 6 }
}
```

## App settings

Every value is validated with Zod. Missing database settings stop the run with a
clear error. Missing ACS email settings stop the run without sending anything
(fail closed). Logs never contain secrets, connection strings or full email
addresses.

| Setting | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | none | PostgreSQL connection string (`postgres://` or `postgresql://`). |
| `DATABASE_SSL` | No | `false` | `true` enables TLS. Use `true` for Azure Database for PostgreSQL. Certificates are verified. |
| `ALERT_SCHEDULE` | No | `0 0 12 * * *` | Six-part NCRONTAB schedule for the timer trigger. |
| `ALERT_SEND_WHEN_EMPTY` | No | `false` | `true` sends a "nothing expiring" email when no document matches. |
| `APP_URL` | No | `http://localhost:3000` | Public app URL. The email links to `<APP_URL>/compliance`. |
| `ACS_CONNECTION_STRING` | Yes, to send | none | Azure Communication Services connection string. |
| `ALERT_SENDER_ADDRESS` | Yes, to send | none | Verified ACS sender address. |
| `ALERT_RECIPIENTS` | Yes, to send | none | Comma-separated recipient addresses. Spaces are trimmed and duplicates removed. |
| `AzureWebJobsStorage` | Yes | none | Functions host storage. Use `UseDevelopmentStorage=true` with Azurite locally. |

Set these as Function App configuration values (app settings). Do not commit
values. `ALERT_RECIPIENTS`, `ALERT_SENDER_ADDRESS` and `ACS_CONNECTION_STRING`
belong in the Function App configuration or Key Vault references.

## Local run

Requirements: Node.js 20+ and the
[Azure Functions Core Tools](https://learn.microsoft.com/azure/azure-functions/functions-run-local)
(`func`). Azurite or a storage account is needed for the Functions host.

```bash
# From the repository root
npm install
cp apps/alerts/local.settings.json.example apps/alerts/local.settings.json
# Edit local.settings.json with your database and ACS values
npm run build --workspace=alerts
cd apps/alerts
func start
```

The timer trigger does not run on demand. Use the HTTP trigger to test the job.

## Manual trigger

```bash
curl -sS -X POST \
  "http://localhost:7071/api/runExpiryAlertNow?code=<function-key>"
```

In Azure, take the key from **Function App → Functions → App keys**. The local
host usually accepts the call without a key.

## Build and package

```bash
# Compile TypeScript to apps/alerts/dist
npm run build --workspace=alerts

# Build a self-contained deploy folder
npm run package --workspace=alerts
```

**Package output path:** `apps/alerts/dist-package/`

The folder contains:

```text
apps/alerts/dist-package/
├── host.json
├── package.json          # runtime dependencies only
├── dist/                 # compiled function app (entry point dist/index.js)
└── node_modules/         # production dependencies, including compliance-rules
```

The shared `compliance-rules` package is copied into the deploy folder because
it is not published to a registry. Other dependencies are installed with
`npm install --omit=dev`, so packaging needs network access. Deploy the contents
of the folder (zip the folder contents, not the folder itself) to the Flex
Consumption function app.

The function app does not create or change database tables. Apply the app
migrations with the web workspace before the first run.

## Behaviour

- Groups every document with an expiry date into exactly one group: expired,
  within 7 days (0-7), within 14 days (8-14) or within 30 days (15-30).
  Documents further away, or without an expiry date, are not in the email.
- Sends one summary email with an HTML body and a plain-text body. Each document
  shows its name, type, expiry date and days left.
- Subject example: `Eldov BidOS: 3 expired, 2 expiring within 30 days`.
- Sends nothing when no document is expiring, unless
  `ALERT_SEND_WHEN_EMPTY=true`.
- A failed database read or a failed send returns a failed result and logs a
  generic error. It never logs document rows or ACS response details.

## Tests

```bash
npm test --workspace=alerts
```

Coverage: expiry grouping boundaries, email subject and bodies, empty results,
missing settings (fail closed with no send), send and read failures, the ACS
client wrapper with a mocked `EmailClient`, and the read-only SQL query against
in-process Postgres (PGlite).
