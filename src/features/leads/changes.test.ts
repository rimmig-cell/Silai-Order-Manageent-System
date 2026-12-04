import { describe, expect, it } from "vitest";

import { changedFields } from "@/features/leads/changes";
import { isEditableLead } from "@/features/leads/constants";
import { leadSchema } from "@/features/leads/schemas";

const form = {
  source: "website",
  customerType: "cash",
  name: "Green Farm",
  phone: "050 123 4567",
  email: "",
  farmName: "",
  emirate: "Dubai",
  location: "",
  farmSizeHa: "5",
  crops: "",
  notes: "",
};

const stored = {
  source: "website",
  customerType: "cash",
  name: "Green Farm",
  phone: "050 123 4567",
  email: null,
  farmName: null,
  emirate: "Dubai",
  location: null,
  farmSizeHa: "5.00",
  crops: null,
  notes: null,
};

describe("changedFields", () => {
  it("reports nothing when only the formatting differs", () => {
    expect(changedFields(stored, leadSchema.parse(form))).toEqual([]);
  });

  it("names each changed detail", () => {
    const after = leadSchema.parse({ ...form, phone: "050 999 8877", notes: "Call first" });
    expect(changedFields(stored, after)).toEqual(["Phone", "Notes"]);
  });
});

describe("isEditableLead", () => {
  it("allows editing only before a decision", () => {
    expect(
      ["new", "in_progress", "qualified", "disqualified"].filter((status) =>
        isEditableLead(status as Parameters<typeof isEditableLead>[0]),
      ),
    ).toEqual(["new", "in_progress"]);
  });
});
