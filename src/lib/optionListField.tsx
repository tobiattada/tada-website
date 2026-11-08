import { useState } from 'react'
import type { BasicFormField } from '@keystatic/core'

export interface Option {
  label: string
  price: number | null
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const BORDER = '1px solid rgba(128,128,128,.45)'

const clean = (raw: unknown): Option[] =>
  Array.isArray(raw)
    ? raw.map((r) => ({
        label: String((r as Option)?.label ?? ''),
        price: typeof (r as Option)?.price === 'number' ? (r as Option).price : null,
      }))
    : []

/**
 * An editable list of options (label + price) for sizes or text languages. It stores the same list in the
 * content file as the plain list field did, and adds a button that copies the standard options from the
 * Ketubah shop page into this ketubah so you can start from them and edit.
 */
export function optionListField({
  label,
  description,
  source,
  labelName,
  labelHint,
  priceName,
  priceRequired = false,
}: {
  label: string
  description?: string
  /** Which standard list the copy button brings in. */
  source: 'sizes' | 'languages'
  labelName: string
  labelHint?: string
  priceName: string
  priceRequired?: boolean
}): BasicFormField<Option[]> {
  return {
    kind: 'form',
    label,
    defaultValue: () => [],
    parse: (value) => clean(value),
    serialize: (value) => ({
      value: value.map((o) => (o.price === null ? { label: o.label } : { label: o.label, price: o.price })),
    }),
    validate: (value) => value,
    reader: { parse: (value) => clean(value) },
    Input: ({ value, onChange }) => (
      <OptionList
        label={label}
        description={description}
        source={source}
        labelName={labelName}
        labelHint={labelHint}
        priceName={priceName}
        priceRequired={priceRequired}
        value={value}
        onChange={onChange}
      />
    ),
  }
}

function OptionList({
  label,
  description,
  source,
  labelName,
  labelHint,
  priceName,
  priceRequired,
  value,
  onChange,
}: {
  label: string
  description?: string
  source: 'sizes' | 'languages'
  labelName: string
  labelHint?: string
  priceName: string
  priceRequired: boolean
  value: Option[]
  onChange: (value: Option[]) => void
}) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (i: number, patch: Partial<Option>) => onChange(value.map((o, n) => (n === i ? { ...o, ...patch } : o)))
  const move = (i: number, by: number) => {
    const j = i + by
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  const copyStandard = async () => {
    setNote('')
    setBusy(true)
    try {
      const res = await fetch('/api/standards', { cache: 'no-store' })
      if (!res.ok) throw new Error()
      const standard = clean(((await res.json()) as Record<string, unknown>)[source])
      if (!standard.length) {
        setNote('No standard options are set yet. Add them on the Ketubah shop page first.')
        return
      }
      if (value.length > 0 && !window.confirm('Replace the options below with the standard ones?')) return
      onChange(standard)
      setNote(`Copied ${standard.length} standard option${standard.length === 1 ? '' : 's'}. Edit them below as needed.`)
    } catch {
      setNote('Could not load the standard options. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const box = {
    font: `14px ${FONT}`,
    color: 'inherit',
    background: 'transparent',
    border: BORDER,
    borderRadius: 8,
    padding: '8px 10px',
    minWidth: 0,
    boxSizing: 'border-box' as const,
  }
  const small = { ...box, cursor: 'pointer', padding: '8px 10px', lineHeight: 1 }

  return (
    <div style={{ display: 'grid', gap: 10, fontFamily: FONT, fontSize: 14 }}>
      <div>
        <div style={{ fontWeight: 500 }}>{label}</div>
        {description && <div style={{ opacity: 0.7, fontSize: 13, marginTop: 2 }}>{description}</div>}
      </div>

      {value.length === 0 && (
        <div style={{ opacity: 0.7, fontStyle: 'italic' }}>
          Empty: this ketubah uses the standard options from the Ketubah shop page.
        </div>
      )}

      {value.map((o, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) auto auto auto', gap: 6, alignItems: 'end' }}>
          <label style={{ display: 'grid', gap: 3, fontSize: 12, opacity: 0.85 }}>
            {i === 0 ? labelName : <span style={{ visibility: 'hidden' }}>{labelName}</span>}
            <input
              style={box}
              value={o.label}
              placeholder={labelHint}
              onChange={(e) => set(i, { label: e.target.value })}
              aria-label={`${labelName} ${i + 1}`}
            />
          </label>
          <label style={{ display: 'grid', gap: 3, fontSize: 12, opacity: 0.85 }}>
            {i === 0 ? priceName : <span style={{ visibility: 'hidden' }}>{priceName}</span>}
            <input
              style={{ ...box, borderColor: priceRequired && o.price === null ? '#d33' : undefined }}
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={o.price ?? ''}
              onChange={(e) => set(i, { price: e.target.value === '' ? null : Number(e.target.value) })}
              aria-label={`${priceName} ${i + 1}`}
            />
          </label>
          <button type="button" style={small} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
          <button type="button" style={small} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">↓</button>
          <button type="button" style={small} onClick={() => onChange(value.filter((_, n) => n !== i))} aria-label="Remove">✕</button>
        </div>
      ))}

      {priceRequired && value.some((o) => o.price === null) && (
        <div style={{ color: '#d33', fontSize: 13 }}>
          Every size needs a price. Sizes without one will not be shown on the website.
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" style={small} onClick={() => onChange([...value, { label: '', price: null }])}>
          + Add
        </button>
        <button type="button" style={small} onClick={copyStandard} disabled={busy}>
          {busy ? 'Copying…' : 'Copy the standard options here'}
        </button>
      </div>
      {note && <div style={{ fontSize: 13, opacity: 0.85 }}>{note}</div>}
    </div>
  )
}
