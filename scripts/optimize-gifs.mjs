// Makes a small looping video next to every animated GIF in public/images (photo.gif -> photo.mp4).
// The site plays the video instead of the GIF; the GIF stays as the file you upload and edit.
// Runs automatically before every build and skips GIFs that already have an up-to-date video.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import ffmpeg from 'ffmpeg-static'

const root = 'public/images'

function* gifs(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* gifs(path)
    else if (/\.gif$/i.test(entry.name)) yield path
  }
}

let made = 0
for (const gif of gifs(root)) {
  const mp4 = gif.replace(/\.gif$/i, '.mp4')
  if (existsSync(mp4) && statSync(mp4).mtimeMs >= statSync(gif).mtimeMs) continue
  const run = spawnSync(
    ffmpeg,
    ['-y', '-loglevel', 'error', '-i', gif, '-movflags', '+faststart', '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-an', mp4],
    { encoding: 'utf8' },
  )
  if (run.status !== 0) {
    console.warn(`Could not convert ${gif}: ${run.stderr}`)
    continue
  }
  const before = (statSync(gif).size / 1048576).toFixed(2)
  const after = (statSync(mp4).size / 1048576).toFixed(2)
  console.log(`${gif}: ${before} MB -> ${after} MB`)
  made++
}
console.log(made ? `Converted ${made} GIF(s).` : 'All GIFs already have videos.')
