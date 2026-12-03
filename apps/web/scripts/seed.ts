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
  const deadline = (days: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(10, 0, 0, 0); // 11:00 Lagos time
    return d;
  };
  const naira = (n: number) => BigInt(Math.round(n * 100));

  // Fictional demo companies. Names and numbers are made up.
  const [alpha, beta] = await db
    .insert(schema.companies)
    .values([
      { name: "Demo Alpha Systems Ltd", rcNumber: "RC 0000001", tin: "00000001-0001", address: "Port Harcourt, Rivers" },
      { name: "Demo Beta Projects Ltd", rcNumber: "RC 0000002", tin: "00000002-0001", address: "Owerri, Imo" },
    ])
    .returning();

  const docRow = (companyId: string, docType: string, category: string, issuedDaysAgo: number, expiresInDays: number | null, ref: string, authority: string) => ({
    companyId,
    title: docType,
    docType,
    category,
    referenceNumber: ref,
    issuingAuthority: authority,
    issueDate: addDays(today, -issuedDaysAgo),
    expiryDate: expiresInDays === null ? null : addDays(today, expiresInDays),
    createdById: admin.id,
    ownerId: admin.id,
  });
  const docs = await db
    .insert(schema.complianceDocuments)
    .values([
      docRow(alpha.id, "CAC Certificate of Incorporation", "Corporate registration", 2000, null, "RC 0000001", "Corporate Affairs Commission"),
      docRow(alpha.id, "Tax Clearance Certificate", "Tax and statutory", 340, 12, "TCC-DEMO-001", "Federal Inland Revenue Service"),
      docRow(alpha.id, "PENCOM Compliance Certificate", "Tax and statutory", 380, -6, "PEN-DEMO-001", "National Pension Commission"),
      docRow(alpha.id, "ITF Compliance Certificate", "Tax and statutory", 200, 165, "ITF-DEMO-001", "Industrial Training Fund"),
      docRow(alpha.id, "NSITF Compliance Certificate", "Tax and statutory", 300, 27, "NSITF-DEMO-001", "Nigeria Social Insurance Trust Fund"),
      docRow(alpha.id, "BPP IRR Certificate", "Procurement registration", 120, 245, "IRR-DEMO-001", "Bureau of Public Procurement"),
      docRow(alpha.id, "Audited Financial Statements", "Financial capacity", 150, 215, "AFS-2025", "External auditors"),
      docRow(beta.id, "CAC Certificate of Incorporation", "Corporate registration", 1500, null, "RC 0000002", "Corporate Affairs Commission"),
      docRow(beta.id, "Tax Clearance Certificate", "Tax and statutory", 100, 265, "TCC-DEMO-002", "Federal Inland Revenue Service"),
      docRow(beta.id, "PENCOM Compliance Certificate", "Tax and statutory", 90, 275, "PEN-DEMO-002", "National Pension Commission"),
      docRow(beta.id, "BPP IRR Certificate", "Procurement registration", 60, 305, "IRR-DEMO-002", "Bureau of Public Procurement"),
    ])
    .returning();
  const docOf = (companyId: string, t: string) => docs.find((d) => d.companyId === companyId && d.docType === t)?.id ?? null;

  const bids = await db
    .insert(schema.opportunities)
    .values([
      { companyId: alpha.id, title: "Supply of ICT equipment to secondary schools", buyer: "State Ministry of Education (demo)", referenceNumber: "DEMO/ICT/2026/014", location: "Port Harcourt, Rivers", category: "goods", procurementMethod: "Open competitive bidding", stage: "preparing", submissionDeadline: deadline(5), bidOpeningAt: deadline(5), preBidMeetingAt: deadline(1), bidValidityDays: 90, estimatedValueKobo: naira(48_500_000), bidPriceKobo: naira(47_900_000), tenderFeeKobo: naira(25_000), createdById: admin.id, ownerId: admin.id },
      { companyId: beta.id, title: "Network upgrade for general hospital", buyer: "Federal Medical Centre (demo)", referenceNumber: "DEMO/PROC/2026/031", location: "Owerri, Imo", category: "works", procurementMethod: "Open competitive bidding", stage: "identified", submissionDeadline: deadline(19), siteVisitAt: deadline(7), estimatedValueKobo: naira(126_000_000), createdById: admin.id, ownerId: admin.id },
      { companyId: alpha.id, title: "Solar street lights, phase 2", buyer: "State Ministry of Works (demo)", referenceNumber: "DEMO/SL/02", location: "Enugu", category: "works", stage: "submitted", submissionDeadline: deadline(-9), bidOpeningAt: deadline(-9), bidValidityDays: 120, estimatedValueKobo: naira(73_250_000), bidPriceKobo: naira(71_800_000), approvedById: admin.id, approvedAt: deadline(-11), submittedAt: deadline(-9), submittedById: admin.id, submissionMethod: "Hand delivery (tender box)", submissionReference: "Receipt 0042", createdById: admin.id, ownerId: admin.id },
      { companyId: beta.id, title: "Supply of hospital beds and mattresses", buyer: "Teaching Hospital (demo)", referenceNumber: "DEMO/TH/2026/007", location: "Enugu", category: "goods", stage: "won", submissionDeadline: deadline(-60), bidPriceKobo: naira(32_400_000), approvedById: admin.id, approvedAt: deadline(-62), submittedAt: deadline(-60), submittedById: admin.id, outcomeNote: "Lowest evaluated responsive bid", createdById: admin.id, ownerId: admin.id },
      { companyId: alpha.id, title: "Office furniture for new secretariat", buyer: "Local Government Council (demo)", location: "Aba, Abia", category: "goods", stage: "lost", submissionDeadline: deadline(-40), bidPriceKobo: naira(18_900_000), outcomeNote: "Lost on price", createdById: admin.id, ownerId: admin.id },
    ])
    .returning();
  const [ict, network, solar, beds] = bids;

  await db.insert(schema.opportunityRequirements).values([
    { opportunityId: ict.id, label: "CAC Certificate of Incorporation", documentId: docOf(alpha.id, "CAC Certificate of Incorporation") },
    { opportunityId: ict.id, label: "Valid Tax Clearance Certificate (last 3 years)", documentId: docOf(alpha.id, "Tax Clearance Certificate") },
    { opportunityId: ict.id, label: "PENCOM Compliance Certificate", documentId: docOf(alpha.id, "PENCOM Compliance Certificate") },
    { opportunityId: ict.id, label: "BPP IRR Certificate", documentId: docOf(alpha.id, "BPP IRR Certificate") },
    { opportunityId: ict.id, label: "Sworn affidavit of non-bankruptcy", documentId: null },
    { opportunityId: network.id, label: "CAC Certificate of Incorporation", documentId: docOf(beta.id, "CAC Certificate of Incorporation") },
    { opportunityId: network.id, label: "Audited accounts (last 3 years)", documentId: null },
  ]);
  await db.insert(schema.tasks).values([
    { opportunityId: ict.id, title: "Renew PENCOM certificate", assigneeId: admin.id, dueDate: addDays(today, 2) },
    { opportunityId: ict.id, title: "Get sworn affidavit from High Court", assigneeId: admin.id, dueDate: addDays(today, 3) },
    { opportunityId: ict.id, title: "Request supplier quotes for laptops", dueDate: addDays(today, 1), done: true },
    { opportunityId: network.id, title: "Attend site visit", dueDate: addDays(today, 7) },
  ]);

  const [laptops, solarCo] = await db
    .insert(schema.suppliers)
    .values([
      { name: "Demo Computer Distributors", category: "Laptops and IT", contactName: "Sales desk", phone: "0800 000 0001" },
      { name: "Demo Solar Supplies", category: "Solar", contactName: "Sales desk", phone: "0800 000 0002" },
    ])
    .returning();
  await db.insert(schema.quotes).values([
    { opportunityId: ict.id, supplierId: laptops.id, description: "200 laptops + 20 projectors", amountKobo: naira(39_600_000), validUntil: addDays(today, 30), selected: true },
    { opportunityId: ict.id, supplierId: solarCo.id, description: "Solar backup for labs", amountKobo: naira(3_100_000), selected: true },
  ]);
  await db.insert(schema.bidExpenses).values([
    { opportunityId: ict.id, description: "Bid security bank charges", amountKobo: naira(120_000), spentOn: addDays(today, -2) },
    { opportunityId: ict.id, description: "Printing and binding", amountKobo: naira(45_000) },
  ]);
  await db.insert(schema.guarantees).values([
    { opportunityId: ict.id, kind: "bid_security", issuer: "Demo Bank Plc", reference: "BG-DEMO-114", amountKobo: naira(958_000), expiryDate: addDays(today, 95) },
    { opportunityId: beds.id, kind: "performance_bond", issuer: "Demo Insurance Ltd", reference: "PB-DEMO-22", amountKobo: naira(3_240_000), expiryDate: addDays(today, 20) },
  ]);
  await db.insert(schema.bidOpeningResults).values([
    { opportunityId: solar.id, bidderName: "Demo Alpha Systems Ltd", priceKobo: naira(71_800_000), isUs: true },
    { opportunityId: solar.id, bidderName: "Competitor A (demo)", priceKobo: naira(69_400_000) },
    { opportunityId: solar.id, bidderName: "Competitor B (demo)", priceKobo: naira(76_000_000), notes: "No bid security" },
  ]);
  const [contract] = await db
    .insert(schema.contracts)
    .values({ opportunityId: beds.id, contractNumber: "DEMO/TH/C/007", contractSumKobo: naira(32_400_000), awardDate: addDays(today, -45), signedDate: addDays(today, -40), startDate: addDays(today, -38), completionDate: addDays(today, 30), mobilizationPercent: 15, retentionPercent: 5 })
    .returning();
  await db.insert(schema.milestones).values([
    { contractId: contract.id, title: "Deliver first batch (60 beds)", dueDate: addDays(today, -10), done: true, completedOn: addDays(today, -12) },
    { contractId: contract.id, title: "Deliver remaining 90 beds", dueDate: addDays(today, 6) },
    { contractId: contract.id, title: "Inspection and acceptance", dueDate: addDays(today, 20) },
  ]);
  await db.insert(schema.invoices).values([
    { contractId: contract.id, invoiceNumber: "INV-001", description: "Mobilisation 15%", amountKobo: naira(4_860_000), issuedOn: addDays(today, -39), status: "paid", paidAmountKobo: naira(4_860_000), paidOn: addDays(today, -25) },
    { contractId: contract.id, invoiceNumber: "INV-002", description: "First delivery", amountKobo: naira(10_800_000), issuedOn: addDays(today, -9), status: "certified" },
  ]);
  console.info("Demo data created.");
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
