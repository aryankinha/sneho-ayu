export interface User {
  id: string
  name: string
  phone: string
  role: 'parent' | 'nurse' | 'admin'
  createdAt: string
}

export interface Baby {
  id: string
  name: string
  dateOfBirth: string
  gestationalAgeAtBirth: number
  parentId: string
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}