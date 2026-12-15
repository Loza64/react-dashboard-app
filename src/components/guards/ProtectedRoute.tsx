import type { ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import type { PermissionName } from '@/enum/permission'
import { usePermissions } from '@/hooks/usePermissions'

interface ProtectedRouteProps {
  permission: PermissionName
  children?: ReactNode
}

export function ProtectedRoute({ permission, children }: ProtectedRouteProps) {
  const { can } = usePermissions()

  if (!can(permission)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children ? <>{children}</> : <Outlet />
}
