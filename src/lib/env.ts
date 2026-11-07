/** A server-side setting (secret keys and so on). Read at request time so it works on Netlify and locally. */
export function env(name: string): string | undefined {
  const fromProcess = typeof process !== 'undefined' ? process.env[name] : undefined
  return fromProcess || (import.meta.env as Record<string, string | undefined>)[name] || undefined
}
