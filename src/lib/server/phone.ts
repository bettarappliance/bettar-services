/** Last 10 digits of a US phone number, or "" if there aren't 10 digits. */
export function last10(input: string | null | undefined): string {
  const d = String(input ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

/** +1XXXXXXXXXX, or null. */
export function toE164(input: string | null | undefined): string | null {
  const d = last10(input);
  return d ? `+1${d}` : null;
}

/** The ways a number is commonly typed into Jobber, for search. */
export function phoneSearchForms(input: string): string[] {
  const d = last10(input);
  if (!d) return [];
  const a = d.slice(0, 3), b = d.slice(3, 6), c = d.slice(6);
  return [d, `${a}-${b}-${c}`, `(${a}) ${b}-${c}`, `${a}.${b}.${c}`, `${b}-${c}`];
}
