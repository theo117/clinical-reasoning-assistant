import type { CaseInput } from "@/lib/caseInput";
import type { ClinicalAnalysis } from "@/lib/clinicalEngine";

export type AnalysisProvider = "openai" | "ollama" | "rules";

export type SavedClinicalCase = CaseInput & {
  id: string;
  label: string;
  createdAt: string;
  updatedAt: string;
  analysis?: ClinicalAnalysis;
  provider?: AnalysisProvider;
  model?: string;
};

const MAX_SAVED_CASES = 30;

function storageKey(userId: string): string {
  return `clinical-reasoning-cases:${userId}`;
}

function activeCaseKey(userId: string): string {
  return `clinical-reasoning-active-case:${userId}`;
}

export function loadSavedCases(userId: string): SavedClinicalCase[] {
  if (typeof window === "undefined") return [];

  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as SavedClinicalCase[]) : [];
  } catch {
    return [];
  }
}

export function loadSavedCase(
  userId: string,
  caseId: string
): SavedClinicalCase | null {
  return loadSavedCases(userId).find((item) => item.id === caseId) ?? null;
}

/** Returns false when the browser refuses the write, e.g. storage is full. */
export function saveClinicalCase(
  userId: string,
  clinicalCase: SavedClinicalCase
): boolean {
  const next = [
    clinicalCase,
    ...loadSavedCases(userId).filter((item) => item.id !== clinicalCase.id),
  ].slice(0, MAX_SAVED_CASES);

  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function deleteClinicalCase(userId: string, caseId: string) {
  const next = loadSavedCases(userId).filter((item) => item.id !== caseId);
  localStorage.setItem(storageKey(userId), JSON.stringify(next));
}

// The open case is tracked per user and per tab, so the next person to sign in
// on a shared browser is never shown the previous clinician's case.
export function setActiveCaseId(userId: string, caseId: string) {
  sessionStorage.setItem(activeCaseKey(userId), caseId);
}

export function clearActiveCase(userId: string) {
  sessionStorage.removeItem(activeCaseKey(userId));
}

export function loadActiveCase(userId: string): SavedClinicalCase | null {
  if (typeof window === "undefined") return null;
  const caseId = sessionStorage.getItem(activeCaseKey(userId));
  return caseId ? loadSavedCase(userId, caseId) : null;
}

/** Earlier versions kept the last case under keys shared by every user. */
export function removeLegacyCaseData() {
  localStorage.removeItem("consult_notes");
  localStorage.removeItem("consult_payload");
}
