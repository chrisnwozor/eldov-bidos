import { ShieldCheckIcon, UserIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export type AdminUser = {
  email: string
  isAdmin: boolean
}

export function UsersPanel({
  users,
  currentEmail,
}: {
  users: readonly AdminUser[]
  currentEmail: string
}) {
  const adminCount = users.filter((user) => user.isAdmin).length

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Card className="min-w-0 gap-0 rounded-lg border border-zinc-200 bg-white py-0 shadow-xs ring-0">
        <CardHeader className="border-b border-zinc-200 px-4 py-4">
          <CardTitle className="text-base font-semibold tracking-normal text-zinc-950">
            Approved users
          </CardTitle>
          <CardDescription className="mt-1 text-sm leading-6 text-zinc-500">
            Read-only view of ALLOWED_EMAILS. {users.length}{" "}
            {users.length === 1 ? "address" : "addresses"} can sign in, and{" "}
            {adminCount} {adminCount === 1 ? "is an" : "are"} administrator
            {adminCount === 1 ? "" : "s"}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <p className="px-4 py-6 text-sm leading-6 text-zinc-600">
              ALLOWED_EMAILS is empty or missing, so nobody can sign in. The
              administrator area stays closed. Set the value in the deployed
              environment.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-zinc-200 md:hidden">
                {users.map((user) => (
                  <li
                    key={user.email}
                    className="flex min-w-0 items-start justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {user.email}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {user.email === currentEmail ? "You" : "Approved user"}
                      </p>
                    </div>
                    {user.isAdmin ? (
                      <Badge
                        variant="outline"
                        className="rounded-md border-amber-300 bg-amber-50 font-medium text-amber-800"
                      >
                        admin
                      </Badge>
                    ) : null}
                  </li>
                ))}
              </ul>

              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-4">Email</TableHead>
                      <TableHead className="px-4">Role</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.email}>
                        <TableCell className="px-4 py-3">
                          <span className="flex min-w-0 items-center gap-2">
                            <UserIcon
                              aria-hidden="true"
                              className="size-4 shrink-0 text-zinc-400"
                            />
                            <span className="truncate font-medium text-zinc-900">
                              {user.email}
                            </span>
                            {user.email === currentEmail ? (
                              <span className="text-xs text-zinc-500">(you)</span>
                            ) : null}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          {user.isAdmin ? (
                            <Badge
                              variant="outline"
                              className="rounded-md border-amber-300 bg-amber-50 font-medium text-amber-800"
                            >
                              admin
                            </Badge>
                          ) : (
                            <span className="text-sm text-zinc-500">Member</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex items-start gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
        <ShieldCheckIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-zinc-500"
        />
        <p className="text-sm leading-6 text-zinc-600">
          Access is managed in infrastructure (Terraform), not in this app.
          Change ALLOWED_EMAILS or ADMIN_EMAILS in the deployed environment, then
          sign in again. A removed address loses access on its next request.
        </p>
      </div>
    </div>
  )
}
