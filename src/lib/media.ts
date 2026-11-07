import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** If an image is an animated GIF with a converted video next to it, the video's path; else null. */
export function videoFor(path: string | null | undefined): string | null {
  if (!path || !/\.gif$/i.test(path)) return null
  const mp4 = path.replace(/\.gif$/i, '.mp4')
  return existsSync(join(process.cwd(), 'public', mp4)) ? mp4 : null
}
