import { describe, expect, it } from "vitest";
import { calculateDose, formatAmount, parsePositiveDecimal } from "@/lib/doseCalculator";

const base = { weight: "20", protocolDose: "15", maximumDose: "", concentration: "" };

describe("calculateDose", () => {
  it("applies the maximum before converting to volume", () => {
    expect(
      calculateDose({ ...base, maximumDose: "250", concentration: "50" }).result
    ).toEqual({ calculatedMg: 300, doseMg: 250, capped: true, volumeMl: 5 });
  });

  it.each(["250mg", "1,000", "1 000", "0", "-5", "abc"])(
    "withholds the result instead of dropping an unreadable maximum: %s",
    (maximumDose) => {
      const { errors, result } = calculateDose({ ...base, maximumDose });
      expect(result).toBeNull();
      expect(errors.maximumDose).toBeDefined();
    }
  );

  it("shows no error for fields that are still empty", () => {
    expect(calculateDose({ ...base, weight: "" })).toEqual({ errors: {}, result: null });
  });
});

describe("number handling", () => {
  it("accepts a decimal comma", () => {
    expect(parsePositiveDecimal("18,5")).toBe(18.5);
    expect(parsePositiveDecimal("0,125")).toBe(0.125);
  });

  it("never shows a small amount as zero", () => {
    expect(formatAmount(0.004)).toBe("0.004");
    expect(formatAmount(300)).toBe("300.00");
  });
});
