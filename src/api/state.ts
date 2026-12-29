import { requestApi } from '@/api/client'

export function fetchState() {
  return requestApi('/api/state', 'GET')
}

export function saveState(payload: Record<string, unknown>) {
  return requestApi('/api/state', 'POST', { payload })
}
