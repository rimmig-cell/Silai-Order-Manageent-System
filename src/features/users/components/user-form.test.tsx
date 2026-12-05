import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/users/actions", () => ({
  createUserAction: vi.fn(),
  updateUserAction: vi.fn(),
}));

import { UserForm } from "@/features/users/components/user-form";

afterEach(cleanup);

const managers = [{ id: "m1", name: "Khalid" }];
const admins = [{ id: "a1", name: "Omar" }];

describe("UserForm", () => {
  it("offers exactly two roles and matches the manager list to the role", () => {
    render(<UserForm managers={managers} admins={admins} />);
    const role = screen.getByRole("combobox", { name: /^Role/ });
    expect([...role.querySelectorAll("option:not([disabled])")].map((o) => o.textContent)).toEqual([
      "Sales user",
      "Manager",
    ]);
    expect(screen.getByRole("combobox", { name: /^Manager/ })).toBeDisabled();

    fireEvent.change(role, { target: { value: "user" } });
    expect(screen.getByRole("combobox", { name: /^Manager/ })).toHaveValue("m1");

    fireEvent.change(role, { target: { value: "manager" } });
    expect(screen.getByRole("combobox", { name: /^Manager \(Admin\)/ })).toHaveValue("a1");
  });

  it("starts a new person as active and asks for a password", () => {
    render(<UserForm managers={managers} admins={admins} />);
    expect(screen.getByRole("checkbox", { name: /Active/ })).toBeChecked();
    expect(screen.getByLabelText(/^Password/)).toBeInTheDocument();
  });
});
