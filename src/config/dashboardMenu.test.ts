import { describe, expect, it } from 'vitest'
import { permissions, type PermissionName } from '@/enum/permission'
import { RoutesEnum } from '@/enum/routes..app'
import { DASHBOARD_MENU, filterMenu, firstMenuRoute } from './dashboardMenu'

const canOnly =
  (...granted: PermissionName[]) =>
  (permission?: PermissionName) =>
    !permission || granted.includes(permission)

const labels = (items: ReturnType<typeof filterMenu>): string[] =>
  items.flatMap((item) => [item.label, ...labels(item.children ?? [])])

describe('filterMenu', () => {
  it('muestra todas las secciones cuando el rol tiene todos los permisos', () => {
    const menu = filterMenu(DASHBOARD_MENU, () => true)

    expect(labels(menu)).toEqual([
      'Usuarios',
      'Control de acceso',
      'Roles',
      'Permisos',
      'Apariencia',
      'Imágenes',
    ])
  })

  it('oculta las secciones sin permiso y deja las que no piden permiso', () => {
    const menu = filterMenu(DASHBOARD_MENU, canOnly(permissions.users_read))

    expect(labels(menu)).toEqual(['Usuarios', 'Apariencia'])
  })

  it('elimina un grupo cuando ninguno de sus hijos es visible', () => {
    const menu = filterMenu(DASHBOARD_MENU, canOnly())

    expect(labels(menu)).not.toContain('Control de acceso')
  })

  it('conserva el grupo solo con los hijos permitidos', () => {
    const menu = filterMenu(DASHBOARD_MENU, canOnly(permissions.roles_read))
    const group = menu.find((item) => item.label === 'Control de acceso')

    expect(group?.children?.map((child) => child.label)).toEqual(['Roles'])
  })

  it('no modifica el menú original', () => {
    filterMenu(DASHBOARD_MENU, canOnly())

    expect(labels(DASHBOARD_MENU)).toContain('Roles')
  })
})

describe('firstMenuRoute', () => {
  it('devuelve la primera ruta visible, entrando en los grupos', () => {
    const menu = filterMenu(
      DASHBOARD_MENU,
      canOnly(permissions.permissions_read)
    )

    expect(firstMenuRoute(menu)).toBe(RoutesEnum.PERMISSIONS)
  })

  it('prioriza el orden del menú', () => {
    expect(firstMenuRoute(DASHBOARD_MENU)).toBe(RoutesEnum.USERS)
  })

  it('devuelve undefined si no hay rutas', () => {
    expect(firstMenuRoute([])).toBeUndefined()
  })
})
