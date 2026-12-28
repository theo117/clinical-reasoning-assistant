import { describe, expect, it } from "vitest";
import { analyzeClinicalNotes, mentions } from "@/lib/clinicalEngine";

const analyze = (notes: string) => analyzeClinicalNotes({ notes });

describe("urgency", () => {
  it.each([
    "Found unresponsive, GCS 6, BP 70/40, SpO2 82%",
    "Tired today. BP 85/50",
    "Cough. Sats 88% on room air",
    "Chest pain now occurring at rest",
    "Back pain with saddle anaesthesia",
    "Sudden severe headache",
    "RR 32, HR 140",
  ])("reports an emergency for: %s", (notes) => {
    const result = analyze(notes);
    expect(result.urgency.level).toBe("emergency");
    expect(result.redFlags[0]).toMatch(/^Documented: /);
  });

  it.each([
    "Mild cough for 2 days, well otherwise",
    "Something the rules do not know about",
    "GCS 15, BP 120/80, SpO2 98%, RR 16, HR 72",
    "Reviewed 12/11/2026. No stridor, no syncope.",
  ])("does not claim an emergency or that waiting is safe for: %s", (notes) => {
    expect(analyze(notes).urgency.level).toBe("urgent");
  });

  it("keeps every documented feature", () => {
    const { redFlags } = analyze(
      "Chest pain, fever. Unresponsive, stridor, melaena, GCS 6, BP 70/40, SpO2 82%, RR 40, HR 150"
    );
    expect(redFlags.filter((flag) => flag.startsWith("Documented: "))).toHaveLength(8);
  });
});

describe("presentation matching", () => {
  it("does not read a blood pressure as chest pain", () => {
    expect(analyze("Routine review. Blood pressure 120/80.").differential).toEqual([]);
  });

  it("ignores directly negated symptoms", () => {
    expect(
      analyze("Ankle sprain. No chest pain, no fever, denies headache.").differential
    ).toEqual([]);
  });

  it.each(["Severe dyspnoea", "Dyspnea on stairs", "SOB since morning"])(
    "recognises breathlessness in: %s",
    (notes) => {
      expect(analyze(notes).differential[0].condition).toBe(
        "Lower respiratory tract infection"
      );
    }
  );
});

describe("mentions", () => {
  it.each([
    ["no history of chest pain", false],
    ["denies fever or chest pain", false],
    ["No chest pain yesterday. Chest pain today.", true],
    ["no relief, chest pain worse", true],
    ["no relief from chest pain", true],
  ])("%s -> %s", (text, expected) => {
    expect(mentions(text, /\bchest pain\b/i)).toBe(expected);
  });
});
