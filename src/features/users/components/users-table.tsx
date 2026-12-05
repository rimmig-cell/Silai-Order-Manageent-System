import type { Route } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { StaffUser } from "@/features/users/queries";
import { STAFF_ROLE_LABELS } from "@/features/users/schemas";

export function UsersTable({ users }: { users: StaffUser[] }) {
  if (users.length === 0) {
    return <EmptyState title="No users yet" description="Add a user to get started." />;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Name</TableHead>
          <TableHead scope="col">Role</TableHead>
          <TableHead scope="col">Email</TableHead>
          <TableHead scope="col">Manager</TableHead>
          <TableHead scope="col" className="text-right">
            Customers
          </TableHead>
          <TableHead scope="col" className="text-right">
            Deals
          </TableHead>
          <TableHead scope="col">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <Link
                href={`/admin/users/${user.id}` as Route}
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                {user.name}
              </Link>
              {user.jobTitle ? (
                <span className="text-muted-foreground block text-xs">{user.jobTitle}</span>
              ) : null}
            </TableCell>
            <TableCell>{STAFF_ROLE_LABELS[user.role]}</TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>{user.managerName ?? "—"}</TableCell>
            <TableCell className="text-right">{user.customers}</TableCell>
            <TableCell className="text-right">{user.deals}</TableCell>
            <TableCell>
              <Pill tone={user.isActive ? "green" : "slate"}>
                {user.isActive ? "Active" : "Inactive"}
              </Pill>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
