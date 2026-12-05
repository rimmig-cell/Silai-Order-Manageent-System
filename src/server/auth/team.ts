// The role hierarchy's rule for managers: a manager sees and decides only the work of the sales
// users who report to them (`staff_profiles.manager_id`). These build fixed SQL fragments; the
// arguments are column names and parameter numbers written in code, never user input.

/** True when the sales user in `creatorColumn` reports to the manager in parameter `$param`. */
export const inTeam = (creatorColumn: string, param: number) =>
  `EXISTS (SELECT 1 FROM staff_profiles team
            WHERE team.user_id = ${creatorColumn} AND team.manager_id = $${param})`;

/** The same for a sales order id: the order comes from a deal of the manager's team. */
export const orderInTeam = (orderIdColumn: string, param: number) =>
  `EXISTS (SELECT 1 FROM sales_orders team_order
             JOIN quotations team_deal ON team_deal.id = team_order.quotation_id
            WHERE team_order.id = ${orderIdColumn} AND ${inTeam("team_deal.created_by", param)})`;
