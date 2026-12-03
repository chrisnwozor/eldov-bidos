import type { Company } from "@/db/schema";
import { Field, Input, Textarea } from "./ui";

export function CompanyFields({ company }: { company?: Company }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Company name" htmlFor="name" className="sm:col-span-2">
        <Input id="name" name="name" defaultValue={company?.name ?? ""} required maxLength={150} placeholder="e.g. Eldov Nigeria Limited" />
      </Field>
      <Field label="CAC RC number" htmlFor="rcNumber">
        <Input id="rcNumber" name="rcNumber" defaultValue={company?.rcNumber ?? ""} maxLength={40} placeholder="e.g. RC 1439826" />
      </Field>
      <Field label="Tax ID (TIN)" htmlFor="tin">
        <Input id="tin" name="tin" defaultValue={company?.tin ?? ""} maxLength={40} />
      </Field>
      <Field label="Phone" htmlFor="contactPhone">
        <Input id="contactPhone" name="contactPhone" type="tel" defaultValue={company?.contactPhone ?? ""} maxLength={40} />
      </Field>
      <Field label="Email" htmlFor="contactEmail">
        <Input id="contactEmail" name="contactEmail" type="email" defaultValue={company?.contactEmail ?? ""} />
      </Field>
      <Field label="Registered address" htmlFor="address" className="sm:col-span-2">
        <Input id="address" name="address" defaultValue={company?.address ?? ""} maxLength={300} />
      </Field>
      <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
        <Textarea id="notes" name="notes" defaultValue={company?.notes ?? ""} maxLength={2000} placeholder="Areas of specialisation, BPP categories, bank, directors…" />
      </Field>
    </div>
  );
}
