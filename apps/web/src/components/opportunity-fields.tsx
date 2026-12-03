import type { Opportunity } from "@/db/schema";
import { toLocalDateTime } from "@/lib/dates";
import { koboToNairaInput } from "@/lib/money";
import { Field, Input, Select, Textarea } from "./ui";

export function OpportunityFields({
  opp,
  users,
}: {
  opp?: Pick<Opportunity, "title" | "buyer" | "referenceNumber" | "location" | "submissionDeadline" | "estimatedValueKobo" | "ownerId" | "notes">;
  users: { id: string; name: string }[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Tender title" htmlFor="title" className="sm:col-span-2">
        <Input id="title" name="title" defaultValue={opp?.title ?? ""} required maxLength={250} placeholder="e.g. Supply of ICT equipment to secondary schools" />
      </Field>
      <Field label="Procuring entity" htmlFor="buyer">
        <Input id="buyer" name="buyer" defaultValue={opp?.buyer ?? ""} required maxLength={200} placeholder="e.g. Rivers State Ministry of Education" />
      </Field>
      <Field label="Tender reference" htmlFor="referenceNumber">
        <Input id="referenceNumber" name="referenceNumber" defaultValue={opp?.referenceNumber ?? ""} maxLength={120} />
      </Field>
      <Field label="Submission deadline" htmlFor="submissionDeadline" hint="Nigeria time (WAT).">
        <Input id="submissionDeadline" name="submissionDeadline" type="datetime-local" defaultValue={toLocalDateTime(opp?.submissionDeadline)} />
      </Field>
      <Field label="Estimated value (₦)" htmlFor="estimatedValue">
        <Input id="estimatedValue" name="estimatedValue" inputMode="decimal" defaultValue={koboToNairaInput(opp?.estimatedValueKobo)} placeholder="e.g. 48,500,000" />
      </Field>
      <Field label="Location" htmlFor="location">
        <Input id="location" name="location" defaultValue={opp?.location ?? ""} maxLength={120} placeholder="e.g. Port Harcourt, Rivers" />
      </Field>
      <Field label="Bid owner" htmlFor="ownerId">
        <Select id="ownerId" name="ownerId" defaultValue={opp?.ownerId ?? ""}>
          <option value="">{opp ? "Unassigned" : "Me"}</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
        <Textarea id="notes" name="notes" defaultValue={opp?.notes ?? ""} maxLength={4000} placeholder="Bid security, packaging instructions, where to submit…" />
      </Field>
    </div>
  );
}
