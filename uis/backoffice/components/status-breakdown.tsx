import type { StatusBreakdownItem } from "@/types/api";

interface StatusBreakdownProps {
  data: Record<string, StatusBreakdownItem>;
}

const STATUS_COLORS: Record<string, string> = {
  OPEN: "bg-[#d97706]",
  CLOSED: "bg-[#15803d]",
  DISCARDED: "bg-[#8b7355]",
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  CLOSED: "Closed",
  DISCARDED: "Discarded",
};

export default function StatusBreakdown({
  data,
}: StatusBreakdownProps) {
  const entries = ["OPEN", "CLOSED", "DISCARDED"]
    .filter((key) => key in data)
    .map((key) => [key, data[key]] as const);

  if (entries.length === 0) {
    return (
      <p className="text-sm italic text-[#8b7355]">
        No status data available.
      </p>
    );
  }

  const maxCount = Math.max(...entries.map(([, v]) => v.count));

  return (
    <div className="space-y-3">
      {entries.map(([status, item]) => (
        <div key={status}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-[#5c4033]">
              {STATUS_LABELS[status] ?? status}
            </span>
            <span className="text-[#8b7355]">
              {item.count} ({item.percentage.toFixed(1)}%)
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#f6f3ee]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${STATUS_COLORS[status] ?? "bg-[#8b7355]"}`}
              style={{
                width: `${maxCount > 0 ? (item.count / maxCount) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
