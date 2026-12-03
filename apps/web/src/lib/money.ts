/** Parses a naira amount typed by a user ("1,250,000.50") into kobo. */
export function nairaToKobo(input: string): bigint | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (cleaned === "") return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) throw new Error("Enter an amount like 1,250,000 or 1250000.50");
  const naira = BigInt(match[1]);
  const kobo = BigInt((match[2] ?? "").padEnd(2, "0") || "0");
  return naira * BigInt(100) + kobo;
}

export function formatNaira(kobo: bigint | null | undefined): string {
  if (kobo === null || kobo === undefined) return "—";
  const naira = kobo / BigInt(100);
  const rest = kobo % BigInt(100);
  const whole = naira.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return rest === BigInt(0) ? `₦${whole}` : `₦${whole}.${rest.toString().padStart(2, "0")}`;
}

/** For pre-filling an edit form. */
export function koboToNairaInput(kobo: bigint | null | undefined): string {
  if (kobo === null || kobo === undefined) return "";
  const naira = kobo / BigInt(100);
  const rest = kobo % BigInt(100);
  return rest === BigInt(0) ? naira.toString() : `${naira}.${rest.toString().padStart(2, "0")}`;
}
