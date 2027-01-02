import { requestApi } from '@/api/client'

export function fetchState() {
  return requestApi('/api/state', 'GET')
}

export function saveState(payload: Record<string, unknown>, expectedUpdatedAt: string | null) {
  return requestApi('/api/state', 'POST', { payload, expectedUpdatedAt })
}
