import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { permissions, type PermissionName } from '@/enum/permission'
import { page, permission, profileWith } from '@/test/factories'
import { renderWithProviders } from '@/test/render'
import { API, server } from '@/test/server'
import PermissionsList from './PermissionsList'

const renderList = (granted: PermissionName[]) => {
  server.use(
    http.get(`${API}/permissions`, () =>
      HttpResponse.json(
        page([permission('users.read'), permission('roles.manage')])
      )
    )
  )
  renderWithProviders(<PermissionsList />, { profile: profileWith(granted) })
}

describe('PermissionsList', () => {
  it('con solo lectura no permite editar títulos', async () => {
    renderList([permissions.permissions_read])

    expect(await screen.findAllByText('users.read')).not.toHaveLength(0)
    expect(screen.queryByTitle('Editar título')).not.toBeInTheDocument()
  })

  it('con roles.manage permite editar títulos, igual que exige la API', async () => {
    renderList([permissions.permissions_read, permissions.roles_manage])

    expect(await screen.findAllByTitle('Editar título')).toHaveLength(2)
  })
})
