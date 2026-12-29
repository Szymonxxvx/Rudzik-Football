import { isRecord } from '@/utils/typeGuards'

export async function requestApi(
  path: string,
  method: 'GET' | 'POST',
  body?: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined
  })

  let result: unknown
  try {
    result = await response.json()
  } catch {
    result = undefined
  }
  if (!response.ok) {
    const message = isRecord(result) && typeof result.error === 'string'
      ? result.error
      : `Żądanie nie powiodło się (${response.status}).`
    throw new Error(message)
  }
  if (!isRecord(result)) throw new Error('Nieprawidłowa odpowiedź serwera.')
  return result
}
