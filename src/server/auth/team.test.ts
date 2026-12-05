import { describe, expect, it } from "vitest";

import { inTeam, orderInTeam } from "@/server/auth/team";

describe("team conditions", () => {
  it("ties the deal's creator to the manager parameter", () => {
    expect(inTeam("q.created_by", 2)).toContain("team.user_id = q.created_by");
    expect(inTeam("q.created_by", 2)).toContain("team.manager_id = $2");
  });

  it("follows a sales order back to the deal it came from", () => {
    const sql = orderInTeam("p.sales_order_id", 1);
    expect(sql).toContain("team_order.id = p.sales_order_id");
    expect(sql).toContain("team.user_id = team_deal.created_by");
    expect(sql).toContain("team.manager_id = $1");
  });
});
