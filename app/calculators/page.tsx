"use client";

import { useState } from "react";
import {
  calculateDose,
  formatAmount,
  type DoseField,
  type DoseInputs,
} from "@/lib/doseCalculator";

const EMPTY_INPUTS: DoseInputs = {
  weight: "",
  protocolDose: "",
  maximumDose: "",
  concentration: "",
};

const FIELDS: Array<{ name: DoseField; label: string; placeholder?: string }> = [
  { name: "weight", label: "Weight (kg)", placeholder: "e.g. 18.5" },
  {
    name: "protocolDose",
    label: "Verified protocol dose (mg/kg per dose)",
    placeholder: "Enter from verified protocol",
  },
  { name: "maximumDose", label: "Maximum single dose (mg, optional)" },
  { name: "concentration", label: "Formulation concentration (mg/mL, optional)" },
];

export default function CalculatorsPage() {
  const [inputs, setInputs] = useState(EMPTY_INPUTS);
  const [protocolConfirmed, setProtocolConfirmed] = useState(false);
  const { errors, result } = calculateDose(inputs);

  function updateField(name: DoseField, value: string) {
    setInputs((current) => ({ ...current, [name]: value }));
    // The confirmation covers specific values, so changing one withdraws it.
    setProtocolConfirmed(false);
  }

  return (
    <main className="min-h-screen py-5 md:py-10">
      <section className="container-frame space-y-5 fade-in">
        <header className="surface-card p-5 md:p-7">
          <span className="pill">Deterministic calculation</span>
          <h1 className="display-title mt-4 text-3xl md:text-4xl">Guarded dose calculator</h1>
          <p className="mt-3 max-w-3xl text-cyan-50/80">
            This calculator performs arithmetic only. It does not select a medicine,
            recommend a dose, determine frequency, or check contraindications.
          </p>
        </header>

        <section className="rounded-xl border border-rose-300/35 bg-rose-500/10 p-4 text-sm text-rose-100">
          Enter dose parameters only from a current, medicine-specific protocol that
          you have independently verified. Confirm indication, age limits, renal and
          hepatic function, allergies, interactions, formulation, frequency, and
          maximum daily dose separately.
        </section>

        <section className="surface-card-strong grid gap-4 p-5 md:grid-cols-2 md:p-7">
          {FIELDS.map(({ name, label, placeholder }) => (
            <label key={name} className="space-y-2">
              <span className="text-sm text-cyan-50">{label}</span>
              <input
                inputMode="decimal"
                value={inputs[name]}
                onChange={(event) => updateField(name, event.target.value)}
                className="field"
                placeholder={placeholder}
                aria-invalid={Boolean(errors[name])}
                aria-describedby={errors[name] ? `${name}-error` : undefined}
              />
              {errors[name] && (
                <span id={`${name}-error`} className="block text-xs text-rose-200">
                  {errors[name]}
                </span>
              )}
            </label>
          ))}

          <label className="flex items-start gap-3 rounded-lg border border-cyan-200/20 bg-cyan-950/35 p-4 md:col-span-2">
            <input type="checkbox" checked={protocolConfirmed} onChange={(e) => setProtocolConfirmed(e.target.checked)} className="mt-1" />
            <span className="text-sm text-cyan-50/85">
              I independently confirmed the medicine, indication, mg/kg value,
              maximum dose, formulation, and patient-specific safety factors in a
              current authoritative protocol.
            </span>
          </label>
        </section>

        {protocolConfirmed && result ? (
          <section className="surface-card p-5 md:p-7">
            <h2 className="display-title text-2xl">Arithmetic result</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-cyan-200/20 bg-cyan-950/35 p-4">
                <dt className="text-xs uppercase tracking-wide text-cyan-100/60">Calculated amount</dt>
                <dd className="mt-2 text-2xl font-semibold text-cyan-50">{formatAmount(result.calculatedMg)} mg</dd>
              </div>
              <div className="rounded-lg border border-cyan-200/20 bg-cyan-950/35 p-4">
                <dt className="text-xs uppercase tracking-wide text-cyan-100/60">
                  {inputs.maximumDose.trim() ? "After supplied maximum" : "No maximum supplied"}
                </dt>
                <dd className="mt-2 text-2xl font-semibold text-cyan-50">{formatAmount(result.doseMg)} mg</dd>
                {result.capped && <p className="mt-1 text-xs text-amber-200">Capped at the maximum you supplied.</p>}
              </div>
              {result.volumeMl !== null && (
                <div className="rounded-lg border border-cyan-200/20 bg-cyan-950/35 p-4 sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wide text-cyan-100/60">Volume at supplied concentration</dt>
                  <dd className="mt-2 text-2xl font-semibold text-cyan-50">{formatAmount(result.volumeMl)} mL</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 text-sm text-amber-100">
              Independently recalculate and confirm before prescribing or administering.
            </p>
          </section>
        ) : (
          <p className="rounded-xl border border-cyan-200/20 bg-cyan-950/30 p-4 text-sm text-cyan-100/70">
            Complete the required fields, correct any errors, and tick the protocol confirmation to display a result.
          </p>
        )}
      </section>
    </main>
  );
}
