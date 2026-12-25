// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Official 5-Tier Prize Pool Definitions
//
// Each draw allocates 5 prizes derived from the 5-digit winning number using
// strict string slicing so leading zeros are preserved at EVERY tier:
//   1st Prize — 5 Digit : ₹1,00,000  (e.g. "00582")
//   2nd Prize — 4 Digit : ₹75,000    (e.g. "0582")
//   3rd Prize — 3 Digit : ₹15,000    (e.g. "582")
//   4th Prize — 2 Digit : ₹1,500     (e.g. "82")
//   5th Prize — 1 Digit : ₹150       (e.g. "2")
// ---------------------------------------------------------------------------

export interface PrizeTierDef {
  rank: number;
  label: string;
  digits: 5 | 4 | 3 | 2 | 1;
  amount: string; // UI display with ₹ symbol
  pdfAmount: string; // PDF WinAnsi-safe display ("Rs.")
}

export interface PrizeAllocation extends PrizeTierDef {
  number: string;
}

export const PRIZE_TIERS: PrizeTierDef[] = [
  { rank: 1, label: "1st Prize", digits: 5, amount: "₹1,00,000", pdfAmount: "Rs. 1,00,000" },
  { rank: 2, label: "2nd Prize", digits: 4, amount: "₹75,000", pdfAmount: "Rs. 75,000" },
  { rank: 3, label: "3rd Prize", digits: 3, amount: "₹15,000", pdfAmount: "Rs. 15,000" },
  { rank: 4, label: "4th Prize", digits: 2, amount: "₹1,500", pdfAmount: "Rs. 1,500" },
  { rank: 5, label: "5th Prize", digits: 1, amount: "₹150", pdfAmount: "Rs. 150" },
];

/** Derives all 5 prize allocations verbatim from a 5-digit string, honoring explicit sheet overrides. */
export function derivePrizeAllocations(
  winningNumber: string,
  overrides?: Partial<Record<1 | 2 | 3 | 4 | 5, string>>
): PrizeAllocation[] {
  const num = winningNumber.trim();
  if (!/^\d{5}$/.test(num)) return [];
  return PRIZE_TIERS.map((tier) => ({
    ...tier,
    number: overrides?.[tier.rank as 1 | 2 | 3 | 4 | 5] || num.slice(-tier.digits),
  }));
}
