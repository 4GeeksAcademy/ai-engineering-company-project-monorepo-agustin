interface SummaryCardsProps {
  total: number;
  valid: number;
  invalid: number;
}

export default function SummaryCards({
  total,
  valid,
  invalid,
}: SummaryCardsProps) {
  const cards = [
    {
      label: "Total Records",
      value: total,
      color: "bg-[#f6f3ee] text-[#5c4033] border-[#e5e0d8]",
    },
    {
      label: "Valid Records",
      value: valid,
      color: "bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]",
    },
    {
      label: "Invalid Records",
      value: invalid,
      color: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-lg border px-5 py-4 ${card.color}`}
        >
          <p className="text-xs font-medium uppercase tracking-wider opacity-70">
            {card.label}
          </p>
          <p className="mt-1 text-3xl font-bold">{card.value}</p>
        </div>
      ))}
    </div>
  );
}
