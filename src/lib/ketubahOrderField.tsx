import { useEffect, useState } from 'react'
import type { BasicFormField } from '@keystatic/core'

interface Item {
  slug: string
  title: string
  image: string | null
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const BORDER = '1px solid rgba(128,128,128,.45)'

/**
 * Shows every ketubah in the order the shop uses, with thumbnails and arrows to move them.
 * It saves the same list of ketubah names as the old picker did.
 */
export function ketubahOrderField({ label, description, source = 'ketubahs' }: { label: string; description?: string; source?: 'ketubahs' | 'invitations' }): BasicFormField<string[]> {
  const clean = (raw: unknown) => (Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string' && s !== '') : [])
  return {
    kind: 'form',
    label,
    defaultValue: () => [],
    parse: (value) => clean(value),
    serialize: (value) => ({ value }),
    validate: (value) => value,
    reader: { parse: (value) => clean(value) },
    Input: ({ value, onChange }) => <OrderList label={label} description={description} source={source} value={value} onChange={onChange} />,
  }
}

function OrderList({
  label,
  description,
  source,
  value,
  onChange,
}: {
  label: string
  description?: string
  source: 'ketubahs' | 'invitations'
  value: string[]
  onChange: (value: string[]) => void
}) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch('/api/standards', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems((d as Record<string, Item[]>)[source]))
      .catch(() => setFailed(true))
  }, [])

  // Saved order first, then any ketubah not listed yet (they appear after, as on the website).
  const bySlug = new Map((items ?? []).map((k) => [k.slug, k]))
  const order = [...value.filter((s) => bySlug.has(s)), ...(items ?? []).map((k) => k.slug).filter((s) => !value.includes(s))]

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
      {failed && <div style={{ color: '#b3261e' }}>Could not load the list. Reload the page to try again.</div>}
      {!items && !failed && <div style={{ opacity: 0.7 }}>Loading…</div>}
      {order.map((slug, i) => {
        const k = bySlug.get(slug)!
        return (
          <div key={slug} style={{ display: 'flex', alignItems: 'center', gap: 10, border: BORDER, borderRadius: 10, padding: 8 }}>
            <span style={{ width: 22, textAlign: 'center', opacity: 0.6 }}>{i + 1}</span>
            {k.image ? (
              <img src={k.image} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 6 }} />
            ) : (
              <div style={{ width: 56, height: 56, borderRadius: 6, background: 'rgba(128,128,128,.2)' }} />
            )}
            <span style={{ flex: 1, minWidth: 0, fontWeight: 500 }}>{k.title}</span>
            <button type="button" style={btn} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${k.title} up`}>↑</button>
            <button type="button" style={btn} onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`Move ${k.title} down`}>↓</button>
          </div>
        )
      })}
    </div>
  )
}
