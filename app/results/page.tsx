"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  clearActiveCase,
  loadActiveCase,
  loadSavedCase,
  saveClinicalCase,
  type AnalysisProvider,
} from "@/lib/caseStorage";
import type { ClinicalAnalysis } from "@/lib/clinicalEngine";

type AnalysisResult = {
  analysis: ClinicalAnalysis;
  provider?: AnalysisProvider;
  model?: string;
};

type DraftField = "clinicalNote" | "soapNote" | "referralLetter" | "workNote";

type AnalysisResponse =
  | ({ ok: true } & AnalysisResult)
  | { ok: false; error?: string };

async function readAnalysisResponse(response: Response): Promise<AnalysisResponse> {
  try {
    return (await response.json()) as AnalysisResponse;
  } catch {
    return { ok: false, error: "Analysis returned an unreadable response." };
  }
}

function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function ListCard({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "green" | "red" | "amber";
}) {
  const toneMap = {
    green: "border-emerald-300/30 bg-emerald-500/8 text-emerald-50",
    red: "border-rose-300/30 bg-rose-500/8 text-rose-50",
    amber: "border-amber-300/30 bg-amber-500/8 text-amber-50",
  };

  return (
    <section className={`rounded-xl border p-4 md:p-5 ${toneMap[tone]}`}>
      <h2 className="display-title text-lg md:text-xl">{title}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>
  );
}

function DraftEditor({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    window.setTimeout(() => setCopyStatus("idle"), 1800);
  }

  return (
    <section className="surface-card p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="display-title text-xl">{title}</h2>
          <p className="mt-1 text-xs text-cyan-100/60">Review and edit before use.</p>
        </div>
        <button onClick={copyDraft} className="btn-muted shrink-0 px-4 py-2 text-sm">
          {copyStatus === "copied" ? "Copied" : copyStatus === "failed" ? "Copy failed" : "Copy"}
        </button>
      </div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field-textarea mt-4 min-h-80 font-mono text-sm leading-6"
        aria-label={`${title} editable draft`}
      />
    </section>
  );
}

export default function ResultsPage() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const [freshResult, setFreshResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);

  const activeCase = useMemo(
    () => (userId ? loadActiveCase(userId) : null),
    [userId]
  );

  // Reopening or refreshing a case shows its stored analysis. A new request is
  // only made for a case that has none, or when the clinician asks for a retry.
  const storedResult = useMemo<AnalysisResult | null>(
    () =>
      activeCase?.analysis
        ? {
            analysis: activeCase.analysis,
            provider: activeCase.provider,
            model: activeCase.model,
          }
        : null,
    [activeCase]
  );
  const result = freshResult ?? (attempt === 0 ? storedResult : null);
  const analysis = result?.analysis ?? null;
  const provider = result?.provider;

  useEffect(() => {
    if (!userId || !activeCase) return;
    if (attempt === 0 && activeCase.analysis) return;
    const user = userId;
    const currentCase = activeCase;
    let isCancelled = false;
    const controller = new AbortController();

    async function runAnalysis() {
      try {
        const response = await fetch("/api/analyze-case", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            notes: currentCase.notes,
            summary: currentCase.summary,
            followUp: currentCase.followUp,
            referralSpecialty: currentCase.referralSpecialty,
          }),
        });
        const data = await readAnalysisResponse(response);
        if (isCancelled) return;
        if (!response.ok || !data.ok) {
          setError(data.ok === false ? data.error ?? "Analysis failed." : "Analysis failed.");
          return;
        }
        const next: AnalysisResult = {
          analysis: data.analysis,
          provider: data.provider,
          model: data.model,
        };
        setFreshResult(next);
        setSaveFailed(
          !saveClinicalCase(user, {
            ...currentCase,
            ...next,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {
        if (!isCancelled) setError("Analysis failed. Check your connection and retry.");
      }
    }

    void runAnalysis();
    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [activeCase, attempt, userId]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.push("/login");
    } else if (!activeCase) {
      router.push("/dashboard");
    }
  }, [isLoaded, isSignedIn, router, activeCase]);

  function retryAnalysis() {
    setError("");
    setFreshResult(null);
    setAttempt((count) => count + 1);
  }

  function updateDraft(field: DraftField, value: string) {
    if (!result || !userId || !activeCase) return;
    const next = { ...result, analysis: { ...result.analysis, [field]: value } };
    setFreshResult(next);
    const saved = loadSavedCase(userId, activeCase.id) ?? activeCase;
    setSaveFailed(
      !saveClinicalCase(userId, {
        ...saved,
        ...next,
        updatedAt: new Date().toISOString(),
      })
    );
  }

  function handleStartNew() {
    if (userId) clearActiveCase(userId);
    router.push("/dashboard");
  }

  if (!isLoaded || !activeCase || (!analysis && !error)) {
    return (
      <main className="container-frame flex min-h-[70vh] items-center justify-center py-8">
        <div className="surface-card w-full max-w-lg p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-200/25 border-t-cyan-300" />
          <h1 className="display-title mt-5 text-2xl">Building the clinical picture</h1>
          <p className="mt-2 text-sm text-cyan-100/70">
            Reviewing the differential, red flags, next steps, and documentation.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-5 md:py-10">
      <section className="container-frame space-y-5 fade-in">
        <header className="surface-card p-5 md:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill">Clinical reasoning support</span>
            {provider && (
              <span className="pill">
                {provider === "openai" ? "OpenAI" : provider === "ollama" ? "Local AI" : "Rules fallback"}
              </span>
            )}
          </div>
          <h1 className="display-title mt-4 text-3xl md:text-4xl">Case analysis</h1>
          <p className="mt-2 text-sm text-cyan-100/65">
            {activeCase.label}
            {result?.model && provider !== "rules" ? ` · Model: ${result.model}` : ""}
          </p>
        </header>

        {error ? (
          <section className="rounded-xl border border-rose-300/35 bg-rose-500/10 p-5 text-rose-100">
            <p role="alert">{error}</p>
            <button onClick={retryAnalysis} className="btn-muted mt-4 px-4 py-2">
              Retry analysis
            </button>
          </section>
        ) : analysis && (
          <>
            {provider === "rules" && (
              <section role="alert" className="rounded-xl border border-amber-300/60 bg-amber-400/15 p-5 text-amber-50">
                <h2 className="display-title text-xl">AI analysis was not available</h2>
                <p className="mt-2 text-sm leading-6">
                  This page was produced by a basic keyword matcher, not by an AI
                  model. It does not interpret the case and can miss serious
                  conditions. Retrying replaces the drafts below.
                </p>
                <button onClick={retryAnalysis} className="btn-muted mt-4 px-4 py-2">
                  Retry AI analysis
                </button>
              </section>
            )}

            {saveFailed && (
              <p role="alert" className="rounded-xl border border-rose-300/35 bg-rose-500/10 p-4 text-sm text-rose-100">
                This browser could not save the latest changes. Copy your drafts
                before leaving, or delete old saved cases to free space.
              </p>
            )}

            <section className={`rounded-xl border p-5 urgency-${analysis.urgency.level}`}>
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">{provider === "rules" ? "Provisional urgency" : "Calibrated urgency"}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h2 className="display-title text-2xl capitalize">{analysis.urgency.level}</h2>
                <span className="pill">{analysis.urgency.timeframe}</span>
              </div>
              <p className="mt-3 text-sm leading-6 opacity-90">{analysis.urgency.rationale}</p>
            </section>

            <section className="surface-card-strong p-5 md:p-6">
              <p className="text-xs uppercase tracking-[0.16em] text-cyan-100/65">Clinical summary</p>
              <p className="mt-3 leading-7 text-cyan-50">{analysis.clinicalSummary}</p>
              <p className="mt-4 border-t border-cyan-200/15 pt-4 text-sm leading-6 text-cyan-100/80">
                {analysis.reasoningNarrative}
              </p>
            </section>

            <section className="surface-card p-4 md:p-6">
              <h2 className="display-title text-xl md:text-2xl">{provider === "rules" ? "Considerations to review (unranked)" : "Ranked differential"}</h2>
              {analysis.differential.length === 0 && (
                <p className="mt-4 text-sm text-cyan-100/75">
                  No differential was produced from these notes.
                </p>
              )}
              <div className="mt-4 space-y-3">
                {analysis.differential.map((item) => (
                  <article key={`${item.condition}-${item.priority}`} className="rounded-xl border border-cyan-200/20 bg-cyan-950/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-cyan-50">{item.condition}</h3>
                      {provider !== "rules" && (
                        <span className={`priority-badge priority-${item.priority}`}>{item.priority}</span>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-cyan-100/75">{item.rationale}</p>
                  </article>
                ))}
              </div>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <ListCard title="Red flags & escalation" tone="red" items={analysis.redFlags} />
              <ListCard title="Suggested next checks" tone="green" items={analysis.suggestedChecks} />
              <ListCard title="Information still needed" tone="amber" items={analysis.missingInformation} />
              <ListCard title="Less likely from current notes" tone="amber" items={analysis.lessLikely} />
            </div>

            <ListCard title="Next best actions" tone="green" items={analysis.nextBestActions} />

            <section className="surface-card p-4 md:p-6">
              <h2 className="display-title text-xl">Guideline evidence</h2>
              <p className="mt-2 text-sm text-cyan-100/65">
                Open each source and confirm currency and local applicability before use.
              </p>
              {analysis.guidelineReferences.length ? (
                <div className="mt-4 space-y-3">
                  {analysis.guidelineReferences.map((reference) => (
                    <article key={`${reference.title}-${reference.url}`} className="rounded-lg border border-cyan-200/15 bg-cyan-950/35 p-4">
                      {safeHttpUrl(reference.url) ? (
                        <a href={safeHttpUrl(reference.url) ?? undefined} target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-200 underline underline-offset-4">
                          {reference.title}
                        </a>
                      ) : (
                        <p className="font-semibold text-cyan-100">{reference.title}</p>
                      )}
                      <p className="mt-1 text-xs text-cyan-100/60">
                        {reference.organization} · {reference.year || "Year not stated"}
                      </p>
                      <p className="mt-2 text-sm text-cyan-50/80">{reference.relevance}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-lg border border-amber-300/25 bg-amber-400/8 p-3 text-sm text-amber-100">
                  No verified guideline source was returned. Do not infer guideline support from this analysis.
                </p>
              )}
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              <DraftEditor title="Clinical note" value={analysis.clinicalNote} onChange={(value) => updateDraft("clinicalNote", value)} />
              <DraftEditor title="SOAP note" value={analysis.soapNote} onChange={(value) => updateDraft("soapNote", value)} />
              <DraftEditor title="Referral letter" value={analysis.referralLetter} onChange={(value) => updateDraft("referralLetter", value)} />
              <DraftEditor title="Privacy-conscious work note" value={analysis.workNote} onChange={(value) => updateDraft("workNote", value)} />
            </div>

            <section className="rounded-xl border border-cyan-300/25 bg-cyan-500/8 p-4 text-sm text-cyan-50/85">
              <p className="font-semibold text-cyan-50">Medication calculation boundary</p>
              <p className="mt-2">{analysis.medicationSafetyNote}</p>
              <button onClick={() => router.push("/calculators")} className="btn-muted mt-4 px-4 py-2">
                Open guarded dose calculator
              </button>
            </section>

            <section className="rounded-xl border border-amber-300/35 bg-amber-400/10 p-4 text-sm text-amber-100">
              {analysis.safetyNote}
            </section>
          </>
        )}

        <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-xl border border-cyan-200/20 bg-[rgba(4,18,24,0.94)] p-3 shadow-2xl backdrop-blur sm:flex-row sm:justify-between">
          <button onClick={() => router.push("/dashboard")} className="btn-muted px-5 py-3">Edit case</button>
          <button onClick={handleStartNew} className="btn-primary px-6 py-3">Start new consultation</button>
        </div>
      </section>
    </main>
  );
}
