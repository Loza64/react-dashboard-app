import { expect, test } from '@playwright/test'
import { admin, createReadOnlyUser, login } from './support'

test.skip(
  !admin.password,
  'Define E2E_PASSWORD con la contraseña del super admin'
)

test.describe('vistas según permisos', () => {
  test('el super admin ve todas las secciones y acciones', async ({ page }) => {
    await login(page, admin.username, admin.password)
    const menu = page.getByRole('navigation')

    await expect(menu.getByRole('link', { name: 'Usuarios' })).toBeVisible()
    await menu.getByText('Control de acceso').click()
    await expect(menu.getByRole('link', { name: 'Roles' })).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Permisos' })).toBeVisible()
    await expect(
      page.getByRole('button', { name: /nuevo usuario/i })
    ).toBeVisible()
  })

  test('un rol de solo lectura ve solo lo que puede usar', async ({
    page,
    browser,
  }) => {
    const reader = await createReadOnlyUser(browser)
    try {
      await login(
        page,
        reader.credentials.username,
        reader.credentials.password
      )
      const menu = page.getByRole('navigation')

      await expect(page).toHaveURL(/\/dashboard\/users/)
      await expect(menu.getByRole('link', { name: 'Usuarios' })).toBeVisible()
      await expect(menu.getByText('Control de acceso')).toHaveCount(0)
      await expect(menu.getByRole('link', { name: 'Imágenes' })).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: /nuevo usuario/i })
      ).toHaveCount(0)
      await expect(page.getByTitle('Editar')).toHaveCount(0)

      await page.goto('/dashboard/roles')
      await expect(
        page.getByText('No tienes acceso a esta sección')
      ).toBeVisible()
    } finally {
      await reader.cleanup()
    }
  })
})
