import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { permissions } from '@/enum/permission'
import { sdkSettings } from '@/sdk/core/SdkSettings'
import { profileWith } from '@/test/factories'
import { renderWithProviders } from '@/test/render'
import { ProtectedRoute } from './ProtectedRoute'
import { RequireAuth } from './RequireAuth'
import { RequireGuest } from './RequireGuest'

describe('ProtectedRoute', () => {
  it('muestra la sección si el rol tiene el permiso', () => {
    renderWithProviders(
      <ProtectedRoute permission={permissions.users_read}>
        <div>lista de usuarios</div>
      </ProtectedRoute>,
      { profile: profileWith([permissions.users_read]) }
    )

    expect(screen.getByText('lista de usuarios')).toBeInTheDocument()
  })

  it('redirige a /unauthorized si falta el permiso', () => {
    renderWithProviders(
      <ProtectedRoute permission={permissions.roles_read}>
        <div>lista de roles</div>
      </ProtectedRoute>,
      { profile: profileWith([permissions.users_read]) }
    )

    expect(screen.queryByText('lista de roles')).not.toBeInTheDocument()
    expect(screen.getByText('pantalla sin acceso')).toBeInTheDocument()
  })

  it('protege rutas anidadas con Outlet', () => {
    renderWithProviders(
      <Routes>
        <Route element={<ProtectedRoute permission={permissions.roles_read} />}>
          <Route path="*" element={<div>hija protegida</div>} />
        </Route>
      </Routes>,
      { profile: profileWith([permissions.roles_read]) }
    )

    expect(screen.getByText('hija protegida')).toBeInTheDocument()
  })
})

const renderAt = (element: ReactNode) =>
  render(
    <MemoryRouter initialEntries={['/private']}>
      <Routes>
        <Route path="/private" element={element} />
        <Route path="/login" element={<div>pantalla de login</div>} />
        <Route path="/dashboard" element={<div>panel</div>} />
      </Routes>
    </MemoryRouter>
  )

describe('RequireAuth y RequireGuest', () => {
  it('manda al login si no hay token en memoria', () => {
    renderAt(<RequireAuth>contenido privado</RequireAuth>)

    expect(screen.getByText('pantalla de login')).toBeInTheDocument()
  })

  it('deja pasar con token', () => {
    sdkSettings.token = 'jwt'

    renderAt(<RequireAuth>contenido privado</RequireAuth>)

    expect(screen.getByText('contenido privado')).toBeInTheDocument()
  })

  it('saca del login a quien ya tiene sesión', () => {
    sdkSettings.token = 'jwt'

    renderAt(<RequireGuest>formulario de login</RequireGuest>)

    expect(screen.getByText('panel')).toBeInTheDocument()
  })
})
