import { useEffect, useMemo, useRef, useState } from 'react'
import { button, FONT, mimeFor, prepareFile, type ImageValue } from './cropImageField'
import { panelBg } from './colors'

/* eslint-disable @typescript-eslint/no-explicit-any */

const imageOf = (slot: any): ImageValue => slot?.fields?.image?.value ?? null

function Pic({ value, bg }: { value: ImageValue; bg?: string }) {
  const url = useMemo(
    () => (value ? URL.createObjectURL(new Blob([value.data as BlobPart], { type: mimeFor(value.extension) })) : null),
    [value],
  )
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  const box: React.CSSProperties = { flex: 1, minWidth: 0, borderRadius: 6, overflow: 'hidden', background: bg && bg !== 'transparent' ? bg : 'rgba(128,128,128,.12)', display: 'grid', placeItems: 'center' }
  return (
    <div style={box}>
      {url ? (
        <img src={url} alt="" style={{ display: 'block', width: '100%', maxHeight: 150, objectFit: 'contain' }} />
      ) : (
        <div style={{ padding: 28, font: `13px ${FONT}`, opacity: 0.6 }}>No image yet</div>
      )}
    </div>
  )
}

/** Renders a plain form field (colour, tick box…) using its own editor. */
function FieldInput({ field }: { field: any }) {
  const Input = field.schema.Input
  return <Input value={field.value} onChange={field.onChange} autoFocus={false} forceValidation={false} />
}

function SlotEditor({ title, slot }: { title: string; slot: any }) {
  return (
    <div style={{ display: 'grid', gap: 12, padding: 12, border: '1px solid rgba(128,128,128,.3)', borderRadius: 8 }}>
      <div style={{ font: `600 13px ${FONT}`, textTransform: 'uppercase', letterSpacing: '.06em', opacity: 0.7 }}>{title}</div>
      <FieldInput field={slot.fields.image} />
      <FieldInput field={slot.fields.background} />
      <FieldInput field={slot.fields.fill} />
    </div>
  )
}

function LayoutRows({ label, description, elements, onChange }: { label: string; description?: string; elements: readonly any[]; onChange: (v: any) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState<string | null>(null)

  const keep = () => elements.map((e) => ({ key: e.key as string | undefined }))
  const emptySlot = { image: null, background: 'none', fill: true }
  const move = (i: number, by: number) => {
    const j = i + by
    if (j < 0 || j >= elements.length) return
    const next = keep()
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  const addRows = (rows: { discriminant: 'single' | 'double'; value: any }[]) =>
    onChange([...keep(), ...rows.map((r) => ({ key: undefined, value: r }))])
  const addFiles = async (files: File[]) => {
    setBusy(true)
    try {
      const rows: { discriminant: 'single'; value: any }[] = []
      for (const f of files) rows.push({ discriminant: 'single', value: { ...emptySlot, image: await prepareFile(f) } })
      addRows(rows)
    } catch {
      window.alert('One of those images could not be opened.')
    } finally {
      setBusy(false)
    }
  }

  const small: React.CSSProperties = { ...button(), padding: '6px 12px', fontSize: 13, lineHeight: 1.2 }

  return (
    <div style={{ display: 'grid', gap: 12, fontFamily: FONT, color: 'inherit' }}>
      <div>
        <div style={{ fontWeight: 500, fontSize: 14 }}>{label}</div>
        {description && <div style={{ fontSize: 13, opacity: 0.7, marginTop: 2 }}>{description}</div>}
      </div>

      {elements.map((e, i) => {
        const isOpen = open === e.key
        const double = e.discriminant === 'double'
        const left = double ? e.value.fields.left : e.value
        const right = double ? e.value.fields.right : null
        return (
          <div key={e.key} style={{ border: '1px solid rgba(128,128,128,.4)', borderRadius: 10, padding: 10, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ font: `600 13px ${FONT}`, opacity: 0.7 }}>
                {i + 1}. {double ? 'Two images' : 'One image'}
              </span>
              <span style={{ flex: 1 }} />
              <button type="button" style={small} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑ Up</button>
              <button type="button" style={small} onClick={() => move(i, 1)} disabled={i === elements.length - 1} aria-label="Move down">↓ Down</button>
              <button type="button" style={small} onClick={() => setOpen(isOpen ? null : e.key)}>{isOpen ? 'Done' : 'Edit'}</button>
              <button
                type="button"
                style={{ ...small, color: '#b3261e' }}
                onClick={() => window.confirm('Remove this row?') && onChange(keep().filter((_, n) => n !== i))}
                aria-label="Remove row"
              >
                ✕
              </button>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Pic value={imageOf(left)} bg={panelBg(left.fields.background.value)} />
              {right && <Pic value={imageOf(right)} bg={panelBg(right.fields.background.value)} />}
            </div>
            {isOpen && (
              <div style={{ display: 'grid', gap: 12 }}>
                {double ? (
                  <>
                    <SlotEditor title="Left image" slot={left} />
                    <SlotEditor title="Right image" slot={right} />
                  </>
                ) : (
                  <SlotEditor title="Image" slot={left} />
                )}
              </div>
            )}
          </div>
        )
      })}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button type="button" style={button(true)} disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? 'Adding…' : 'Add images'}
        </button>
        <button type="button" style={button()} onClick={() => { addRows([{ discriminant: 'double', value: { left: { ...emptySlot }, right: { ...emptySlot } } }]) }}>
          Add a two-image row
        </button>
        <span style={{ fontSize: 13, opacity: 0.65 }}>“Add images” makes one full-width row per picture; pick as many as you like.</span>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(ev) => {
          const files = Array.from(ev.target.files ?? [])
          ev.target.value = ''
          if (files.length) void addFiles(files)
        }}
      />
    </div>
  )
}

/** Gives the project image-layout field thumbnail previews, up/down buttons and bulk add. Saved data is unchanged. */
export function layoutRows<T extends { label: string; description?: string }>(blocksField: T, opts: { label: string; description?: string }): T {
  return {
    ...blocksField,
    Input: (props: any) => <LayoutRows label={opts.label} description={opts.description} elements={props.elements} onChange={props.onChange} />,
  } as T
}
