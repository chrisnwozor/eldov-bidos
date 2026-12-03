import type { Metadata } from "next";
import { Card, EmptyState, PageHeader, Table, Td, Th } from "@/components/ui";
import { requireUser } from "@/lib/auth/dal";
import { formatDateTime } from "@/lib/dates";
import { recentActivity } from "@/lib/queries";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  await requireUser();
  const events = await recentActivity(200);
  return (
    <>
      <PageHeader title="Activity" description="Who did what, most recent first (last 200 events)." />
      <Card>
        {events.length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <Table>
            <thead>
              <tr><Th>When</Th><Th>What happened</Th><Th>Type</Th></tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <Td className="whitespace-nowrap text-xs">{formatDateTime(e.createdAt)}</Td>
                  <Td>{e.summary}</Td>
                  <Td className="text-xs text-slate-500">{e.action.replace(/_/g, " ")}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
