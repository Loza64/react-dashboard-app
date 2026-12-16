import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'react-toastify'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { roles } from '@/enum/role'
import { permissions, type PermissionName } from '@/enum/permission'
import { page, profileWith, role, user } from '@/test/factories'
import { renderWithProviders } from '@/test/render'
import { API, server } from '@/test/server'
import UsersList from './UsersList'

vi.mock('react-toastify', () => ({
  toast: { error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

const me = profileWith([])
const superAdmin = user({
  username: 'root',
  role: role({ name: roles.super_admin, level: 100 }),
})
const peer = user({
  username: 'otro.admin',
  role: role({ name: roles.admin, level: 50 }),
})
const cashier = user({
  id: 42,
  username: 'cajero',
  role: role({ name: 'CAJERO', level: 10 }),
})
const self = user({ id: me.id, username: 'me', role: me.role })

const renderList = (granted: PermissionName[]) => {
  server.use(
    http.get(`${API}/users`, () =>
      HttpResponse.json(page([superAdmin, peer, cashier, self]))
    )
  )
  return renderWithProviders(<UsersList />, {
    profile: profileWith(granted, {}, { id: me.id }),
  })
}

const rowOf = async (username: string) =>
  (await screen.findByText(username)).closest('tr') as HTMLElement

beforeEach(() => vi.mocked(toast.error).mockClear())

describe('UsersList', () => {
  it('con solo lectura no muestra crear ni acciones', async () => {
    renderList([permissions.users_read])

    await rowOf('cajero')

    expect(
      screen.queryByRole('button', { name: /nuevo usuario/i })
    ).not.toBeInTheDocument()
    expect(screen.queryByTitle('Editar')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Eliminar')).not.toBeInTheDocument()
  })

  it('muestra el nivel del rol de cada usuario', async () => {
    renderList([permissions.users_read])

    expect(
      within(await rowOf('cajero')).getByText('CAJERO (10)')
    ).toBeInTheDocument()
  })

  it('sin roles.read no permite crear, porque no podría elegir un rol', async () => {
    renderList([permissions.users_read, permissions.users_manage])

    await rowOf('cajero')

    expect(
      screen.queryByRole('button', { name: /nuevo usuario/i })
    ).not.toBeInTheDocument()
    expect(
      within(await rowOf('cajero')).getByTitle('Editar')
    ).toBeInTheDocument()
  })

  it('con gestión completa permite crear y aplica la jerarquía por fila', async () => {
    renderList([
      permissions.users_read,
      permissions.users_manage,
      permissions.roles_read,
    ])

    expect(
      await screen.findByRole('button', { name: /nuevo usuario/i })
    ).toBeInTheDocument()
    expect(
      within(await rowOf('cajero')).getByTitle('Editar')
    ).toBeInTheDocument()
    expect(
      within(await rowOf('root')).getByTitle('El super admin está protegido')
    ).toBeDisabled()
    expect(
      within(await rowOf('otro.admin')).getByTitle(
        'Su rol tiene un nivel igual o superior al tuyo'
      )
    ).toBeDisabled()
    expect(
      within(await rowOf('me')).getByTitle(
        'Tus datos se editan desde tu perfil'
      )
    ).toBeDisabled()
  })

  it('muestra el error de la API y cierra la confirmación si eliminar falla', async () => {
    server.use(
      http.delete(`${API}/users/42`, () =>
        HttpResponse.json(
          { status: 409, message: 'No se puede eliminar.' },
          { status: 409 }
        )
      )
    )
    renderList([permissions.users_read, permissions.users_manage])

    await userEvent.click(within(await rowOf('cajero')).getByTitle('Eliminar'))
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Eliminar' })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('No se puede eliminar.')
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    )
  })
})
