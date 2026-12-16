import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { roles } from '@/enum/role'
import { permissions, type PermissionName } from '@/enum/permission'
import { page, profileWith, role } from '@/test/factories'
import { renderWithProviders } from '@/test/render'
import { API, server } from '@/test/server'
import { RoleForm } from './RoleForm'

const captureWrites = () => {
  const bodies: Record<string, unknown>[] = []
  server.use(
    http.post(`${API}/roles`, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json(role(), { status: 201 })
    }),
    http.put(`${API}/roles/:id`, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json(role())
    }),
    http.get(`${API}/permissions`, () => HttpResponse.json(page([])))
  )
  return bodies
}

const renderForm = (
  granted: PermissionName[],
  roleId: number | null = null
) => {
  const onSaved = vi.fn()
  renderWithProviders(
    <RoleForm roleId={roleId} onSaved={onSaved} onCancelled={vi.fn()} />,
    {
      profile: profileWith([permissions.roles_manage, ...granted]),
    }
  )
  return onSaved
}

const fillNewRole = async (name: string, level: string) => {
  await userEvent.type(screen.getByLabelText('Nombre'), name)
  const levelInput = screen.getByLabelText('Nivel')
  await userEvent.clear(levelInput)
  await userEvent.type(levelInput, level)
}

describe('RoleForm', () => {
  it('sin permissions.read oculta el selector y no envía permisos', async () => {
    const bodies = captureWrites()
    const onSaved = renderForm([])

    expect(screen.queryByText('Permisos')).not.toBeInTheDocument()
    await fillNewRole('Supervisor', '30')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(bodies[0]).toEqual({ name: 'Supervisor', active: true, level: 30 })
  })

  it('con permissions.read muestra el selector y envía la lista', async () => {
    const bodies = captureWrites()
    const onSaved = renderForm([permissions.permissions_read])

    expect(screen.getByText('Permisos')).toBeInTheDocument()
    expect(
      screen.getByText('Solo puedes otorgar permisos que tú tienes.')
    ).toBeInTheDocument()
    await fillNewRole('Cajero', '10')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(bodies[0]).toEqual({
      name: 'Cajero',
      active: true,
      permissions: [],
      level: 10,
    })
  })

  it('explica el rango de niveles según el nivel propio', () => {
    renderForm([])

    expect(
      screen.getByText(/Puedes asignar de 0 a 49; tu nivel es 50/)
    ).toBeInTheDocument()
  })

  it('no envía un nivel igual o superior al propio', async () => {
    const bodies = captureWrites()
    renderForm([])

    await fillNewRole('Gerente', '50')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      await screen.findByText('Solo puedes asignar niveles de 0 a 49.')
    ).toBeInTheDocument()
    expect(bodies).toHaveLength(0)
  })

  it('en un rol base deja el nivel fijo y no lo envía', async () => {
    const bodies = captureWrites()
    server.use(
      http.get(`${API}/roles/7`, () =>
        HttpResponse.json(role({ id: 7, name: roles.user, level: 0 }))
      )
    )
    const onSaved = renderForm([], 7)

    const levelInput = await screen.findByLabelText('Nivel')
    expect(levelInput).toHaveAttribute('readonly')
    expect(
      screen.getByText('Es un rol base: su nivel es fijo.')
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(bodies[0]).toEqual({ name: roles.user, active: true })
  })

  it('muestra el mensaje de la API cuando la jerarquía rechaza el cambio', async () => {
    server.use(
      http.post(`${API}/roles`, () =>
        HttpResponse.json(
          {
            status: 403,
            message: 'No puedes otorgar permisos que no tienes: uploads.delete',
          },
          { status: 403 }
        )
      )
    )
    const onSaved = renderForm([])

    await fillNewRole('Bodega', '20')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      await screen.findByText(
        'No puedes otorgar permisos que no tienes: uploads.delete'
      )
    ).toBeInTheDocument()
    expect(onSaved).not.toHaveBeenCalled()
  })
})
