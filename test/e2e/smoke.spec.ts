import { expect, test } from './site.ts'

const consent = async (page: import('@playwright/test').Page) => {
  const cookie = (await page.context().cookies()).find(c => c.name === 'tonebook_consent')
  return cookie && JSON.parse(decodeURIComponent(cookie.value))
}
const onlyNecessary = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Sua privacidade' }).getByRole('button', { name: 'Só os necessários' }).click()

test('o editor abre no simulador sem erros', async ({ page, consoleErrors }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Editor do NanoCore/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Editor do NanoCore')
  await expect(page.getByRole('banner').getByRole('status')).toHaveText(/Simulador/)
  expect(consoleErrors).toEqual([])
})

test('uma música vai para o simulador e salvar no pedal pede hardware', async ({ page, consoleErrors }) => {
  await page.goto('/')
  await onlyNecessary(page)
  await page.getByRole('tab', { name: 'Músicas' }).click()
  await page.getByRole('button', { name: /Enviar ao pedal/ }).first().click()
  await expect(page.getByText('Carregada').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Salvar no pedal' })).toBeDisabled()
  await expect(page.getByText(/conecte o NanoCore pelo USB ou pelo Bluetooth/)).toBeVisible()
  expect(consoleErrors).toEqual([])
})

test('a IA abre com o menu de habilidades', async ({ page, consoleErrors }) => {
  await page.goto('/ia')
  await onlyNecessary(page)
  const input = page.getByPlaceholder('Peça um timbre ou digite / para ver as habilidades')
  await input.fill('/')
  await expect(page.getByRole('listbox', { name: 'Habilidades da IA' }).getByText('/musica')).toBeVisible()
  expect(consoleErrors).toEqual([])
})

test('a rota da IA recusa outra origem', async ({ request }) => {
  const response = await request.post('/api/ia/chat', { headers: { origin: 'https://outro.example' }, data: {} })
  expect(response.status()).toBe(403)
})

test('aceitar todos os cookies guarda a escolha', async ({ page, consoleErrors }) => {
  await page.goto('/')
  const banner = page.getByRole('region', { name: 'Sua privacidade' })
  await banner.getByRole('button', { name: 'Aceitar todos' }).click()
  await expect(banner).toBeHidden()
  expect(await consent(page)).toMatchObject({ analytics: true })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(banner).toBeHidden()
  expect(consoleErrors).toEqual([])
})

test('recusar os opcionais guarda a escolha', async ({ page }) => {
  await page.goto('/')
  await onlyNecessary(page)
  expect(await consent(page)).toMatchObject({ analytics: false })
})

for (const [path, title] of [['/privacidade', 'Política de privacidade'], ['/termos', 'Termos de uso'], ['/cookies', 'Política de cookies']]) {
  test(`a página ${path} abre`, async ({ page, consoleErrors }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    expect(consoleErrors).toEqual([])
  })
}

test('o rodapé leva às páginas legais', async ({ page }) => {
  await page.goto('/')
  await onlyNecessary(page)
  await page.getByRole('contentinfo').getByRole('link', { name: 'Termos de uso' }).click()
  await expect(page).toHaveURL(/\/termos$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Termos de uso')
})

test('endereço que não existe mostra a página de erro', async ({ page }) => {
  await page.goto('/nao-existe')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Não encontramos esta página')
})
