import type Permissions from '@/models/entities/Permissions'
import type Role from '@/models/entities/Role'
import type User from '@/models/entities/User'
import type { PermissionName } from '@/enum/permission'
import type PaginationResponse from '@/sdk/model/response/PaginationResponse'

let nextId = 100

export const permission = (name: string, id = nextId++): Permissions => ({
  id,
  name,
  title: name,
})

export const role = (overrides: Partial<Role> = {}): Role => ({
  id: nextId++,
  name: 'CUSTOM',
  level: 10,
  active: true,
  permissions: [],
  ...overrides,
})

export const user = (overrides: Partial<User> = {}): User => ({
  id: nextId++,
  username: 'user',
  name: 'Test',
  surname: 'User',
  email: 'user@example.com',
  blocked: false,
  role: role(),
  ...overrides,
})

export const profileWith = (
  granted: PermissionName[],
  overrides: Partial<Role> = {},
  userOverrides: Partial<User> = {}
): User =>
  user({
    id: 1,
    username: 'me',
    role: role({
      name: 'ADMIN',
      level: 50,
      permissions: granted.map((name) => permission(name)),
      ...overrides,
    }),
    ...userOverrides,
  })

export const page = <T>(data: T[]): PaginationResponse<T> => ({
  data,
  pagination: {
    total: data.length,
    page: 1,
    pageSize: 10,
    nextCursor: '',
    pageCount: 1,
  },
})
