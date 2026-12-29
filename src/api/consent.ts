import { requestApi } from '@/api/client'

export function submitStatsConsent() {
  return requestApi('/api/consent', 'POST', { accepted: true })
}
