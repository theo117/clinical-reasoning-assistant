export type DoseInputs = {
  weight: string;
  protocolDose: string;
  maximumDose: string;
  concentration: string;
};

export type DoseResult = {
  calculatedMg: number;
  doseMg: number;
  capped: boolean;
  volumeMl: number | null;
};

export type DoseField = keyof DoseInputs;

export type DoseCalculation = {
  errors: Partial<Record<DoseField, string>>;
  result: DoseResult | null;
};

/**
 * Accepts a plain positive decimal with either a point or a comma as the
 * decimal separator. Anything ambiguous, such as "1,000" (one thousand, or
 * one?), is rejected instead of guessed.
 */
export function parsePositiveDecimal(value: string): number | null {
  const text = value.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(text) || /^[1-9]\d{0,2},\d{3}$/.test(text)) {
    return null;
  }

  const parsed = Number(text.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

const INVALID_NUMBER =
  "Enter a number greater than 0, without units or thousands separators.";

export function calculateDose(inputs: DoseInputs): DoseCalculation {
  const errors: DoseCalculation["errors"] = {};

  function read(field: DoseField): number | null {
    if (!inputs[field].trim()) return null;
    const parsed = parsePositiveDecimal(inputs[field]);
    if (parsed === null) errors[field] = INVALID_NUMBER;
    return parsed;
  }

  const weightKg = read("weight");
  const doseMgKg = read("protocolDose");
  const maxMg = read("maximumDose");
  const concentrationMgMl = read("concentration");

  // An unreadable optional field must block the result: ignoring an invalid
  // maximum would silently display an uncapped dose.
  if (Object.keys(errors).length > 0 || weightKg === null || doseMgKg === null) {
    return { errors, result: null };
  }

  const calculatedMg = weightKg * doseMgKg;
  const doseMg = maxMg === null ? calculatedMg : Math.min(calculatedMg, maxMg);

  return {
    errors,
    result: {
      calculatedMg,
      doseMg,
      capped: maxMg !== null && calculatedMg > maxMg,
      volumeMl: concentrationMgMl === null ? null : doseMg / concentrationMgMl,
    },
  };
}

/** Two decimals normally, more for small amounts so they never show as 0.00. */
export function formatAmount(value: number): string {
  return value >= 1 ? value.toFixed(2) : String(Number(value.toPrecision(3)));
}
