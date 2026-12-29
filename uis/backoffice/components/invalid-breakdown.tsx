interface InvalidBreakdownProps {
  breakdown: Record<string, number>;
}

export default function InvalidBreakdown({
  breakdown,
}: InvalidBreakdownProps) {
  const entries = Object.entries(breakdown);

  if (entries.length === 0) {
    return (
      <p className="text-sm italic text-[#8b7355]">
        No invalid records found.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#e5e0d8]">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#5c4033]">
            <th className="px-4 py-2 font-medium">Validation Rule</th>
            <th className="px-4 py-2 font-medium text-right">Count</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#e5e0d8]">
          {entries.map(([rule, count]) => (
            <tr key={rule} className="bg-white">
              <td className="px-4 py-2 text-[#5c4033]">{rule}</td>
              <td className="px-4 py-2 text-right font-medium text-[#b91c1c]">
                {count}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
