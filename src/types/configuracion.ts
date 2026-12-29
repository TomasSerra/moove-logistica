export interface Configuration {
  warningDays: number
  criticalDays: number
  companyName: string
}

export interface User {
  uid: string
  email: string
  name: string
  role: 'admin' | 'superadmin'
  active: boolean
}
