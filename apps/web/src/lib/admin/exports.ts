import type { Database } from "@/lib/db/client"
import type { ContractRecord } from "@/lib/contracts"
import type { ExportDatasetId } from "@/lib/admin/export-datasets"
import {
  buildComplianceDocumentTable,
  buildContractMilestoneTable,
  buildContractTable,
  buildOpportunityTable,
  buildSupplierTable,
  toCsv,
} from "@/lib/admin/csv"
import {
  listComplianceDocuments,
  listContractRecords,
  listOpportunityRecords,
  listSuppliers,
} from "@/lib/db/repository"

/**
 * Administrator data export.
 *
 * Each dataset is read from the shared database and written as CSV. Every
 * download also records one audit event.
 */

function exportFileName(id: ExportDatasetId, today: string): string {
  return `${id}-${today}.csv`
}

async function buildCsv(db: Database, id: ExportDatasetId): Promise<string> {
  if (id === "opportunities") {
    const [active, archived] = await Promise.all([
      listOpportunityRecords(db, "active"),
      listOpportunityRecords(db, "archived"),
    ])

    return toCsv(
      buildOpportunityTable([
        ...active.map((record) => ({ record, status: "active" as const })),
        ...archived.map((record) => ({ record, status: "archived" as const })),
      ])
    )
  }

  if (id === "compliance-documents") {
    return toCsv(
      buildComplianceDocumentTable(await listComplianceDocuments(db))
    )
  }

  if (id === "suppliers") {
    return toCsv(buildSupplierTable(await listSuppliers(db)))
  }

  const records: ContractRecord[] = await listContractRecords(db)

  return id === "contracts"
    ? toCsv(buildContractTable(records))
    : toCsv(buildContractMilestoneTable(records))
}

export async function buildExportCsv(
  db: Database,
  id: ExportDatasetId,
  today: string = new Date().toISOString().slice(0, 10)
): Promise<{ content: string; fileName: string }> {
  return {
    content: await buildCsv(db, id),
    fileName: exportFileName(id, today),
  }
}
