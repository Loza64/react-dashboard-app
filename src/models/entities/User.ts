import BaseEntity from '../../sdk/model/entities/BaseEntity'
import type Role from './Role'
import type Upload from './Upload'

export default interface User extends BaseEntity {
  username: string
  name?: string
  surname: string
  email: string
  password?: string
  blocked: boolean
  role?: Role
  photo?: Upload | null
}
