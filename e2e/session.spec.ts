import { expect, test } from '@playwright/test'
import { admin, login, REFRESH_COOKIE } from './support'

test.skip(
  !admin.password,
  'Define E2E_PASSWORD con la contraseña del super admin'
)

test.describe('sesión', () => {
  test('el refresh token vive en una cookie HttpOnly y no en el storage', async ({
    page,
    context,
  }) => {
    await login(page, admin.username, admin.password)

    const cookie = (await context.cookies()).find(
      (item) => item.name === REFRESH_COOKIE
    )
    expect(cookie).toBeDefined()
    expect(cookie).toMatchObject({
      httpOnly: true,
      sameSite: 'Strict',
      path: '/api/auth',
    })

    const storage = await page.evaluate(() => ({
      local: JSON.stringify(localStorage),
      session: JSON.stringify(sessionStorage),
      cookies: document.cookie,
    }))
    expect(storage.local).not.toMatch(/token/i)
    expect(storage.session).not.toMatch(/token/i)
    expect(storage.cookies).not.toContain(REFRESH_COOKIE)
  })

  test('recargar la página mantiene la sesión y rota la cookie', async ({
    page,
    context,
  }) => {
    await login(page, admin.username, admin.password)
    const before = (await context.cookies()).find(
      (item) => item.name === REFRESH_COOKIE
    )?.value

    const refresh = page.waitForResponse('**/api/auth/refresh')
    await page.reload()
    const response = await refresh

    expect(response.status()).toBe(200)
    expect(Object.keys(await response.json())).toEqual(['token'])
    await expect(page).toHaveURL(/\/dashboard/)
    const after = (await context.cookies()).find(
      (item) => item.name === REFRESH_COOKIE
    )?.value
    expect(after).toBeDefined()
    expect(after).not.toBe(before)
  })

  test('cerrar sesión borra la cookie y protege el panel', async ({
    page,
    context,
  }) => {
    await login(page, admin.username, admin.password)

    await page.getByRole('button', { name: 'Cerrar sesión' }).click()

    await expect(page).toHaveURL(/\/login/)
    expect(
      (await context.cookies()).some((item) => item.name === REFRESH_COOKIE)
    ).toBe(false)
    await page.goto('/dashboard/users')
    await expect(page).toHaveURL(/\/login/)
  })

  test('un login incorrecto muestra un error genérico', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Usuario').fill(admin.username)
    await page.getByLabel('Contraseña').fill('ContraseñaIncorrecta1')
    await page.getByRole('button', { name: 'Ingresar' }).click()

    await expect(page.getByText('Credenciales inválidas.')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })
})
