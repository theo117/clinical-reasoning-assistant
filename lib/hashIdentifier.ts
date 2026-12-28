import { createHash } from "node:crypto";

/** A stable stand-in for an account ID, for services that need not know it. */
export function hashIdentifier(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
