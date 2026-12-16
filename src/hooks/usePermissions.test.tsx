import { describe, expect, it } from 'vitest'
import { permissions } from '@/enum/permission'
import { profileWith } from '@/test/factories'
import { renderHookWithSession } from '@/test/render'
import { usePermissions } from './usePermissions'

describe('usePermissions', () => {
  it('concede los permisos del rol del perfil', () => {
    const { result } = renderHookWithSession(
      () => usePermissions(),
      profileWith([permissions.users_read])
    )

    expect(result.current.can(permissions.users_read)).toBe(true)
    expect(result.current.can(permissions.users_manage)).toBe(false)
  })

  it('permite lo que no exige permiso', () => {
    const { result } = renderHookWithSession(() => usePermissions(), null)

    expect(result.current.can(undefined)).toBe(true)
  })

  it('niega todo sin sesión', () => {
    const { result } = renderHookWithSession(() => usePermissions(), null)

    expect(result.current.can(permissions.users_read)).toBe(false)
  })
})
