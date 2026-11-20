import type { BasicFormField } from '@keystatic/core'

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const BORDER = '1px solid rgba(128,128,128,.45)'

/** A list of fixed items with Up / Down arrows to put them in the order you want. Saves the item values in order. */
export function orderListField({
  label,
  description,
  options,
}: {
  label: string
  description?: string
  options: { label: string; value: string }[]
}): BasicFormField<string[]> {
  const clean = (raw: unknown) => (Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string' && s !== '') : [])
  return {
    kind: 'form',
    label,
    defaultValue: () => [],
    parse: (value) => clean(value),
    serialize: (value) => ({ value }),
    validate: (value) => value,
    reader: { parse: (value) => clean(value) },
    Input: ({ value, onChange }) => {
      const byValue = new Map(options.map((o) => [o.value, o]))
      // Saved order first, then anything not listed yet.
      const order = [...value.filter((v) => byValue.has(v)), ...options.map((o) => o.value).filter((v) => !value.includes(v))]
      const move = (i: number, by: number) => {
        const j = i + by
        if (j < 0 || j >= order.length) return
        const next = [...order]
        ;[next[i], next[j]] = [next[j], next[i]]
        onChange(next)
      }
      const btn = { font: `14px ${FONT}`, border: BORDER, borderRadius: 8, background: 'transparent', color: 'inherit', cursor: 'pointer', width: 40, height: 36 }
      return (
        <div style={{ display: 'grid', gap: 10, fontFamily: FONT, fontSize: 14 }}>
          <div>
            <div style={{ fontWeight: 500 }}>{label}</div>
            {description && <div style={{ opacity: 0.7, fontSize: 13, marginTop: 2 }}>{description}</div>}
          </div>
          {order.map((v, i) => (
            <div key={v} style={{ display: 'flex', alignItems: 'center', gap: 10, border: BORDER, borderRadius: 10, padding: 8 }}>
              <span style={{ width: 22, textAlign: 'center', opacity: 0.6 }}>{i + 1}</span>
              <span style={{ flex: 1, fontSize: 15 }}>{byValue.get(v)!.label}</span>
              <button type="button" aria-label={`Move ${byValue.get(v)!.label} up`} disabled={i === 0} onClick={() => move(i, -1)} style={{ ...btn, opacity: i === 0 ? 0.35 : 1 }}>↑</button>
              <button type="button" aria-label={`Move ${byValue.get(v)!.label} down`} disabled={i === order.length - 1} onClick={() => move(i, 1)} style={{ ...btn, opacity: i === order.length - 1 ? 0.35 : 1 }}>↓</button>
            </div>
          ))}
        </div>
      )
    },
  }
}
