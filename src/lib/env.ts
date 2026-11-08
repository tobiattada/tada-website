import { env as cloudflareEnv } from 'cloudflare:workers'

/** A server-side setting (secret keys and so on). Read at request time so it works on Cloudflare and locally. */
export function env(name: string): string | undefined {
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined
  const fromCloudflare = (cloudflareEnv as Record<string, unknown>)[name]
  return (
    fromProcess ||
    (typeof fromCloudflare === 'string' ? fromCloudflare : undefined) ||
    (import.meta.env as Record<string, string | undefined>)[name] ||
    undefined
  )
}
