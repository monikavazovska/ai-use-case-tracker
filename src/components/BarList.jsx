// A simple horizontal bar chart for ONE series: name, bar, value at the tip.
// - one color (single series, so no legend); text stays in text colors
// - bars are thin (12px), grow from the left baseline, rounded at the data end
// - every bar has a hover tooltip and an accessible name with the exact value
// The names and numbers are printed as text, so the list doubles as a table.

const BAR_COLOR = '#4f46e5' // indigo-600, validated: >= 3:1 on the white card

export default function BarList({ items, format = (v) => String(v), unit = '' }) {
  const max = Math.max(...items.map((i) => i.value), 0)

  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const pct = max > 0 ? (item.value / max) * 100 : 0
        const text = `${item.label}: ${format(item.value)}${unit}`
        return (
          <li key={item.label} className="grid grid-cols-[8rem_1fr] items-center gap-3 text-sm">
            <span className="truncate text-slate-700" title={item.label}>
              {item.label}
            </span>
            <div className="flex items-center gap-2" title={text} aria-label={text} role="img">
              {item.value > 0 && (
                <div
                  className="h-3 rounded-r"
                  style={{ width: `${Math.max(pct * 0.85, 1)}%`, backgroundColor: BAR_COLOR }}
                />
              )}
              <span className="font-medium tabular-nums text-slate-800">{format(item.value)}</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
