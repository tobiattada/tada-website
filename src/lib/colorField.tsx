import { useEffect, useState } from 'react'
import type { BasicFormField } from '@keystatic/core'
import { DEFAULT_PALETTE, normalizeColor } from './colors'

interface Swatch {
  name: string
  hex: string
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

/**
 * A colour picker: swatches from your saved palette, plus a button that opens the system colour
 * picker for any other colour. The value is stored as '#rrggbb'. With `allowNone` there is also
 * a "No background" swatch, stored as 'none'.
 */
export function colorField({
  label,
  description,
  defaultValue,
  allowNone = false,
  noneLabel = 'No background',
}: {
  label: string
  description?: string
  defaultValue: string
  allowNone?: boolean
  /** What the "none" swatch is called. */
  noneLabel?: string
}): BasicFormField<string> {
  const start = defaultValue === 'none' && allowNone ? 'none' : normalizeColor(defaultValue)
  const known = (v: unknown): string => (v === 'none' && allowNone ? 'none' : normalizeColor(v, start))

  return {
    kind: 'form',
    label,
    defaultValue: () => start,
    parse: (value) => known(value),
    serialize: (value) => ({ value }),
    validate: (value) => value,
    reader: { parse: (value) => known(value) },
    Input: ({ value, onChange }) => (
      <ColorInput label={label} description={description} allowNone={allowNone} noneLabel={noneLabel} value={value} onChange={onChange} />
    ),
  }
}

/** A single hex colour with the system picker; used to edit the saved palette. */
export function colorPickerField({ label, defaultValue = '#303445' }: { label: string; defaultValue?: string }): BasicFormField<string> {
  const known = (v: unknown) => normalizeColor(v, defaultValue)
  return {
    kind: 'form',
    label,
    defaultValue: () => defaultValue,
    parse: (value) => known(value),
    serialize: (value) => ({ value }),
    validate: (value) => value,
    reader: { parse: (value) => known(value) },
    Input: ({ value, onChange }) => (
      <label style={{ display: 'grid', gap: 8, fontFamily: FONT, fontSize: 14, fontWeight: 500 }}>
        {label}
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input
            type="color"
            value={normalizeColor(value, defaultValue)}
            onChange={(e) => onChange(e.target.value)}
            style={{ width: 56, height: 40, padding: 2, border: '1px solid rgba(128,128,128,.45)', borderRadius: 8, cursor: 'pointer', background: 'none' }}
          />
          <code style={{ fontWeight: 400, opacity: 0.7 }}>{normalizeColor(value, defaultValue)}</code>
        </span>
      </label>
    ),
  }
}

function ColorInput({
  label,
  description,
  allowNone,
  noneLabel,
  value,
  onChange,
}: {
  label: string
  description?: string
  allowNone: boolean
  noneLabel: string
  value: string
  onChange: (value: string) => void
}) {
  const [palette, setPalette] = useState<Swatch[]>(DEFAULT_PALETTE)
  useEffect(() => {
    fetch('/api/palette')
      .then((r) => (r.ok ? r.json() : null))
      .then((list: Swatch[] | null) => list?.length && setPalette(list))
      .catch(() => {})
  }, [])

  const hex = value === 'none' ? '' : normalizeColor(value)
  const inPalette = palette.some((s) => s.hex.toLowerCase() === hex)
  const nameOf = value === 'none' ? noneLabel : palette.find((s) => s.hex.toLowerCase() === hex)?.name ?? `Custom ${hex}`

  const ring = (selected: boolean) => ({
    outline: selected ? '3px solid #2f6bff' : 'none',
    outlineOffset: 2,
  })
  const circle = {
    width: 40,
    height: 40,
    borderRadius: 999,
    padding: 0,
    cursor: 'pointer',
    border: '1px solid rgba(128,128,128,.45)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 18,
    fontWeight: 700,
    textShadow: '0 0 3px rgba(0,0,0,.6)',
  } as const

  return (
    <div role="radiogroup" aria-label={label} style={{ display: 'grid', gap: 8, fontFamily: FONT, color: 'inherit' }}>
      <div style={{ fontWeight: 500, fontSize: 14 }}>
        {label}
        <span style={{ fontWeight: 400, opacity: 0.65 }}> — {nameOf}</span>
      </div>
      {description && <div style={{ fontSize: 13, opacity: 0.7 }}>{description}</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {allowNone && (
          <button
            type="button"
            role="radio"
            aria-checked={value === 'none'}
            aria-label={noneLabel}
            title={noneLabel}
            onClick={() => onChange('none')}
            style={{ ...circle, ...ring(value === 'none'), background: 'repeating-linear-gradient(45deg, #fff 0 6px, #e6e6e6 6px 8px)' }}
          />
        )}
        {palette.map((s) => {
          const selected = s.hex.toLowerCase() === hex
          return (
            <button
              key={s.hex + s.name}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={s.name}
              title={s.name}
              onClick={() => onChange(s.hex.toLowerCase())}
              style={{ ...circle, ...ring(selected), background: s.hex }}
            >
              {selected ? '✓' : ''}
            </button>
          )
        })}
        {hex && !inPalette && (
          <span title={`Custom ${hex}`} style={{ ...circle, ...ring(true), cursor: 'default', background: hex }}>
            ✓
          </span>
        )}
        <label
          title="Pick any colour"
          style={{
            ...circle,
            position: 'relative',
            overflow: 'hidden',
            background: 'conic-gradient(#f44, #fb4, #4d4, #4cf, #84f, #f4d, #f44)',
            color: '#fff',
          }}
        >
          +
          <input
            type="color"
            aria-label={`${label}: pick any colour`}
            value={hex || '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', border: 0, padding: 0 }}
          />
        </label>
      </div>
    </div>
  )
}
