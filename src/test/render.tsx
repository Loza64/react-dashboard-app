import type { ReactElement, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, renderHook } from '@testing-library/react'
import { vi } from 'vitest'
import { SessionContext } from '@/context/SessionContext'
import type SessionType from '@/models/app/context/SessionType'
import type User from '@/models/entities/User'

export const createSession = (profile: User | null): SessionType => ({
  profile,
  login: vi.fn(),
  signup: vi.fn(),
  saveSession: vi.fn(),
  logout: vi.fn(),
  loading: { profile: false, login: false, signup: false },
})

interface Options {
  profile?: User | null
  route?: string
  path?: string
}

const createWrapper =
  ({ profile = null, route = '/', path = '*' }: Options) =>
  ({ children }: { children: ReactNode }) => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    })
    return (
      <QueryClientProvider client={client}>
        <SessionContext.Provider value={createSession(profile)}>
          <MemoryRouter initialEntries={[route]}>
            <Routes>
              <Route path={path} element={children} />
              <Route
                path="/unauthorized"
                element={<div>pantalla sin acceso</div>}
              />
            </Routes>
          </MemoryRouter>
        </SessionContext.Provider>
      </QueryClientProvider>
    )
  }

export const renderWithProviders = (ui: ReactElement, options: Options = {}) =>
  render(ui, { wrapper: createWrapper(options) })

export const renderHookWithSession = <T,>(
  hook: () => T,
  profile: User | null
) =>
  renderHook(hook, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <SessionContext.Provider value={createSession(profile)}>
        {children}
      </SessionContext.Provider>
    ),
  })
