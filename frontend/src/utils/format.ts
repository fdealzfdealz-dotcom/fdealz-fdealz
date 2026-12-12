/** Formats an amount as Indian rupees, e.g. 124999.5 -> "₹1,24,999.50". */
export function formatINR(amount: string | number): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `₹${amount}`;
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
