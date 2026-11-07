import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Cropper from 'react-easy-crop'
import type { Area } from 'react-easy-crop'
import { fields } from '@keystatic/core'

type ImageValue = { data: Uint8Array; extension: string; filename: string } | null

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export const SHAPES = [
  { id: 'orig', label: 'Original shape', ratio: null as number | null },
  { id: 'tile', label: 'Tile 7:5', ratio: 7 / 5 },
  { id: '16-9', label: '16:9', ratio: 16 / 9 },
  { id: '3-2', label: '3:2', ratio: 3 / 2 },
  { id: '4-3', label: '4:3', ratio: 4 / 3 },
  { id: '1-1', label: 'Square', ratio: 1 },
  { id: '4-5', label: 'Portrait 4:5', ratio: 4 / 5 },
] as const

const WIDTHS = [
  { value: 1200, label: '1200 px wide' },
  { value: 1600, label: '1600 px wide' },
  { value: 2000, label: '2000 px wide' },
  { value: 0, label: 'Keep full size' },
]

const mimeFor = (ext: string) => (ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : 'image/jpeg')
const extOf = (name: string) => (name.match(/\.([^.]+$)/)?.[1] ?? '').toLowerCase()
const baseOf = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'image'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

async function renderCrop(src: string, area: Area, maxWidth: number, ext: string): Promise<Uint8Array> {
  const img = await loadImage(src)
  const scale = maxWidth && area.width > maxWidth ? maxWidth / area.width : 1
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(area.width * scale)
  canvas.height = Math.round(area.height * scale)
  canvas.getContext('2d')!.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height)
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not export the image'))), mimeFor(ext), 0.88),
  )
  return new Uint8Array(await blob.arrayBuffer())
}

/** A copy of the picture turned by 0, 90, 180 or 270 degrees, as a temporary URL. */
async function turnedUrl(src: string, rotation: number): Promise<string> {
  const img = await loadImage(src)
  const quarter = rotation % 180 !== 0
  const canvas = document.createElement('canvas')
  canvas.width = quarter ? img.naturalHeight : img.naturalWidth
  canvas.height = quarter ? img.naturalWidth : img.naturalHeight
  const ctx = canvas.getContext('2d')!
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not turn the image'))), 'image/jpeg', 0.95),
  )
  return URL.createObjectURL(blob)
}

const button = (primary = false): React.CSSProperties => ({
  font: `500 14px ${FONT}`,
  padding: '9px 16px',
  borderRadius: 8,
  cursor: 'pointer',
  border: primary ? '1px solid #2f6bff' : '1px solid rgba(128,128,128,.5)',
  background: primary ? '#2f6bff' : 'transparent',
  color: primary ? '#fff' : 'inherit',
})

function CropDialog({
  src: originalSrc,
  filename,
  defaultShape,
  onCancel,
  onDone,
}: {
  src: string
  filename: string
  defaultShape: string
  onCancel: () => void
  onDone: (value: { data: Uint8Array; extension: string; filename: string }) => void
}) {
  const [src, setSrc] = useState(originalSrc)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [shape, setShape] = useState(defaultShape)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [rotation, setRotation] = useState(0)
  const [maxWidth, setMaxWidth] = useState(2000)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let made: string | null = null
    let cancelled = false
    const make = rotation === 0 ? Promise.resolve(originalSrc) : turnedUrl(originalSrc, rotation)
    make.then(
      (url) => {
        if (cancelled) return url !== originalSrc && URL.revokeObjectURL(url)
        if (url !== originalSrc) made = url
        setNatural(null)
        setSrc(url)
      },
      () => setError('Could not turn that image.'),
    )
    return () => {
      cancelled = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [originalSrc, rotation])

  useEffect(() => {
    loadImage(src).then((img) => setNatural({ w: img.naturalWidth, h: img.naturalHeight }), () => setError('Could not open that image.'))
  }, [src])

  const ratio = SHAPES.find((s) => s.id === shape)?.ratio ?? (natural ? natural.w / natural.h : 1)
  const ext = extOf(filename) === 'png' ? 'png' : 'jpg'
  const outW = area ? (maxWidth && area.width > maxWidth ? maxWidth : Math.round(area.width)) : 0
  const outH = area ? Math.round(outW * (area.height / area.width)) : 0

  const apply = async () => {
    if (!area) return
    setBusy(true)
    try {
      const data = await renderCrop(src, area, maxWidth, ext)
      onDone({ data, extension: ext, filename: `${baseOf(filename)}.${ext}` })
    } catch {
      setError('Something went wrong while cropping. Try again.')
      setBusy(false)
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop image"
      style={{ position: 'fixed', inset: 0, zIndex: 100000, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, fontFamily: FONT }}
    >
      <div style={{ background: '#fff', color: '#1c1c1c', borderRadius: 14, width: 'min(760px, 100%)', maxHeight: '100%', overflow: 'auto', padding: 18, display: 'grid', gap: 14 }}>
        <div style={{ font: `600 17px ${FONT}` }}>Crop and resize</div>

        <div style={{ position: 'relative', height: 'min(52vh, 420px)', background: '#222', borderRadius: 10, overflow: 'hidden' }}>
          {natural && (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              aspect={ratio}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              restrictPosition
            />
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="radiogroup" aria-label="Shape">
          {SHAPES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={s.id === shape}
              onClick={() => {
                setShape(s.id)
                setCrop({ x: 0, y: 0 })
                setZoom(1)
              }}
              style={{
                ...button(s.id === shape),
                padding: '7px 13px',
                borderRadius: 999,
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            aria-label="Rotate 90 degrees clockwise"
            onClick={() => {
              setRotation((r) => (r + 90) % 360)
              setCrop({ x: 0, y: 0 })
              setZoom(1)
            }}
            style={button()}
          >
            ↻ Rotate
          </button>
          {rotation !== 0 && <span style={{ font: `13px ${FONT}`, opacity: 0.65 }}>Turned {rotation}°</span>}
        </div>

        <label style={{ display: 'grid', gap: 6, font: `500 13px ${FONT}` }}>
          Zoom
          <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: '100%' }} />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, font: `500 13px ${FONT}` }}>
          Save at
          <select
            value={maxWidth}
            onChange={(e) => setMaxWidth(Number(e.target.value))}
            style={{ font: `14px ${FONT}`, padding: '7px 10px', borderRadius: 8, border: '1px solid rgba(128,128,128,.5)', background: '#fff', color: '#1c1c1c' }}
          >
            {WIDTHS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>
          {area && (
            <span style={{ fontWeight: 400, opacity: 0.65 }}>
              Result: {outW} × {outH} px
            </span>
          )}
        </label>

        {error && <div style={{ color: '#b3261e', font: `14px ${FONT}` }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" onClick={onCancel} style={button()}>
            Cancel
          </button>
          <button type="button" onClick={apply} disabled={!area || busy} style={{ ...button(true), opacity: !area || busy ? 0.6 : 1 }}>
            {busy ? 'Working…' : 'Use this crop'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function CropImageInput({
  label,
  description,
  defaultShape,
  value,
  onChange,
}: {
  label: string
  description?: string
  defaultShape: string
  value: ImageValue
  onChange: (value: ImageValue) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ src: string; filename: string } | null>(null)

  const previewUrl = useMemo(() => {
    if (!value) return null
    return URL.createObjectURL(new Blob([value.data as BlobPart], { type: mimeFor(value.extension) }))
  }, [value])
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl])
  useEffect(() => () => void (pending && URL.revokeObjectURL(pending.src)), [pending])

  const chooseFile = async (file: File) => {
    const ext = extOf(file.name)
    // Animated GIFs and SVGs would be flattened by a crop, so they are used as they are.
    if (ext === 'gif' || ext === 'svg') {
      onChange({ data: new Uint8Array(await file.arrayBuffer()), extension: ext, filename: file.name })
      return
    }
    setPending({ src: URL.createObjectURL(file), filename: file.name })
  }

  const canRecrop = value && value.extension !== 'gif' && value.extension !== 'svg'

  return (
    <div style={{ display: 'grid', gap: 8, fontFamily: FONT, color: 'inherit' }}>
      <div style={{ fontWeight: 500, fontSize: 14 }}>{label}</div>
      {description && <div style={{ fontSize: 13, opacity: 0.7 }}>{description}</div>}

      {previewUrl && (
        <div style={{ border: '1px solid rgba(128,128,128,.4)', borderRadius: 8, padding: 6, background: 'rgba(128,128,128,.08)', width: 'fit-content', maxWidth: '100%' }}>
          <img src={previewUrl} alt="" style={{ display: 'block', maxHeight: 180, maxWidth: '100%', borderRadius: 4 }} />
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={() => fileRef.current?.click()} style={button()}>
          {value ? 'Choose a different image' : 'Choose image'}
        </button>
        {canRecrop && previewUrl && (
          <button
            type="button"
            onClick={() => setPending({ src: previewUrl, filename: value!.filename })}
            style={button()}
          >
            Crop again
          </button>
        )}
        {value && (
          <button type="button" onClick={() => onChange(null)} style={{ ...button(), color: '#b3261e' }}>
            Remove
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void chooseFile(file)
        }}
      />

      {pending && (
        <CropDialog
          src={pending.src}
          filename={pending.filename}
          defaultShape={defaultShape}
          onCancel={() => setPending(null)}
          onDone={(v) => {
            onChange(v)
            setPending(null)
          }}
        />
      )}
    </div>
  )
}

/** Keystatic's image field with a crop-and-resize window in front of it. Saving works as before. */
export function cropImage({
  label,
  description,
  directory,
  publicPath,
  defaultShape = 'orig',
}: {
  label: string
  description?: string
  directory: string
  publicPath: string
  defaultShape?: (typeof SHAPES)[number]['id']
}): ReturnType<typeof fields.image> {
  const base = fields.image({ label, description, directory, publicPath })
  return {
    ...base,
    Input: (props) => (
      <CropImageInput
        label={label}
        description={description}
        defaultShape={defaultShape}
        value={props.value as ImageValue}
        onChange={(v) => props.onChange(v as never)}
      />
    ),
  }
}
