import type { BasicFormField } from '@keystatic/core'

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

/** Pick exactly one option from a list of radio buttons (instead of a dropdown). Stored as the option's value. */
export function radioField({
  label,
  description,
  options,
}: {
  label: string
  description?: string
  options: { label: string; value: string }[]
}): BasicFormField<string> {
  const known = (v: unknown): string => (typeof v === 'string' ? v : '')
  return {
    kind: 'form',
    label,
    defaultValue: () => '',
    parse: (value) => known(value),
    serialize: (value) => ({ value }),
    validate: (value) => value,
    reader: { parse: (value) => known(value) },
    Input: ({ value, onChange }) => {
      const name = `radio-${label}`.replace(/\W+/g, '-')
      return (
        <fieldset style={{ border: 0, margin: 0, padding: 0, fontFamily: FONT }}>
          <legend style={{ fontSize: 14, fontWeight: 500, padding: 0, marginBottom: 2 }}>{label}</legend>
          {description && <p style={{ margin: '0 0 8px', fontSize: 13, opacity: 0.7 }}>{description}</p>}
          {options.map((o) => (
            <label key={o.value} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', fontSize: 15, cursor: 'pointer' }}>
              <input
                type="radio"
                name={name}
                checked={value === o.value}
                onChange={() => onChange(o.value)}
                style={{ width: 18, height: 18, margin: 0, accentColor: '#3b5bdb' }}
              />
              {o.label}
            </label>
          ))}
        </fieldset>
      )
    },
  }
}
