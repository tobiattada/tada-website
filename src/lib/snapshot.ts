import { env } from 'cloudflare:workers'
import type { Snapshot } from './snapshot-build'

export type { Snapshot }

/**
 * Content for the server-side routes (checkout, admin colour swatches).
 * Locally it is read straight from the content files. On Cloudflare there are no files to read, so the
 * site is built with a copy of the content (/snapshot.json) and the routes read that instead.
 */
export async function loadSnapshot(): Promise<Snapshot> {
  if (import.meta.env.DEV) {
    const { buildSnapshot } = await import('./snapshot-build')
    return buildSnapshot()
  }
  const assets = (env as { ASSETS?: { fetch: (url: string) => Promise<Response> } }).ASSETS
  if (!assets) throw new Error('The site content snapshot is not available.')
  const res = await assets.fetch('https://assets.local/snapshot.json')
  if (!res.ok) throw new Error('The site content snapshot could not be read.')
  return (await res.json()) as Snapshot
}
