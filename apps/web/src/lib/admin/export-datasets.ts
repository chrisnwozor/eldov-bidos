/**
 * Export dataset definitions.
 *
 * Pure module: the administrator export panel and the export route use the
 * same list, and neither has to import the database layer to read it.
 */

export type ExportDatasetId =
  | "opportunities"
  | "compliance-documents"
  | "suppliers"
  | "contracts"
  | "contract-milestones"

export type ExportDatasetDefinition = {
  id: ExportDatasetId
  label: string
  entityType:
    | "opportunity"
    | "compliance_document"
    | "supplier"
    | "contract"
    | "milestone"
}

export const exportDatasets: readonly ExportDatasetDefinition[] = [
  {
    id: "opportunities",
    label: "Opportunities (active and archived)",
    entityType: "opportunity",
  },
  {
    id: "compliance-documents",
    label: "Compliance documents",
    entityType: "compliance_document",
  },
  { id: "suppliers", label: "Suppliers", entityType: "supplier" },
  { id: "contracts", label: "Contracts", entityType: "contract" },
  {
    id: "contract-milestones",
    label: "Contract milestones",
    entityType: "milestone",
  },
]

export const exportDatasetIds: readonly ExportDatasetId[] = exportDatasets.map(
  (dataset) => dataset.id
)

export function isExportDatasetId(value: string): value is ExportDatasetId {
  return exportDatasets.some((dataset) => dataset.id === value)
}

export function getExportDataset(id: ExportDatasetId): ExportDatasetDefinition {
  const dataset = exportDatasets.find((entry) => entry.id === id)

  if (!dataset) {
    throw new Error("Unknown export dataset.")
  }

  return dataset
}
