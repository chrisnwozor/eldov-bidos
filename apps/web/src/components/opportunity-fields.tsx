import type { ReactNode } from "react";
import type { Opportunity } from "@/db/schema";
import { toLocalDateTime } from "@/lib/dates";
import { koboToNairaInput } from "@/lib/money";
import { CATEGORIES, CATEGORY_LABELS, METHODS } from "@/lib/procurement";
import { Field, Input, Select, Textarea } from "./ui";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function OpportunityFields({
  opp,
  users,
  companies,
  defaultCompanyId,
}: {
  opp?: Opportunity;
  users: { id: string; name: string }[];
  companies: { id: string; name: string }[];
  defaultCompanyId?: string;
}) {
  const companyValue = opp?.companyId ?? defaultCompanyId ?? (companies.length === 1 ? companies[0].id : "");
  return (
    <div className="space-y-6">
      <Section title="Tender">
        <Field label="Company bidding" htmlFor="companyId" className="sm:col-span-2" hint="The bid is checked against this company's documents.">
          <Select id="companyId" name="companyId" defaultValue={companyValue} required>
            <option value="" disabled>Choose a company…</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Tender title" htmlFor="title" className="sm:col-span-2">
          <Input id="title" name="title" defaultValue={opp?.title ?? ""} required maxLength={250} placeholder="e.g. Supply of ICT equipment to secondary schools" />
        </Field>
        <Field label="Procuring entity" htmlFor="buyer">
          <Input id="buyer" name="buyer" defaultValue={opp?.buyer ?? ""} required maxLength={200} placeholder="e.g. Rivers State Ministry of Education" />
        </Field>
        <Field label="Tender reference" htmlFor="referenceNumber">
          <Input id="referenceNumber" name="referenceNumber" defaultValue={opp?.referenceNumber ?? ""} maxLength={120} />
        </Field>
        <Field label="Category" htmlFor="category">
          <Select id="category" name="category" defaultValue={opp?.category ?? ""}>
            <option value="">Not set</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Procurement method" htmlFor="procurementMethod">
          <Select id="procurementMethod" name="procurementMethod" defaultValue={opp?.procurementMethod ?? ""}>
            <option value="">Not set</option>
            {METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
        </Field>
        <Field label="Location" htmlFor="location">
          <Input id="location" name="location" defaultValue={opp?.location ?? ""} maxLength={120} placeholder="e.g. Port Harcourt, Rivers" />
        </Field>
        <Field label="Where it was advertised" htmlFor="sourceOfAdvert">
          <Input id="sourceOfAdvert" name="sourceOfAdvert" defaultValue={opp?.sourceOfAdvert ?? ""} maxLength={200} placeholder="e.g. Tenders Journal, Guardian, NOCOPO" />
        </Field>
      </Section>

      <Section title="Key dates (Nigeria time)">
        <Field label="Submission deadline" htmlFor="submissionDeadline">
          <Input id="submissionDeadline" name="submissionDeadline" type="datetime-local" defaultValue={toLocalDateTime(opp?.submissionDeadline)} />
        </Field>
        <Field label="Bid opening" htmlFor="bidOpeningAt">
          <Input id="bidOpeningAt" name="bidOpeningAt" type="datetime-local" defaultValue={toLocalDateTime(opp?.bidOpeningAt)} />
        </Field>
        <Field label="Pre-bid meeting" htmlFor="preBidMeetingAt">
          <Input id="preBidMeetingAt" name="preBidMeetingAt" type="datetime-local" defaultValue={toLocalDateTime(opp?.preBidMeetingAt)} />
        </Field>
        <Field label="Site visit" htmlFor="siteVisitAt">
          <Input id="siteVisitAt" name="siteVisitAt" type="datetime-local" defaultValue={toLocalDateTime(opp?.siteVisitAt)} />
        </Field>
        <Field label="Last day for clarifications" htmlFor="clarificationDeadline">
          <Input id="clarificationDeadline" name="clarificationDeadline" type="date" defaultValue={opp?.clarificationDeadline ?? ""} />
        </Field>
        <Field label="Bid validity (days)" htmlFor="bidValidityDays" hint="Usually 90 or 120 days after the deadline.">
          <Input id="bidValidityDays" name="bidValidityDays" inputMode="numeric" defaultValue={opp?.bidValidityDays?.toString() ?? ""} placeholder="e.g. 90" />
        </Field>
      </Section>

      <Section title="Money (₦)">
        <Field label="Estimated contract value" htmlFor="estimatedValue">
          <Input id="estimatedValue" name="estimatedValue" inputMode="decimal" defaultValue={koboToNairaInput(opp?.estimatedValueKobo)} placeholder="e.g. 48,500,000" />
        </Field>
        <Field label="Our bid price" htmlFor="bidPrice">
          <Input id="bidPrice" name="bidPrice" inputMode="decimal" defaultValue={koboToNairaInput(opp?.bidPriceKobo)} placeholder="What we quote the buyer" />
        </Field>
        <Field label="Tender fee paid" htmlFor="tenderFee" hint="Cost of the bidding documents.">
          <Input id="tenderFee" name="tenderFee" inputMode="decimal" defaultValue={koboToNairaInput(opp?.tenderFeeKobo)} placeholder="e.g. 25,000" />
        </Field>
        <Field label="Bid owner" htmlFor="ownerId">
          <Select id="ownerId" name="ownerId" defaultValue={opp?.ownerId ?? ""}>
            <option value="">{opp ? "Unassigned" : "Me"}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </Select>
        </Field>
      </Section>

      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" defaultValue={opp?.notes ?? ""} maxLength={4000} placeholder="Packaging and marking instructions, where to submit, number of copies, evaluation criteria…" />
      </Field>
    </div>
  );
}
