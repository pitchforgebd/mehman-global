import { describe, expect, it } from "vitest";

import { whatsappNumber } from "@/lib/whatsapp";

describe("the wa.me number (D-165)", () => {
  it("gives a Bangladeshi mobile number written locally its country code", () => {
    expect(whatsappNumber("01714819444")).toBe("8801714819444");
    expect(whatsappNumber("01714-819 444")).toBe("8801714819444");
  });

  it("keeps a number already written internationally", () => {
    expect(whatsappNumber("+880 1714 819444")).toBe("8801714819444");
    expect(whatsappNumber("00880 1714 819444")).toBe("8801714819444");
    expect(whatsappNumber("+971 50 123 4567")).toBe("971501234567");
  });

  it("returns nothing for an empty or too-short value", () => {
    expect(whatsappNumber(undefined)).toBeNull();
    expect(whatsappNumber("")).toBeNull();
    expect(whatsappNumber("123")).toBeNull();
  });
});
