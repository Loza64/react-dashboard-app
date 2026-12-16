import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { permissions, type PermissionName } from '@/enum/permission'
import { page, profileWith, role, user } from '@/test/factories'
import { renderWithProviders } from '@/test/render'
import { API, server } from '@/test/server'
import { UserForm } from './UserForm'

const cashierRole = role({ id: 9, name: 'CAJERO', level: 10 })
const existing = user({
  id: 42,
  username: 'cajero',
  email: 'cajero@example.com',
  role: cashierRole,
})

const renderForm = (granted: PermissionName[], userId: number | null = 42) => {
  const bodies: Record<string, unknown>[] = []
  server.use(
    http.get(`${API}/users/42`, () => HttpResponse.json(existing)),
    http.get(`${API}/roles`, () => HttpResponse.json(page([cashierRole]))),
    http.put(`${API}/users/42`, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json(existing)
    })
  )
  const onSaved = vi.fn()
  renderWithProviders(
    <UserForm userId={userId} onSaved={onSaved} onCancelled={vi.fn()} />,
    {
      profile: profileWith([permissions.users_manage, ...granted]),
    }
  )
  return { bodies, onSaved }
}

describe('UserForm', () => {
  it('sin roles.read oculta el selector y conserva el rol al editar', async () => {
    const { bodies, onSaved } = renderForm([])

    const name = await screen.findByLabelText('Nombre')
    expect(screen.queryByText('Rol')).not.toBeInTheDocument()
    await userEvent.clear(name)
    await userEvent.type(name, 'Luis')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(bodies[0]).toMatchObject({
      name: 'Luis',
      role: { id: cashierRole.id },
    })
  })

  it('con roles.read muestra el selector con la regla de jerarquía', async () => {
    renderForm([permissions.roles_read])

    await screen.findByDisplayValue('cajero')
    expect(screen.getByText('Rol')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Solo puedes asignar roles de nivel menor al tuyo (50) y con permisos que tú tienes.'
      )
    ).toBeInTheDocument()
  })

  it('al crear exige contraseña fuerte antes de llamar a la API', async () => {
    renderForm([permissions.roles_read], null)

    await userEvent.type(screen.getByLabelText('Usuario'), 'nuevo')
    await userEvent.type(screen.getByLabelText('Nombre'), 'Nuevo')
    await userEvent.type(screen.getByLabelText('Apellido'), 'Usuario')
    await userEvent.type(screen.getByLabelText('Email'), 'nuevo@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      await screen.findByText('La contraseña es obligatoria.')
    ).toBeInTheDocument()
  })
})
