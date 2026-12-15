import { Navigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import {
  DASHBOARD_MENU,
  filterMenu,
  firstMenuRoute,
} from '@/config/dashboardMenu'
import { usePermissions } from '@/hooks/usePermissions'

export default function DashboardIndex() {
  const { can } = usePermissions()
  const route = firstMenuRoute(filterMenu(DASHBOARD_MENU, can))

  if (route) {
    return <Navigate to={route} replace />
  }

  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
        <ShieldAlert size={26} />
      </span>
      <h2 className="m-0 text-lg font-bold text-[var(--text)]">
        Tu rol no tiene secciones asignadas
      </h2>
      <p className="m-0 max-w-[46ch] text-[13px] text-[var(--text-muted)]">
        Pide a un administrador que le asigne permisos a tu rol.
      </p>
    </div>
  )
}
