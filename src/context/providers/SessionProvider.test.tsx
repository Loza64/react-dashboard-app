import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { useSession } from '@/hooks/useSession'
import { sdkSettings } from '@/sdk/core/SdkSettings'
import { API, server } from '@/test/server'
import SessionProvider from './SessionProvider'

vi.mock('react-toastify', () => ({
  toast: { error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

function WhoAmI() {
  const { profile, logout } = useSession()
  return (
    <div>
      <span>{profile ? `sesión de ${profile.username}` : 'invitado'}</span>
      <button onClick={() => logout()}>salir</button>
    </div>
  )
}

const renderProvider = (client = new QueryClient()) =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <SessionProvider>
          <Routes>
            <Route path="/dashboard" element={<WhoAmI />} />
            <Route path="/login" element={<div>pantalla de login</div>} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )

describe('SessionProvider', () => {
  it('recupera la sesión con la cookie al cargar la página', async () => {
    let authorization: string | null = null
    server.use(
      http.post(`${API}/auth/refresh`, () =>
        HttpResponse.json({ token: 'restored' })
      ),
      http.get(`${API}/auth/profile`, ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json({ id: 1, username: 'ana' })
      })
    )

    renderProvider()

    expect(screen.getByText('Cargando sesión...')).toBeInTheDocument()
    expect(await screen.findByText('sesión de ana')).toBeInTheDocument()
    expect(authorization).toBe('Bearer restored')
    expect(sdkSettings.token).toBe('restored')
  })

  it('sin cookie válida continúa como invitado', async () => {
    server.use(
      http.post(`${API}/auth/refresh`, () =>
        HttpResponse.json(
          { status: 401, message: 'No hay una sesión activa.' },
          { status: 401 }
        )
      )
    )

    renderProvider()

    expect(await screen.findByText('invitado')).toBeInTheDocument()
    expect(sdkSettings.token).toBeNull()
  })

  it('al cerrar sesión llama a la API, limpia el token y la caché y va al login', async () => {
    let logoutCalls = 0
    server.use(
      http.get(`${API}/auth/profile`, () =>
        HttpResponse.json({ id: 1, username: 'ana' })
      ),
      http.post(`${API}/auth/logout`, () => {
        logoutCalls++
        return new HttpResponse(null, { status: 204 })
      })
    )
    sdkSettings.token = 'jwt'
    const client = new QueryClient()
    client.setQueryData(['users'], { data: [{ id: 99 }] })

    renderProvider(client)
    await userEvent.click(await screen.findByRole('button', { name: 'salir' }))

    expect(await screen.findByText('pantalla de login')).toBeInTheDocument()
    expect(logoutCalls).toBe(1)
    expect(sdkSettings.token).toBeNull()
    expect(client.getQueryData(['users'])).toBeUndefined()
  })

  it('cierra la sesión local aunque la API no responda', async () => {
    server.use(
      http.get(`${API}/auth/profile`, () =>
        HttpResponse.json({ id: 1, username: 'ana' })
      ),
      http.post(`${API}/auth/logout`, () => HttpResponse.error())
    )
    sdkSettings.token = 'jwt'

    renderProvider()
    await userEvent.click(await screen.findByRole('button', { name: 'salir' }))

    await waitFor(() =>
      expect(screen.getByText('pantalla de login')).toBeInTheDocument()
    )
    expect(sdkSettings.token).toBeNull()
  })
})
