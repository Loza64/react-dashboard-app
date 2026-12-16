import { expect, type Browser, type Page } from '@playwright/test'

export const admin = {
  username: process.env.E2E_USERNAME ?? 'superadmin',
  password: process.env.E2E_PASSWORD ?? '',
}

export const REFRESH_COOKIE = 'rbac_refresh'

export async function login(page: Page, username: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Usuario').fill(username)
  await page.getByLabel('Contraseña').fill(password)
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}

interface ApiResult {
  ok: boolean
  status: number
  body: unknown
}

const callApi = (
  page: Page,
  method: string,
  path: string,
  token?: string,
  data?: unknown
) =>
  page.evaluate(
    async ({ method, path, token, data }): Promise<ApiResult> => {
      const response = await fetch(path, {
        method,
        credentials: 'omit',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: data === undefined ? undefined : JSON.stringify(data),
      })
      const text = await response.text()
      return {
        ok: response.ok,
        status: response.status,
        body: text ? JSON.parse(text) : null,
      }
    },
    { method, path, token, data }
  )

export async function createReadOnlyUser(browser: Browser) {
  const setup = await browser.newPage()
  await setup.goto('/login')

  const session = await callApi(
    setup,
    'POST',
    '/api/auth/login',
    undefined,
    admin
  )
  expect(session.ok, 'El login del super admin para preparar datos falló').toBe(
    true
  )
  const token = (session.body as { token: string }).token
  const suffix = Date.now().toString(36)

  const catalog = await callApi(
    setup,
    'GET',
    '/api/permissions?pageSize=100',
    token
  )
  const usersRead = (
    catalog.body as { data: { id: number; name: string }[] }
  ).data.find((permission) => permission.name === 'users.read')!

  const role = await callApi(setup, 'POST', '/api/roles', token, {
    name: `E2E_LECTOR_${suffix}`,
    level: 5,
    permissions: [{ id: usersRead.id }],
  })
  expect(role.ok, `No se pudo crear el rol de prueba (${role.status})`).toBe(
    true
  )
  const roleId = (role.body as { id: number }).id

  const credentials = { username: `e2e_${suffix}`, password: 'E2ePassword123' }
  const user = await callApi(setup, 'POST', '/api/users', token, {
    ...credentials,
    email: `e2e_${suffix}@example.com`,
    name: 'E2E',
    surname: 'Lector',
    role: { id: roleId },
  })
  expect(
    user.ok,
    `No se pudo crear el usuario de prueba (${user.status})`
  ).toBe(true)
  const userId = (user.body as { id: number }).id

  const cleanup = async () => {
    await callApi(setup, 'DELETE', `/api/users/${userId}`, token)
    await callApi(setup, 'DELETE', `/api/roles/${roleId}`, token)
    await setup.close()
  }

  return { credentials, cleanup }
}
