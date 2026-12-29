import type { CategoryBreakdownItem } from "@/types/api";

interface CategoryBreakdownProps {
  data: Record<string, CategoryBreakdownItem>;
}

const BAR_COLORS = [
  "bg-[#b91c1c]",
  "bg-[#d97706]",
  "bg-[#15803d]",
  "bg-[#5c4033]",
  "bg-[#8b7355]",
];

export default function CategoryBreakdown({
  data,
}: CategoryBreakdownProps) {
  const entries = Object.entries(data).sort(
    ([, a], [, b]) => b.count - a.count
  );

  if (entries.length === 0) {
    return (
      <p className="text-sm italic text-[#8b7355]">
        No category data available.
      </p>
    );
  }

  const maxCount = Math.max(...entries.map(([, v]) => v.count));

  return (
    <div className="space-y-3">
      {entries.map(([category, item], idx) => (
        <div key={category}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-[#5c4033]">
              {category.replace(/_/g, " ")}
            </span>
            <span className="text-[#8b7355]">
              {item.count} ({item.percentage.toFixed(1)}%)
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#f6f3ee]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${BAR_COLORS[idx % BAR_COLORS.length]}`}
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
