import { http, HttpResponse } from 'msw'
import { toast } from 'react-toastify'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@/config/queryClient'
import { API, server } from '@/test/server'
import { AxiosConfig, refreshAccessToken } from './AxiosConfig'
import { sdkSettings } from './SdkSettings'

vi.mock('react-toastify', () => ({
  toast: { error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

const client = () => AxiosConfig({ origin: 'http://api.test', initPath: 'api' })

const refreshHandler = (calls: { count: number }, token = 'new-token') =>
  http.post(`${API}/auth/refresh`, async ({ request }) => {
    calls.count++
    expect(await request.text()).toBe('')
    return HttpResponse.json({ token })
  })

const protectedHandler = (validToken = 'new-token') =>
  http.get(`${API}/users`, ({ request }) =>
    request.headers.get('Authorization') === `Bearer ${validToken}`
      ? HttpResponse.json({ ok: true })
      : HttpResponse.json(
          { status: 401, message: 'Token inválido.' },
          { status: 401 }
        )
  )

beforeEach(() => {
  vi.mocked(toast.warning).mockClear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('interceptor de request', () => {
  it('agrega el Bearer con el token en memoria', async () => {
    sdkSettings.token = 'abc'
    let authorization: string | null = null
    server.use(
      http.get(`${API}/users`, ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json([])
      })
    )

    await client().get('/users')

    expect(authorization).toBe('Bearer abc')
  })

  it('no agrega Authorization sin token', async () => {
    let authorization: string | null = 'x'
    server.use(
      http.get(`${API}/users`, ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json([])
      })
    )

    await client().get('/users')

    expect(authorization).toBeNull()
  })

  it('envía las peticiones con credenciales para que viaje la cookie', () => {
    expect(client().defaults.withCredentials).toBe(true)
  })
})

describe('401 y refresh', () => {
  it('renueva el token y repite la petición original', async () => {
    sdkSettings.token = 'expired'
    const calls = { count: 0 }
    server.use(refreshHandler(calls), protectedHandler())

    const response = await client().get('/users')

    expect(response.data).toEqual({ ok: true })
    expect(calls.count).toBe(1)
    expect(sdkSettings.token).toBe('new-token')
  })

  it('hace un solo refresh aunque fallen varias peticiones a la vez', async () => {
    sdkSettings.token = 'expired'
    const calls = { count: 0 }
    server.use(refreshHandler(calls), protectedHandler())
    const api = client()

    await Promise.all([api.get('/users'), api.get('/users'), api.get('/users')])

    expect(calls.count).toBe(1)
  })

  it('cierra la sesión si el refresh falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const clear = vi.spyOn(queryClient, 'clear')
    sdkSettings.token = 'expired'
    server.use(
      http.post(`${API}/auth/refresh`, () =>
        HttpResponse.json(
          { status: 401, message: 'No hay una sesión activa.' },
          { status: 401 }
        )
      ),
      protectedHandler()
    )

    await expect(client().get('/users')).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(toast.warning).toHaveBeenCalledWith('Su sesión ha expirado')
    expect(sdkSettings.token).toBeNull()
    expect(clear).toHaveBeenCalled()
  })

  it('usa onUnauthorized en vez de cerrar la sesión cuando la pantalla lo pide', async () => {
    const onUnauthorized = vi.fn()
    sdkSettings.token = 'expired'
    server.use(
      http.post(
        `${API}/auth/refresh`,
        () => new HttpResponse(null, { status: 401 })
      ),
      protectedHandler()
    )

    await expect(
      client().get('/users', { onUnauthorized })
    ).rejects.toBeDefined()

    expect(onUnauthorized).toHaveBeenCalledOnce()
    expect(toast.warning).not.toHaveBeenCalled()
    expect(sdkSettings.token).toBe('expired')
  })

  it.each(['/auth/login', '/auth/signup', '/auth/logout'])(
    'no intenta refresh cuando falla %s',
    async (endpoint) => {
      const calls = { count: 0 }
      server.use(
        refreshHandler(calls),
        http.post(`${API}${endpoint}`, () =>
          HttpResponse.json(
            { status: 401, message: 'Credenciales inválidas.' },
            { status: 401 }
          )
        )
      )

      await expect(client().post(endpoint, {})).rejects.toMatchObject({
        response: { status: 401 },
      })
      expect(calls.count).toBe(0)
    }
  )
})

describe('403', () => {
  it('muestra el mensaje de la API', async () => {
    server.use(
      http.get(`${API}/users`, () =>
        HttpResponse.json(
          {
            status: 403,
            message: 'No tienes el permiso requerido: users.read.',
          },
          { status: 403 }
        )
      )
    )

    await expect(client().get('/users')).rejects.toBeDefined()

    expect(toast.warning).toHaveBeenCalledWith(
      'No tienes el permiso requerido: users.read.'
    )
  })

  it('usa un mensaje genérico si la respuesta no trae cuerpo', async () => {
    server.use(
      http.get(`${API}/users`, () => new HttpResponse(null, { status: 403 }))
    )

    await expect(client().get('/users')).rejects.toBeDefined()

    expect(toast.warning).toHaveBeenCalledWith(
      'No tienes permiso para realizar esta petición'
    )
  })

  it('usa onForbidden en vez del aviso cuando la pantalla lo pide', async () => {
    const onForbidden = vi.fn()
    server.use(
      http.get(`${API}/users`, () => new HttpResponse(null, { status: 403 }))
    )

    await expect(client().get('/users', { onForbidden })).rejects.toBeDefined()

    expect(onForbidden).toHaveBeenCalledOnce()
    expect(toast.warning).not.toHaveBeenCalled()
  })
})

describe('refreshAccessToken', () => {
  it('serializa el refresh entre pestañas con Web Locks', async () => {
    const request = vi.fn((_name: string, task: () => Promise<void>) => task())
    vi.stubGlobal('navigator', { ...navigator, locks: { request } })
    const calls = { count: 0 }
    server.use(refreshHandler(calls, 'locked-token'))

    await expect(refreshAccessToken()).resolves.toBe('locked-token')

    expect(request).toHaveBeenCalledWith(
      'rbac-refresh-session',
      expect.any(Function)
    )
    expect(sdkSettings.token).toBe('locked-token')
  })

  it('funciona sin Web Locks', async () => {
    vi.stubGlobal('navigator', { ...navigator, locks: undefined })
    const calls = { count: 0 }
    server.use(refreshHandler(calls, 'plain-token'))

    await expect(refreshAccessToken()).resolves.toBe('plain-token')
    expect(calls.count).toBe(1)
  })

  it('rechaza y no guarda token si no hay sesión', async () => {
    server.use(
      http.post(
        `${API}/auth/refresh`,
        () => new HttpResponse(null, { status: 401 })
      )
    )

    await expect(refreshAccessToken()).rejects.toBeDefined()
    expect(sdkSettings.token).toBeNull()
  })
})
