import type { SatisfactionData } from "@/types/api";

interface SatisfactionIndexProps {
  data: SatisfactionData;
}

const SCORE_LABELS: Record<string, string> = {
  "1": "Very dissatisfied",
  "2": "Dissatisfied",
  "3": "Neutral",
  "4": "Satisfied",
  "5": "Very satisfied",
};

export default function SatisfactionIndex({
  data,
}: SatisfactionIndexProps) {
  const maxCount = Math.max(
    ...Object.values(data.distribution).map(Number),
    1
  );

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-[#e5e0d8] bg-white px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wider text-[#8b7355]">
            Scored cases
          </p>
          <p className="mt-1 text-xl font-bold text-[#5c4033]">
            {data.scored_cases}
          </p>
        </div>
        <div className="rounded-lg border border-[#e5e0d8] bg-white px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wider text-[#8b7355]">
            Average score
          </p>
          <p className="mt-1 text-xl font-bold text-[#5c4033]">
            {data.average_score !== null
              ? `${data.average_score.toFixed(2)} / 5.00`
              : "N/A"}
          </p>
        </div>
      </div>

      {/* Distribution bars */}
      <div className="space-y-2">
        {[5, 4, 3, 2, 1].map((score) => {
          const key = String(score);
          const count = data.distribution[key] ?? 0;
          return (
            <div key={key}>
              <div className="mb-0.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#5c4033]">
                  {score} — {SCORE_LABELS[key]}
                </span>
                <span className="text-[#8b7355]">{count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#f6f3ee]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    score >= 4
                      ? "bg-[#15803d]"
                      : score === 3
                        ? "bg-[#d97706]"
                        : "bg-[#b91c1c]"
                  }`}
                  style={{
                    width: `${(count / maxCount) * 100}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
