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
  chemistry: 'LPD' | 'AMC'
  coilType: '100' | '150' | '230' | '314'
  make: 'EVE' | 'GP'
  testingPersonEmployeeCode: string
  helper: string
  dateTime: string
  createdAt: string
}

// dateTime is stamped automatically when the entry is saved.
export type ProductionEntryDraft = Omit<ProductionEntry, 'id' | 'createdAt' | 'dateTime'>
