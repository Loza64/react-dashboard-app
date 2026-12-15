import { useMemo } from 'react'
import type { PermissionName } from '@/enum/permission'
import { useSession } from './useSession'

export function usePermissions() {
  const { profile } = useSession()

  return useMemo(() => {
    const granted = new Set(
      (profile?.role?.permissions ?? []).map((permission) => permission.name)
    )

    const can = (permission?: PermissionName): boolean =>
      !permission || granted.has(permission)

    return { can }
  }, [profile])
}
