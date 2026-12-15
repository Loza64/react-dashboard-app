import {
  Image,
  Lock,
  Palette,
  Shield,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { RoutesEnum } from '@/enum/routes..app'
import { permissions, type PermissionName } from '@/enum/permission'

export interface MenuItem {
  label: string
  route?: RoutesEnum
  icon: LucideIcon
  permission?: PermissionName
  children?: MenuItem[]
}

export const DASHBOARD_MENU: MenuItem[] = [
  {
    label: 'Usuarios',
    route: RoutesEnum.USERS,
    icon: Users,
    permission: permissions.users_read,
  },
  {
    label: 'Control de acceso',
    icon: Shield,
    children: [
      {
        label: 'Roles',
        route: RoutesEnum.ROLES,
        icon: Shield,
        permission: permissions.roles_read,
      },
      {
        label: 'Permisos',
        route: RoutesEnum.PERMISSIONS,
        icon: Lock,
        permission: permissions.permissions_read,
      },
    ],
  },
  { label: 'Apariencia', route: RoutesEnum.SETTINGS, icon: Palette },
  {
    label: 'Imágenes',
    route: RoutesEnum.IMAGES,
    icon: Image,
    permission: permissions.uploads_create,
  },
]

export function filterMenu(
  items: MenuItem[],
  can: (permission?: PermissionName) => boolean
): MenuItem[] {
  return items.flatMap((item) => {
    if (item.children) {
      const children = filterMenu(item.children, can)
      return children.length > 0 ? [{ ...item, children }] : []
    }
    return can(item.permission) ? [item] : []
  })
}

export function firstMenuRoute(items: MenuItem[]): RoutesEnum | undefined {
  for (const item of items) {
    const route = item.children ? firstMenuRoute(item.children) : item.route
    if (route) {
      return route
    }
  }
  return undefined
}
