import { test, expect } from '@playwright/test'
import { generate } from '../src/generator'
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByText('Continuar')).toHaveCount(0)
  await page.getByText('Nueva partida').tap()
  await page.getByText('Fácil').tap()
  await expect(page.locator('.stats')).toBeVisible()
})
test('tocar, recargar, deshacer, pista y cambiar dificultad', async ({
  page,
}) => {
  const peg = page.locator('[data-end="0"]')
  const start = await peg.getAttribute('data-hole')
  const hole = page.locator('[data-end="-1"]').first()
  const dest = await hole.getAttribute('data-hole')
  await peg.tap()
  await hole.tap()
  await expect(peg).toHaveAttribute('data-hole', dest!)
  await page.reload()
  await page.getByText('Continuar').tap()
  await expect(peg).toHaveAttribute('data-hole', dest!)
  await page.getByText('Deshacer').tap()
  await expect(peg).toHaveAttribute('data-hole', start!)
  await page.getByText('Pista').tap()
  await expect(page.locator('small')).toHaveText('2')
  await page.getByText('Fácil').tap()
  await page.getByText('Experto').tap()
  await expect(page.locator('[data-hole]')).toHaveCount(44)
})
test('arrastre táctil inválido y válido', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'CDP')
  const client = await page.context().newCDPSession(page)
  const peg = page.locator('[data-end="0"]')
  const start = await peg.getAttribute('data-hole')
  for (const id of [1, -1]) {
    const to = page.locator('[data-end="' + id + '"]').first()
    const dest = await to.getAttribute('data-hole')
    for (const type of ['touchStart', 'touchMove', 'touchEnd'] as const) {
      const { x, y, width, height } = (await (
        type === 'touchStart' ? peg : to
      ).boundingBox())!
      await client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd' ? [] : [{ x: x + width / 2, y: y + height / 2 }],
      })
    }
    await expect(peg).toHaveAttribute('data-hole', id === 1 ? start! : dest!)
  }
})
test('victoria y nueva partida', async ({ page }) => {
  for (const [id, to] of generate(0, 195).inverse) {
    if ((await page.locator('.stats b').first().textContent()) === '0') break
    await page.locator('[data-end="' + id + '"]').tap()
    await page.locator('[data-hole="' + to + '"]').tap()
  }
  await page.getByText('Otra partida').tap({ timeout: 4000 })
  await expect(page.locator('.stats b').last()).toHaveText('0')
})
test('sin conexión', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await page.getByText('Continuar').tap()
  await expect(page.locator('[data-hole]')).toHaveCount(14)
})
test('inicio permite cancelar o sustituir una partida en la misma dificultad', async ({
  page,
}) => {
  await page.getByText('Pista').tap()
  await page.getByRole('button', { name: 'Inicio' }).tap()
  await expect(page.locator('.summary')).toContainText('1 movimiento')
  await page.getByText('Nueva partida').tap()
  await page.getByRole('button', { name: 'Cerrar' }).tap()
  await page.getByText('Continuar').tap()
  await expect(page.locator('small')).toHaveText('2')
  await page.getByRole('button', { name: 'Inicio' }).tap()
  await page.getByText('Nueva partida').tap()
  await page.getByRole('dialog').getByText('Fácil').tap()
  await expect(page.locator('small')).toHaveText('3')
  await expect(page.locator('.stats b').last()).toHaveText('0')
})
