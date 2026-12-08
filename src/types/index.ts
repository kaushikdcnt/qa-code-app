export interface LocalUser {
  id: string
  name: string
  empcode: string
  passwordHash: string
  createdAt: string
}

export type LocalUserDraft = Pick<LocalUser, 'name' | 'empcode' | 'passwordHash'>

export interface ProductionEntry {
  id: string
  cell: string
  chemistry: 'LFP' | 'NMC'
  cellType: '100' | '150' | '230' | '314'
  make: 'EVE' | 'GP'
  testingPersonEmployeeCode: string
  helper: string
  // Grading readings, recorded from the Start grading screen.
  voltage?: number
  ir?: number
  gradedAt?: string
  dateTime: string
  createdAt: string
}

// dateTime is stamped automatically when the entry is saved.
export type ProductionEntryDraft = Omit<ProductionEntry, 'id' | 'createdAt' | 'dateTime'>
