/**
 * Public data layer for Eldov BidOS.
 *
 * Pages and components import data hooks, domain types and reference lists
 * from this module. The localStorage implementation is selected in
 * `active-repository.ts`, the single file to change when an HTTP/API
 * implementation is ready.
 */
export { dataRepository } from "@/lib/data/active-repository"
export { selectIntakeReview, selectOpportunity } from "@/lib/data/selectors"
export {
  useComplianceDocuments,
  useContracts,
  useOpportunities,
  useSuppliers,
} from "@/lib/data/hooks"
export * from "@/lib/data/domain"
export type * from "@/lib/data/repository"
