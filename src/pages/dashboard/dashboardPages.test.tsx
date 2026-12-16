import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { SessionContext } from '@/context/SessionContext'
import { permissions, type PermissionName } from '@/enum/permission'
import type User from '@/models/entities/User'
import { sdkSettings } from '@/sdk/core/SdkSettings'
import { profileWith } from '@/test/factories'
import { createSession } from '@/test/render'
import Dashboard from '../dashboard'
import DashboardIndex from './index'

const renderDashboard = (profile: User, entry = '/dashboard') => {
  sdkSettings.token = 'jwt'
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionContext.Provider value={createSession(profile)}>
        <MemoryRouter initialEntries={[entry]}>
          <Routes>
            <Route path="/dashboard" element={<Dashboard />}>
              <Route index element={<DashboardIndex />} />
              <Route path="*" element={<div>sección abierta</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </SessionContext.Provider>
    </QueryClientProvider>
  )
}

const menuLinks = () =>
  screen.getAllByRole('link').map((link) => link.textContent?.trim())

describe('menú del dashboard', () => {
  it('muestra solo las secciones permitidas', () => {
    renderDashboard(
      profileWith([permissions.users_read]),
      '/dashboard/settings'
    )

    expect(menuLinks()).toEqual(['Usuarios', 'Apariencia'])
    expect(screen.queryByText('Control de acceso')).not.toBeInTheDocument()
  })

  it('muestra el grupo de control de acceso con los hijos permitidos', () => {
    renderDashboard(
      profileWith([permissions.roles_read, permissions.permissions_read]),
      '/dashboard/settings'
    )

    expect(screen.getByText('Control de acceso')).toBeInTheDocument()
    expect(menuLinks()).toEqual(['Roles', 'Permisos', 'Apariencia'])
  })
})

describe('pantalla inicial del dashboard', () => {
  it.each<[PermissionName[], string]>([
    [[permissions.users_read], '/dashboard/users'],
    [[permissions.roles_read], '/dashboard/roles'],
    [[], '/dashboard/settings'],
  ])('con %j redirige a %s', (granted, expected) => {
    renderDashboard(profileWith(granted))

    expect(screen.getByText('sección abierta')).toBeInTheDocument()
    const active = screen
      .getAllByRole('link')
      .find((link) => link.getAttribute('href') === expected)
    expect(active?.className).toContain('bg-[var(--primary)]')
  })
})
