import { strengthLevel } from "@/lib/score";

/** Lead score as broadcast arches: 80+ lights 3, 65-79 lights 2, below 65 lights 1. Always shows the number. */
export function Strength({ score, hot = false, label = true }: { score: number; hot?: boolean; label?: boolean }) {
  return (
    <span className={`sg-strength${hot ? " sg-strength--hot" : ""}`} data-level={strengthLevel(score)} aria-label={`Score ${score} of 100`}>
      <svg className="sg-strength__arches" viewBox="0 0 30 18" aria-hidden="true">
        <path d="M10 16 A5 5 0 0 1 20 16" />
        <path d="M6 16 A9 9 0 0 1 24 16" />
        <path d="M2 16 A13 13 0 0 1 28 16" />
        <circle cx="15" cy="16" r="2.4" />
      </svg>
      {label && <span className="sg-strength__score">{score}</span>}
    </span>
  );
}
