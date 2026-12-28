export type PhiMatch = {
  label: string;
  value: string;
};

const MONTH =
  "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";

const RULES: Array<{ label: string; regex: RegExp }> = [
  { label: "Email address", regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  {
    label: "US phone number",
    regex: /\b(?:\+1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/,
  },
  {
    label: "South African phone number",
    // Digit grouping is fixed for local numbers so that a date followed by a
    // time ("05-12-2026 10:30") is not mistaken for a phone number.
    regex:
      /(?<![\d+])(?:(?:\+|00)27[-.\s]?(?:\(0\)[-.\s]?)?(?:\d[-.\s]?){8}\d|27\d{9}|\(?0\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}|0\d{3}[-.\s]\d{3}[-.\s]\d{3})(?!\d)/,
  },
  { label: "US SSN", regex: /\b\d{3}-\d{2}-\d{4}\b/ },
  {
    label: "South African ID-like number",
    regex: /\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[-\s]?\d{4}[-\s]?\d{2}[-\s]?\d\b/,
  },
  { label: "MRN-like ID", regex: /\b(?:mrn|medical record|patient id)\s*[:#-]?\s*[a-z0-9-]{4,}\b/i },
  {
    label: "DOB-like date",
    regex: new RegExp(
      String.raw`\b(?:dob|d\.o\.b\.?|date of birth|born(?: on)?)\s*[:#-]?\s*(?:` +
        String.raw`\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}[/.-]\d{1,2}[/.-]\d{1,2}|` +
        String.raw`${MONTH}\s+\d{1,2},?\s+\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+${MONTH},?\s+\d{2,4})\b`,
      "i"
    ),
  },
  {
    label: "Patient name keyword",
    regex: /\b(?:patient name|name)\s*[:#-]\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/,
  },
  {
    // Dr and Prof are omitted: they normally name a colleague, not the patient.
    label: "Titled name",
    regex: /\b(?:Mr|Mrs|Ms|Miss|Mnr|Mev|Mej)\.?\s+(?:(?:van|von|de|der|den|du|le|la)\s+){0,3}[A-Z][a-z'’-]+/,
  },
  {
    // Case-sensitive and limited to capitalised street names, so that prose
    // such as "3 days ago, seen by dr" is not mistaken for an address.
    label: "Street address",
    regex: /\b\d{1,5}[A-Za-z]?\s+(?:[A-Z][\w'’.-]*\s+){1,4}(?:[Ss]treet|St|[Aa]venue|Ave|[Rr]oad|Rd|[Bb]oulevard|Blvd|[Ll]ane|Ln|[Dd]rive|Dr(?!\.?\s+[A-Z])|[Cc]rescent|Cres)\b/,
  },
];

export function detectPhi(text: string): PhiMatch[] {
  if (!text.trim()) {
    return [];
  }

  const matches: PhiMatch[] = [];

  for (const rule of RULES) {
    const hit = text.match(rule.regex);
    if (hit?.[0]) {
      matches.push({ label: rule.label, value: hit[0].slice(0, 80) });
    }
  }

  return matches;
}
