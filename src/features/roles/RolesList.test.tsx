import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { roles } from '@/enum/role'
import { permissions, type PermissionName } from '@/enum/permission'
import { page, profileWith, role } from '@/test/factories'
import { renderWithProviders } from '@/test/render'
import { API, server } from '@/test/server'
import RolesList from './RolesList'

const renderList = (granted: PermissionName[]) => {
  let sort: string | null = null
  server.use(
    http.get(`${API}/roles`, ({ request }) => {
      sort = new URL(request.url).searchParams.get('sort')
      return HttpResponse.json(
        page([
          role({ name: roles.super_admin, level: 100 }),
          role({ name: roles.admin, level: 50 }),
          role({ name: 'SUPERVISOR', level: 30 }),
        ])
      )
    })
  )
  renderWithProviders(<RolesList />, { profile: profileWith(granted) })
  return { sort: () => sort }
}

const rowOf = async (name: string) =>
  (await screen.findByText(name)).closest('tr') as HTMLElement

describe('RolesList', () => {
  it('ordena por nivel y muestra la columna de nivel', async () => {
    const request = renderList([permissions.roles_read])

    expect(
      within(await rowOf('SUPERVISOR')).getByText('30')
    ).toBeInTheDocument()
    expect(request.sort()).toBe('level,desc')
  })

  it('con solo lectura no muestra crear ni acciones', async () => {
    renderList([permissions.roles_read])

    await rowOf('SUPERVISOR')
    expect(
      screen.queryByRole('button', { name: /nuevo rol/i })
    ).not.toBeInTheDocument()
    expect(screen.queryByTitle('Editar')).not.toBeInTheDocument()
  })

  it('con gestión aplica la jerarquía por fila', async () => {
    renderList([permissions.roles_read, permissions.roles_manage])

    expect(
      await screen.findByRole('button', { name: /nuevo rol/i })
    ).toBeInTheDocument()
    expect(
      within(await rowOf('SUPERVISOR')).getByTitle('Editar')
    ).toBeInTheDocument()
    expect(
      within(await rowOf(roles.super_admin)).getByTitle(
        'El rol SUPER_ADMIN está protegido'
      )
    ).toBeDisabled()
    expect(
      within(await rowOf(roles.admin)).getByTitle(
        'Este rol tiene un nivel igual o superior al tuyo'
      )
    ).toBeDisabled()
  })
})
