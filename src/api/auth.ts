import { requestApi } from '@/api/client'

export function loginPlayer(athleteId: number, pin: string) {
  return requestApi('/api/auth', 'POST', {
    action: 'login',
    role: 'player',
    athleteId,
    pin
  })
}

export function loginCoach(pin: string) {
  return requestApi('/api/auth', 'POST', {
    action: 'login',
    role: 'coach',
    pin
  })
}

export function logout() {
  return requestApi('/api/auth', 'POST', { action: 'logout' })
}
