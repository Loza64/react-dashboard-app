import { describe, expect, it } from 'vitest'
import { roles } from '@/enum/role'
import { permissions } from '@/enum/permission'
import { permission, profileWith, role, user } from '@/test/factories'
import { renderHookWithSession } from '@/test/render'
import { isBaseRole, ROLE_LEVELS, useHierarchy } from './useHierarchy'

const admin = profileWith([permissions.users_read, permissions.users_manage])

const hierarchyOf = (profile = admin) =>
  renderHookWithSession(() => useHierarchy(), profile).result.current

describe('useHierarchy', () => {
  it('usa el nivel del rol y limita el nivel asignable', () => {
    const hierarchy = hierarchyOf()

    expect(hierarchy.level).toBe(50)
    expect(hierarchy.maxAssignableLevel).toBe(49)
  })

  it('trata al super admin como nivel 100 aunque el perfil no traiga nivel', () => {
    const superAdmin = profileWith([], { name: roles.super_admin, level: 0 })
    const hierarchy = hierarchyOf(superAdmin)

    expect(hierarchy.level).toBe(ROLE_LEVELS.superAdmin)
    expect(hierarchy.maxAssignableLevel).toBe(ROLE_LEVELS.maxAssignable)
  })

  it('solo gestiona niveles inferiores al propio', () => {
    const hierarchy = hierarchyOf()

    expect(hierarchy.canManageLevel(49)).toBe(true)
    expect(hierarchy.canManageLevel(50)).toBe(false)
    expect(hierarchy.canManageLevel(80)).toBe(false)
  })

  it('bloquea roles protegidos o de nivel igual o superior', () => {
    const hierarchy = hierarchyOf()

    expect(
      hierarchy.roleLockReason(role({ name: roles.super_admin, level: 100 }))
    ).toMatch(/protegido/)
    expect(
      hierarchy.roleLockReason(role({ name: roles.admin, level: 50 }))
    ).toMatch(/igual o superior/)
    expect(hierarchy.roleLockReason(role({ level: 30 }))).toBeNull()
  })

  it('bloquea al propio usuario, al super admin y a usuarios de nivel igual o superior', () => {
    const hierarchy = hierarchyOf()

    expect(hierarchy.userLockReason(user({ id: admin.id }))).toMatch(/perfil/)
    expect(
      hierarchy.userLockReason(
        user({ role: role({ name: roles.super_admin, level: 100 }) })
      )
    ).toMatch(/protegido/)
    expect(
      hierarchy.userLockReason(user({ role: role({ level: 50 }) }))
    ).toMatch(/igual o superior/)
    expect(
      hierarchy.userLockReason(user({ role: role({ level: 10 }) }))
    ).toBeNull()
  })

  it('no asigna roles con permisos que el usuario no tiene', () => {
    const hierarchy = hierarchyOf()
    const withUsersRead = role({
      level: 10,
      permissions: [permission(permissions.users_read)],
    })
    const withUploadsDelete = role({
      level: 10,
      permissions: [permission(permissions.uploads_delete)],
    })

    expect(hierarchy.canAssignRole(withUsersRead)).toBe(true)
    expect(hierarchy.canAssignRole(withUploadsDelete)).toBe(false)
    expect(hierarchy.missingPermissions(withUploadsDelete)).toEqual([
      permissions.uploads_delete,
    ])
  })

  it('no asigna roles de su mismo nivel aunque tenga sus permisos', () => {
    expect(hierarchyOf().canAssignRole(role({ level: 50 }))).toBe(false)
  })

  it('reconoce los roles base', () => {
    expect(isBaseRole(roles.admin)).toBe(true)
    expect(isBaseRole(roles.user)).toBe(true)
    expect(isBaseRole('SUPERVISOR')).toBe(false)
    expect(isBaseRole(undefined)).toBe(false)
  })
})
