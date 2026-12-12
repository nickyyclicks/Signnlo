export function WinMark() {
  return (
    <svg className="sg-win__mark" viewBox="0 0 44 30" aria-hidden="true">
      <path d="M14 26 A8 8 0 0 1 30 26" />
      <path d="M7 26 A15 15 0 0 1 37 26" />
      <path d="M2 26 A20 20 0 0 1 42 26" style={{ opacity: 0 }} />
      <circle cx="22" cy="26" r="3" />
    </svg>
  );
}
export const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
