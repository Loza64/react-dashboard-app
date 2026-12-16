import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, server } from '@/test/server'
import { userService } from '@/api'

describe('UserService', () => {
  it('inicia sesión y devuelve token y perfil, sin refresh token', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          token: 'jwt',
          data: { id: 1, username: 'ana' },
        })
      })
    )

    const session = await userService.login({
      username: 'ana',
      password: 'Secreta123',
    })

    expect(body).toEqual({ username: 'ana', password: 'Secreta123' })
    expect(session).toEqual({ token: 'jwt', data: { id: 1, username: 'ana' } })
    expect(session).not.toHaveProperty('refreshToken')
  })

  it('cierra sesión sin enviar el refresh token en el cuerpo', async () => {
    let body = 'no-request'
    server.use(
      http.post(`${API}/auth/logout`, async ({ request }) => {
        body = await request.text()
        return new HttpResponse(null, { status: 204 })
      })
    )

    await userService.logout()

    expect(body).toBe('')
  })

  it('obtiene y actualiza el perfil', async () => {
    server.use(
      http.get(`${API}/auth/profile`, () =>
        HttpResponse.json({ id: 1, username: 'ana' })
      ),
      http.put(`${API}/auth/profile/photo`, async ({ request }) =>
        HttpResponse.json({ id: 1, photo: await request.json() })
      )
    )

    await expect(userService.profile()).resolves.toMatchObject({
      username: 'ana',
    })
    await expect(userService.updatePhoto(5)).resolves.toMatchObject({
      photo: { id: 5 },
    })
  })
})
