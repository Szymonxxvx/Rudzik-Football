import type { FormationSlot } from '@/types/match'

// Szeroko rozstawione współrzędne Y (z zapasem wolnej murawy, zero nachodzenia etykiet)
export const FORMATIONS: Record<string, FormationSlot[]> = {
  '1-4-3-3': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lb', label: 'LO', x: 14, y: 74 },
    { id: 'lcb', label: 'ŚO', x: 37, y: 76 },
    { id: 'rcb', label: 'ŚO', x: 63, y: 76 },
    { id: 'rb', label: 'PO', x: 86, y: 74 },
    { id: 'cdm', label: 'ŚPD', x: 50, y: 54 },
    { id: 'lcm', label: 'ŚP', x: 25, y: 37 },
    { id: 'rcm', label: 'ŚP', x: 75, y: 37 },
    { id: 'lw', label: 'LS', x: 16, y: 15 },
    { id: 'st', label: 'N', x: 50, y: 10 },
    { id: 'rw', label: 'PS', x: 84, y: 15 }
  ],
  '1-4-2-3-1': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lb', label: 'LO', x: 14, y: 75 },
    { id: 'lcb', label: 'ŚO', x: 37, y: 77 },
    { id: 'rcb', label: 'ŚO', x: 63, y: 77 },
    { id: 'rb', label: 'PO', x: 86, y: 75 },
    { id: 'ldm', label: 'ŚPD', x: 34, y: 55 },
    { id: 'rdm', label: 'ŚPD', x: 66, y: 55 },
    { id: 'lam', label: 'LP', x: 16, y: 33 },
    { id: 'cam', label: 'ŚPO', x: 50, y: 31 },
    { id: 'ram', label: 'PP', x: 84, y: 33 },
    { id: 'st', label: 'N', x: 50, y: 10 }
  ],
  '1-4-4-2': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lb', label: 'LO', x: 14, y: 74 },
    { id: 'lcb', label: 'ŚO', x: 37, y: 76 },
    { id: 'rcb', label: 'ŚO', x: 63, y: 76 },
    { id: 'rb', label: 'PO', x: 86, y: 74 },
    { id: 'lm', label: 'LP', x: 14, y: 45 },
    { id: 'lcm', label: 'ŚP', x: 38, y: 47 },
    { id: 'rcm', label: 'ŚP', x: 62, y: 47 },
    { id: 'rm', label: 'PP', x: 86, y: 45 },
    { id: 'lst', label: 'N', x: 35, y: 13 },
    { id: 'rst', label: 'N', x: 65, y: 13 }
  ],
  '1-3-5-2': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lcb', label: 'ŚO', x: 24, y: 75 },
    { id: 'ccb', label: 'ŚO', x: 50, y: 77 },
    { id: 'rcb', label: 'ŚO', x: 76, y: 75 },
    { id: 'lwb', label: 'LW', x: 12, y: 47 },
    { id: 'cdm', label: 'ŚPD', x: 50, y: 55 },
    { id: 'lcm', label: 'ŚP', x: 31, y: 36 },
    { id: 'rcm', label: 'ŚP', x: 69, y: 36 },
    { id: 'rwb', label: 'PW', x: 88, y: 47 },
    { id: 'lst', label: 'N', x: 35, y: 13 },
    { id: 'rst', label: 'N', x: 65, y: 13 }
  ]
}
