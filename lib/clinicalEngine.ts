export type ClinicalAnalysis = {
  clinicalSummary: string;
  possibleConsiderations: string[];
  differential: Array<{
    condition: string;
    rationale: string;
    priority: "high" | "medium" | "low";
  }>;
  suggestedChecks: string[];
  redFlags: string[];
  lessLikely: string[];
  missingInformation: string[];
  detectedSignals: string[];
  reasoningNarrative: string;
  urgency: {
    level: "emergency" | "urgent" | "soon" | "routine" | "monitor";
    timeframe: string;
    rationale: string;
  };
  nextBestActions: string[];
  guidelineReferences: Array<{
    title: string;
    organization: string;
    year: string;
    url: string;
    relevance: string;
  }>;
  clinicalNote: string;
  soapNote: string;
  referralLetter: string;
  workNote: string;
  medicationSafetyNote: string;
  safetyNote: string;
};

type RuleSet = {
  name: string;
  matchers: RegExp[];
  considerations: string[];
  suggestedChecks: string[];
  redFlags: string[];
  lessLikely?: string[];
  detectedSignals: string[];
};

const RULESETS: RuleSet[] = [
  {
    name: "cardiac-chest-pain",
    matchers: [
      /\bchest pain\b/i,
      /\bexertional\b/i,
      /\bangina\b/i,
      /\bchest (?:pressure|tightness|heaviness|discomfort)\b/i,
      /\b(?:pressure|tightness|heaviness) (?:in|across|on|over) (?:the |his |her |their )?chest\b/i,
    ],
    considerations: [
      "Acute coronary syndrome",
      "Stable angina",
      "Gastro-oesophageal reflux disease",
      "Musculoskeletal chest pain",
    ],
    suggestedChecks: [
      "12-lead ECG",
      "Cardiac enzymes if clinically indicated",
      "Focused cardiovascular exam and vital signs review",
      "Cardiovascular risk factor assessment",
    ],
    redFlags: [
      "Pain at rest or rapidly worsening symptoms",
      "Associated syncope, diaphoresis, or nausea",
      "Radiation to jaw or left arm",
      "Known cardiovascular disease or multiple risk factors",
    ],
    lessLikely: [
      "Traumatic injury if no injury history is described",
      "Infective cause if fever and cough are absent",
    ],
    detectedSignals: [
      "Chest pain language detected",
      "Potential exertional/cardiac pattern",
    ],
  },
  {
    name: "respiratory",
    matchers: [/\bcough\b/i, /\b(?:shortness of breath|short of breath|breathless(?:ness)?|sob)\b/i, /\bdyspno?ea\b/i, /\bwheez(?:e|es|ing|y)\b/i],
    considerations: [
      "Lower respiratory tract infection",
      "Asthma or reactive airway flare",
      "Pulmonary embolic process if risk factors fit",
      "Cardiac cause of breathlessness",
    ],
    suggestedChecks: [
      "Respiratory rate and oxygen saturation",
      "Chest examination",
      "Chest imaging if symptoms or exam warrant it",
      "Review PE and infection risk factors",
    ],
    redFlags: [
      "Hypoxia or increased work of breathing",
      "Hemoptysis or pleuritic chest pain",
      "New confusion or exhaustion",
      "Hypotension or tachycardia out of proportion",
    ],
    lessLikely: [
      "Upper-airway-only process if lower respiratory features dominate",
    ],
    detectedSignals: [
      "Respiratory symptom language detected",
    ],
  },
  {
    name: "infection-fever",
    matchers: [
      /\bfever\b/i,
      /\bpyrexia\b/i,
      /\bchills?\b/i,
      /\brigors?\b/i,
      /\bunwell\b/i,
    ],
    considerations: [
      "Viral or bacterial infective process",
      "Early sepsis or systemic infection if physiology is abnormal",
      "Localized infection requiring source review",
      "Non-infective inflammatory cause if infection is not supported",
    ],
    suggestedChecks: [
      "Full vital signs review including temperature and blood pressure",
      "Look for likely infective source on focused history and examination",
      "Assess hydration, perfusion, and mental state",
      "Basic bloods and cultures if clinically indicated",
    ],
    redFlags: [
      "Hypotension, tachycardia, or altered mental status",
      "Escalating fever with rigors or poor oral intake",
      "Concern for sepsis, meningism, or severe focal infection",
      "Immunocompromise or frailty with systemic symptoms",
    ],
    lessLikely: [
      "Minor self-limited illness if systemic compromise is described",
    ],
    detectedSignals: [
      "Systemic infective symptom language detected",
    ],
  },
  {
    name: "abdominal",
    matchers: [/\babdominal pain\b/i, /\bepigastric\b/i, /\bruq\b/i, /\bnausea\b/i, /\bvomit(?:ing|ed|s)?\b/i],
    considerations: [
      "Biliary or upper gastrointestinal pathology",
      "Peptic ulcer or gastritis pattern",
      "Pancreatic or hepatobiliary process if severe",
      "Non-specific abdominal pain",
    ],
    suggestedChecks: [
      "Abdominal exam with localization and guarding review",
      "Hydration status and vital signs",
      "Basic laboratory panel if clinically indicated",
      "Targeted imaging depending on site and severity",
    ],
    redFlags: [
      "Peritonitic features or involuntary guarding",
      "Persistent vomiting or GI bleeding",
      "Fever with severe or worsening pain",
      "Hemodynamic instability",
    ],
    lessLikely: [
      "Benign self-limited cause if pain is escalating or localized",
    ],
    detectedSignals: [
      "Abdominal symptom language detected",
    ],
  },
  {
    name: "urinary",
    matchers: [
      /\bdysuria\b/i,
      /\burinary (?:frequency|urgency)\b|\bfrequency (?:and|or) urgency\b|\burgency (?:and|or) frequency\b/i,
      /\bfrequency of (?:urination|micturition)\b/i,
      /\bflank pain\b/i,
      /\bhaematuria\b|\bhematuria\b/i,
    ],
    considerations: [
      "Lower urinary tract infection",
      "Pyelonephritis or upper urinary infection",
      "Renal colic or obstructive uropathy",
      "Non-infective urinary tract irritation or bleeding source",
    ],
    suggestedChecks: [
      "Urinalysis and focused urinary symptom review",
      "Temperature, hydration status, and CVA tenderness assessment",
      "Pregnancy status where relevant",
      "Renal imaging if obstruction, severe pain, or recurrent stone history is suspected",
    ],
    redFlags: [
      "Fever with flank pain or vomiting",
      "Sepsis physiology or inability to tolerate fluids",
      "Visible hematuria with clots or retention symptoms",
      "Single kidney, pregnancy, or obstruction concern",
    ],
    lessLikely: [
      "Simple cystitis if systemic illness or severe flank pain is present",
    ],
    detectedSignals: [
      "Urinary tract symptom language detected",
    ],
  },
  {
    name: "back-pain",
    matchers: [
      /\bback pain\b/i,
      /\blower back\b/i,
      /\blumbar\b/i,
      /\bsciatica\b/i,
      /\bradicular\b/i,
    ],
    considerations: [
      "Mechanical back pain",
      "Radicular irritation or nerve root compression",
      "Spinal infection or malignancy if risk features fit",
      "Renal or referred pain source if history is atypical",
    ],
    suggestedChecks: [
      "Focused spine and neurologic examination",
      "Clarify trauma, cancer, steroid, and infection history",
      "Assess mobility, bladder or bowel symptoms, and saddle sensation",
      "Imaging only if red flags or persistent severe symptoms support it",
    ],
    redFlags: [
      "Urinary retention or bowel dysfunction",
      "Saddle anesthesia or progressive neurologic deficit",
      "Fever, immunosuppression, or malignancy history",
      "Major trauma or suspected fracture",
    ],
    lessLikely: [
      "Simple mechanical strain if cauda equina or infection features are present",
    ],
    detectedSignals: [
      "Back pain language detected",
    ],
  },
  {
    name: "neuro",
    matchers: [/\bheadache\b/i, /\bweakness\b/i, /\bnumb(?:ness)?\b/i, /\bseizure\b/i, /\bconfusion\b/i],
    considerations: [
      "Primary headache syndrome",
      "Neurologic event requiring exclusion",
      "Metabolic or toxic contributor",
      "Infective or inflammatory CNS process if other features fit",
    ],
    suggestedChecks: [
      "Focused neurologic examination",
      "Time course and deficit progression review",
      "Capillary glucose and other bedside basics as appropriate",
      "Urgent imaging or escalation if focal deficits are present",
    ],
    redFlags: [
      "Sudden severe onset",
      "Focal neurologic deficit",
      "Reduced consciousness or seizure activity",
      "Meningism, fever, or immunocompromise context",
    ],
    lessLikely: [
      "Benign headache pattern if neurologic deficits are described",
    ],
    detectedSignals: [
      "Neurologic symptom language detected",
    ],
  },
  {
    name: "dizziness-syncope",
    matchers: [
      /\bdizz(?:y|iness)\b/i,
      /\blight-?headed\b/i,
      /\bvertigo\b/i,
      /\bsyncope\b/i,
      /\bfaint(?:ed|ing)?\b/i,
    ],
    considerations: [
      "Benign vestibular or orthostatic cause",
      "Cardiovascular or arrhythmic event requiring exclusion",
      "Volume depletion or medication-related effect",
      "Neurologic cause if focal features or severe headache coexist",
    ],
    suggestedChecks: [
      "Orthostatic vitals and cardiovascular assessment",
      "Clarify triggers, prodrome, loss of consciousness, and recovery",
      "Medication and fluid balance review",
      "ECG and escalation if syncope or high-risk features are present",
    ],
    redFlags: [
      "Exertional syncope or no prodrome",
      "Chest pain, palpitations, or breathlessness around the event",
      "Neurologic deficit, severe headache, or persistent confusion",
      "Injury from collapse or recurrent episodes",
    ],
    lessLikely: [
      "Benign positional dizziness if cardiovascular or neurologic features dominate",
    ],
    detectedSignals: [
      "Dizziness or syncope language detected",
    ],
  },
];

const RISK_SIGNAL_RULES: Array<{ label: string; regex: RegExp; checks?: string[]; flags?: string[] }> = [
  {
    label: "Diabetes risk noted",
    regex: /\bdiabet(?:es|ic)\b|\bdm\b/i,
    checks: ["Review glycaemic control and vascular risk context"],
  },
  {
    label: "Hypertension risk noted",
    regex: /\bhypertension\b|\bhtn\b/i,
    checks: ["Review blood pressure history and cardiovascular risk burden"],
  },
  {
    label: "Smoking history noted",
    regex: /\bsmok(?:er|ing)\b/i,
    checks: ["Account for smoking as a cardiopulmonary risk amplifier"],
  },
  {
    label: "Fever reported",
    regex: /\bfever\b|\bpyrexia\b/i,
    flags: ["Infective cause moves higher if systemic features are present"],
  },
  {
    label: "Pregnancy context noted",
    regex: /\bpregnan(?:t|cy)\b|\bantepartum\b|\bpostpartum\b/i,
    checks: ["Adjust differential and medication safety to pregnancy context"],
    flags: ["Escalate earlier where pregnancy-related risk could change urgency"],
  },
  {
    label: "Syncope reported",
    regex: /\bsyncope\b|\bfaint(?:ed|ing)?\b/i,
    flags: ["Syncope is a high-priority escalation signal"],
  },
  {
    label: "Rest pain reported",
    regex: /\bat rest\b/i,
    flags: ["Symptoms occurring at rest raise urgency"],
  },
];

function unique(items: string[]): string[] {
  return [...new Set(items)];
}

const NEGATION_BEFORE =
  /\b(?:no|denies|denied|without|nil|negative for)\s+(?:(?:any|known|current|recent|associated|new|further|history of|evidence of|signs? of)\s+)*(?:[\w-]+(?:\s+[\w-]+)?\s+(?:or|nor)\s+)?$/i;

/**
 * True when the pattern occurs at least once without being directly negated
 * ("no chest pain", "denies fever or chills"). Only a negation right before the
 * term counts, so unusual phrasing is treated as present, not dropped.
 */
export function mentions(text: string, pattern: RegExp): boolean {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
    const before = text.slice(Math.max(0, match.index - 80), match.index);
    if (!NEGATION_BEFORE.test(before)) return true;
  }
  return false;
}

/**
 * Observations in the extreme (single-parameter score of 3) range of NEWS2,
 * Royal College of Physicians, 2017. These are adult thresholds. The GCS check
 * stands in for the NEWS2 "not alert" criterion.
 */
const VITAL_SIGN_RULES: Array<{
  label: string;
  regex: RegExp;
  isCritical: (value: number) => boolean;
}> = [
  {
    label: "GCS",
    regex: /\bgcs\s*(?:score|of|is|was|[:=])?\s*(\d{1,2})\b/gi,
    isCritical: (value) => value >= 3 && value < 15,
  },
  {
    label: "Systolic BP",
    regex: /\b(\d{2,3})\s*\/\s*\d{2,3}\b(?!\s*\/)/g,
    isCritical: (value) => (value >= 40 && value <= 90) || (value >= 220 && value <= 300),
  },
  {
    label: "SpO2",
    regex: /\b(?:spo2|sp02|sao2|sats?|oxygen saturations?|o2 sats?)\s*(?:of|is|was|at|[:=])?\s*(\d{2,3})\b/gi,
    isCritical: (value) => value >= 40 && value <= 91,
  },
  {
    label: "Respiratory rate",
    regex: /\b(?:rr|resp(?:iratory)? rate)\s*(?:of|is|was|[:=])?\s*(\d{1,2})\b/gi,
    isCritical: (value) => value <= 8 || value >= 25,
  },
  {
    label: "Heart rate",
    regex: /\b(?:hr|heart rate|pulse(?: rate)?)\s*(?:of|is|was|[:=])?\s*(\d{2,3})\b/gi,
    isCritical: (value) => value <= 40 || value >= 131,
  },
];

const CRITICAL_FEATURE_RULES: Array<{ label: string; regex: RegExp }> = [
  {
    label: "Reduced consciousness",
    regex: /\b(?:unconscious|unresponsive|obtunded|(?:reduced|decreased|altered) (?:level of )?consciousness)\b/i,
  },
  {
    label: "Chest pain at rest",
    regex: /\b(?:chest pain|angina)(?: \w+){0,3} at rest\b/i,
  },
  {
    label: "Sudden severe headache",
    regex: /\b(?:thunderclap|worst headache|sudden(?:[- ]onset)? severe headache)\b/i,
  },
  {
    label: "Possible acute stroke feature",
    regex: /\b(?:facial droop|slurred speech|hemi(?:paresis|plegia)|(?:one|left|right)[- ]sided weakness)\b/i,
  },
  {
    label: "Possible cauda equina feature",
    regex: /\b(?:saddle an(?:ae|e)sthesia|saddle numbness)\b/i,
  },
  {
    label: "Significant bleeding",
    regex: /\b(?:ha?ematemesis|mela?ena|vomiting blood)\b/i,
  },
  {
    label: "Airway or breathing compromise",
    regex: /\b(?:stridor|cyanos(?:is|ed)|cyanotic|anaphyla(?:xis|ctic))\b/i,
  },
  {
    label: "Possible meningism",
    regex: /\b(?:neck stiffness|stiff neck|meningism|non-?blanching)\b/i,
  },
  {
    label: "Suicide or self-harm risk",
    regex: /\b(?:suicidal|suicide attempt|overdose)\b/i,
  },
];

function findCriticalFeatures(text: string): string[] {
  const found = CRITICAL_FEATURE_RULES.filter((rule) =>
    mentions(text, rule.regex)
  ).map((rule) => rule.label);

  for (const rule of VITAL_SIGN_RULES) {
    for (const match of text.matchAll(rule.regex)) {
      if (rule.isCritical(Number(match[1]))) {
        found.push(`${rule.label} ${match[1]}`);
        break;
      }
    }
  }

  return found;
}

function scoreRules(text: string): RuleSet[] {
  return RULESETS
    .map((rule) => ({
      rule,
      score: rule.matchers.reduce(
        (count, matcher) => count + (mentions(text, matcher) ? 1 : 0),
        0
      ),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.rule);
}

export function analyzeClinicalNotes(input: {
  notes?: string;
  summary?: string;
  followUp?: string;
}): ClinicalAnalysis {
  const combinedText = `${input.notes ?? ""}\n${input.summary ?? ""}\n${input.followUp ?? ""}`.trim();

  if (!combinedText) {
    return {
      clinicalSummary: "Insufficient clinical information was supplied.",
      possibleConsiderations: [
        "Insufficient information for rule-based analysis",
      ],
      differential: [],
      suggestedChecks: [
        "Add symptom details, onset, negatives, and risk factors",
      ],
      redFlags: [
        "Escalate immediately if the patient is unstable or deteriorating",
      ],
      lessLikely: [
        "No lower-probability conditions inferred from the current text",
      ],
      missingInformation: [
        "Presenting complaint, onset, severity, relevant history, examination, and vital signs",
      ],
      detectedSignals: ["No clinical content detected"],
      reasoningNarrative:
        "The available information is insufficient to construct a meaningful clinical reasoning pathway.",
      urgency: {
        level: "urgent",
        timeframe: "Clinical review required before urgency can be determined",
        rationale: "Insufficient information is available to safely classify urgency.",
      },
      nextBestActions: ["Add sufficient clinical history and objective findings"],
      guidelineReferences: [],
      clinicalNote: "Clinical note\n\nInsufficient information documented.",
      soapNote: "SOAP note\n\nS: [not provided]\nO: [not provided]\nA: Insufficient information\nP: Obtain clinical information.",
      referralLetter:
        "Referral letter\n\nInsufficient information is available to prepare a referral.",
      workNote:
        "Work note\n\nA clinical attendance occurred. Functional recommendations were not provided.",
      medicationSafetyNote:
        "No medication dose should be calculated from insufficient information.",
      safetyNote:
        "Rule-based support only. Output depends entirely on the clinician-authored text provided.",
    };
  }

  const criticalFeatures = findCriticalFeatures(combinedText);
  const matchedRules = scoreRules(combinedText);
  const seededRules = matchedRules.length > 0 ? matchedRules.slice(0, 2) : [];

  const possibleConsiderations = unique(
    seededRules.flatMap((rule) => rule.considerations)
  );
  const suggestedChecks = unique(
    seededRules.flatMap((rule) => rule.suggestedChecks)
  );
  const redFlags = unique(seededRules.flatMap((rule) => rule.redFlags));
  const lessLikely = unique(
    seededRules.flatMap((rule) => rule.lessLikely ?? [])
  );
  const detectedSignals = unique(
    seededRules.flatMap((rule) => rule.detectedSignals)
  );

  for (const signalRule of RISK_SIGNAL_RULES) {
    if (mentions(combinedText, signalRule.regex)) {
      detectedSignals.push(signalRule.label);
      if (signalRule.checks) {
        suggestedChecks.push(...signalRule.checks);
      }
      if (signalRule.flags) {
        redFlags.push(...signalRule.flags);
      }
    }
  }

  const documentedRedFlags = criticalFeatures.map(
    (feature) => `Documented: ${feature}`
  );

  if (possibleConsiderations.length === 0) {
    possibleConsiderations.push(
      "[no pattern recognised by the built-in rules; clinician to complete]"
    );
  }

  if (suggestedChecks.length === 0) {
    suggestedChecks.push(
      "Clarify onset, severity, timeline, and associated symptoms",
      "Document key negatives and risk factors"
    );
  }

  if (redFlags.length === 0) {
    redFlags.push(
      "Hemodynamic instability",
      "Rapid deterioration or severe uncontrolled symptoms"
    );
  }

  if (lessLikely.length === 0) {
    lessLikely.push(
      "Conditions without supporting features in the current notes"
    );
  }

  return {
    clinicalSummary: combinedText.slice(0, 700),
    possibleConsiderations: unique(possibleConsiderations).slice(0, 5),
    differential: unique(seededRules.flatMap((rule) => rule.considerations))
      .slice(0, 5)
      .map((condition) => ({
        condition,
        rationale:
          "Suggested by keywords in the notes, not by clinical assessment. The order does not reflect likelihood; correlate with history and examination.",
        priority: "medium" as const,
      })),
    suggestedChecks: unique(suggestedChecks).slice(0, 6),
    // Every documented feature is kept; only the generic prompts are trimmed.
    redFlags: [
      ...documentedRedFlags,
      ...unique(redFlags)
        .slice(0, 6)
        .map((flag) => `Check for: ${flag}`),
    ],
    lessLikely: unique(lessLikely).slice(0, 4),
    missingInformation: [
      "Confirm onset, duration, severity, progression, and associated symptoms",
      "Document relevant vital signs, examination findings, comorbidities, medicines, and key negatives",
    ],
    detectedSignals: unique(detectedSignals).slice(0, 6),
    reasoningNarrative: seededRules.length === 0
      ? "The built-in rules did not recognise this presentation, so no differential is offered. They cover chest pain, respiratory, abdominal, neurologic, infection, urinary, back pain, and dizziness presentations only."
      : "The built-in rules matched the documented presentation to a limited set of clinical patterns. Review the listed time-critical possibilities first, then use targeted history, examination, and investigations to refine the differential.",
    // Keyword rules cannot establish that a patient is safe to wait, so the
    // fallback never reports anything lower than "urgent".
    urgency:
      criticalFeatures.length > 0
        ? {
            level: "emergency",
            timeframe: "Immediate clinical assessment",
            rationale: `The notes document: ${criticalFeatures.join("; ")}. Vital-sign limits are adult NEWS2 values; interpret them by age and context.`,
          }
        : {
            level: "urgent",
            timeframe: "Not established by rules; clinician to determine",
            rationale:
              "No critical feature was recognised by the built-in keyword rules. This does not exclude one. Confirm urgency against current physiology and examination.",
          },
    nextBestActions: unique([
      ...(criticalFeatures.length > 0
        ? ["Assess the patient immediately and escalate according to local emergency protocol"]
        : []),
      ...suggestedChecks,
    ]).slice(0, 4),
    guidelineReferences: [],
    clinicalNote: [
      "Clinical note",
      "",
      combinedText,
      "",
      `Assessment considerations: ${unique(possibleConsiderations).slice(0, 5).join("; ")}.`,
      `Suggested next steps: ${unique(suggestedChecks).slice(0, 6).join("; ")}.`,
    ].join("\n"),
    soapNote: [
      "SOAP note",
      "",
      `S: ${combinedText}`,
      "O: [objective findings not separately provided]",
      `A: ${unique(possibleConsiderations).slice(0, 5).join("; ")}.`,
      `P: ${unique(suggestedChecks).slice(0, 6).join("; ")}.`,
    ].join("\n"),
    referralLetter: [
      "Dear Colleague,",
      "",
      "Please assess this patient based on the following anonymized clinical summary:",
      combinedText,
      "",
      `Key considerations: ${unique(possibleConsiderations).slice(0, 5).join("; ")}.`,
      `Documented features of concern: ${criticalFeatures.join("; ") || "[clinician to complete]"}.`,
      "",
      "Kind regards,",
      "Referring clinician",
    ].join("\n"),
    workNote: [
      "To whom it may concern,",
      "",
      "This confirms that the individual attended a clinical consultation.",
      "Any work restrictions or dates should be completed by the treating clinician.",
      "",
      "No diagnosis or unnecessary clinical detail is included in this note.",
    ].join("\n"),
    medicationSafetyNote:
      "Medication selection and dosing require a verified medicine-specific protocol, patient factors, contraindication review, and clinician confirmation. Do not use the rule fallback to determine a dose.",
    safetyNote:
      "Rule-based support only. This prototype is strongest for a limited set of presentation patterns and does not diagnose, prescribe, or replace clinical judgment.",
  };
}
