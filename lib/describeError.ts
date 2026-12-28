/**
 * A log-safe description of an error. JSON parse errors quote the text they
 * failed on, which here can be clinical content, so their message is withheld.
 */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "Unknown error";
  return error instanceof SyntaxError
    ? `${error.name}: unparseable model output`
    : `${error.name}: ${error.message.slice(0, 300)}`;
}
