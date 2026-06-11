import { test, expect } from '@playwright/test';

test.describe('Autenticación', () => {
  test('usuario no autenticado es redirigido al login al intentar acceder a /dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/login/);
    await expect(page.locator('h1')).toHaveText('Iniciar sesión');
  });

  test('login con credenciales válidas redirige al dashboard', async ({ page }) => {
    const email = process.env.TEST_EMAIL;
    const password = process.env.TEST_PASSWORD;

    if (!email || !password) {
      test.skip(true, 'TEST_EMAIL o TEST_PASSWORD no definidos — omitir en entorno local sin credenciales');
    }

    await page.goto('/login');
    await page.fill('input[name="email"]', email!);
    await page.fill('input[name="password"]', password!);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('h1')).toHaveText('Mis paletas');
  });
});
