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
import type { SalesUser } from "@/features/users/queries";

export function UsersTable({ users }: { users: SalesUser[] }) {
  if (users.length === 0) {
    return <EmptyState title="No sales users yet" description="Add a user to get started." />;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Name</TableHead>
          <TableHead scope="col">Email</TableHead>
          <TableHead scope="col">Phone</TableHead>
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
              <span className="font-medium">{user.name}</span>
              {user.jobTitle ? (
                <span className="text-muted-foreground block text-xs">{user.jobTitle}</span>
              ) : null}
            </TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>{user.phone ?? "—"}</TableCell>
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
