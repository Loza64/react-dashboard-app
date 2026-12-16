import { useMemo } from 'react'
import { roles } from '@/enum/role'
import type Role from '@/models/entities/Role'
import type User from '@/models/entities/User'
import { useSession } from './useSession'

export const ROLE_LEVELS = {
  superAdmin: 100,
  min: 0,
  maxAssignable: 99,
} as const

export const BASE_ROLES: readonly string[] = [
  roles.super_admin,
  roles.admin,
  roles.user,
]

export const isBaseRole = (name?: string): boolean =>
  !!name && BASE_ROLES.includes(name)

export function useHierarchy() {
  const { profile } = useSession()

  return useMemo(() => {
    const role = profile?.role
    const level =
      role?.name === roles.super_admin
        ? ROLE_LEVELS.superAdmin
        : (role?.level ?? ROLE_LEVELS.min)
    const permissions = new Set(
      (role?.permissions ?? []).map((permission) => permission.name)
    )
    const maxAssignableLevel = Math.min(ROLE_LEVELS.maxAssignable, level - 1)

    const canManageLevel = (target?: number): boolean =>
      (target ?? ROLE_LEVELS.min) < level

    const roleLockReason = (target: Role): string | null => {
      if (target.name === roles.super_admin) {
        return 'El rol SUPER_ADMIN está protegido'
      }
      if (!canManageLevel(target.level)) {
        return 'Este rol tiene un nivel igual o superior al tuyo'
      }
      return null
    }

    const userLockReason = (target: User): string | null => {
      if (target.id === profile?.id) {
        return 'Tus datos se editan desde tu perfil'
      }
      if (target.role?.name === roles.super_admin) {
        return 'El super admin está protegido'
      }
      if (!canManageLevel(target.role?.level)) {
        return 'Su rol tiene un nivel igual o superior al tuyo'
      }
      return null
    }

    const missingPermissions = (target: Role): string[] =>
      (target.permissions ?? [])
        .map((permission) => permission.name)
        .filter((name) => !permissions.has(name))

    const canAssignRole = (target: Role): boolean =>
      canManageLevel(target.level) && missingPermissions(target).length === 0

    return {
      level,
      canAssignRole,
      missingPermissions,
      maxAssignableLevel,
      hasPermission: (name: string) => permissions.has(name),
      canManageLevel,
      roleLockReason,
      userLockReason,
    }
  }, [profile])
}
