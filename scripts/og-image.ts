// Gera public/og.png (1200x630) com a tela do editor: `pnpm build && pnpm og`.
// Sobe o servidor de produção numa porta própria e tira o Web MIDI do navegador (o editor fica no simulador).
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from '@playwright/test'

const port = '3203'
const server = spawn('node', ['.output/server/index.mjs'], { env: { ...process.env, PORT: port }, stdio: 'ignore' })
try {
  for (let i = 0; i < 50 && !(await fetch(`http://localhost:${port}/`).then(r => r.ok, () => false)); i++) await sleep(200)
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { value: undefined, configurable: true })
    localStorage.setItem('theme', 'dark')
  })
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Só os necessários' }).click()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
  await page.screenshot({ path: join(import.meta.dirname, '..', 'public', 'og.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } })
  await browser.close()
  console.log('public/og.png atualizado; rode pnpm build de novo para ele entrar no .output')
}
finally {
  server.kill()
}
