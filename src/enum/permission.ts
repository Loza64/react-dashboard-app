export const permissions = {
  users_read: 'users.read',
  users_manage: 'users.manage',
  roles_read: 'roles.read',
  roles_manage: 'roles.manage',
  permissions_read: 'permissions.read',
  uploads_read: 'uploads.read',
  uploads_create: 'uploads.create',
  uploads_delete: 'uploads.delete',
  system_read: 'system.read',
} as const

export type PermissionName = (typeof permissions)[keyof typeof permissions]
