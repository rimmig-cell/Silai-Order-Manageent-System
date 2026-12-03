import { describe, expect, it } from "vitest";

import { findDuplicateErrors, type DuplicateCandidate } from "@/features/leads/duplicates";

const customer: DuplicateCandidate = {
  kind: "customer",
  reference: "CUS-0001",
  name: "Al Wathba Greenhouse Farms",
  phone: "+971 50 555 0101",
  email: "hamad@alwathba.example",
  emirate: "Abu Dhabi",
};

const input = {
  name: "Brand New Farm",
  phone: "+971 50 999 8888",
  email: "new@farm.example",
  emirate: "Abu Dhabi",
};

describe("findDuplicateErrors", () => {
  it("passes a genuinely new lead", () => {
    expect(findDuplicateErrors(input, [customer])).toEqual({});
  });

  it("catches the same phone written differently", () => {
    const errors = findDuplicateErrors({ ...input, phone: "050 555 0101" }, [customer]);
    expect(errors.phone?.[0]).toContain("customer CUS-0001");
  });

  it("catches the same email in another case", () => {
    const errors = findDuplicateErrors({ ...input, email: "HAMAD@AlWathba.example" }, [customer]);
    expect(errors.email?.[0]).toContain("CUS-0001");
  });

  it("catches the same name in the same emirate, ignoring case and punctuation", () => {
    const errors = findDuplicateErrors({ ...input, name: "  al wathba   GREENHOUSE-farms. " }, [
      customer,
    ]);
    expect(errors.name?.[0]).toContain("Abu Dhabi");
  });

  it("allows the same name in a different emirate", () => {
    const errors = findDuplicateErrors({ ...input, name: customer.name, emirate: "Dubai" }, [
      customer,
    ]);
    expect(errors).toEqual({});
  });

  it("never treats two missing emails as a match", () => {
    expect(findDuplicateErrors({ ...input, email: null }, [{ ...customer, email: null }])).toEqual(
      {},
    );
  });

  it("does not reveal the name on another user's lead", () => {
    const lead: DuplicateCandidate = { ...customer, kind: "lead", reference: "LD-1", mine: false };
    const message = findDuplicateErrors({ ...input, phone: customer.phone }, [lead]).phone?.[0];
    expect(message).toContain("LD-1");
    expect(message).not.toContain("Wathba");
  });

  it("marks inactive customers", () => {
    const message = findDuplicateErrors({ ...input, phone: customer.phone }, [
      { ...customer, inactive: true },
    ]).phone?.[0];
    expect(message).toContain("inactive");
  });
});
