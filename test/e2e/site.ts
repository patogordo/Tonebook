import { test as base, expect } from '@playwright/test'

/**
 * Coleta os erros do console (um bloqueio da CSP aparece aqui) e tira o Web MIDI e o Web Bluetooth do navegador:
 * o editor cai no simulador e o teste nunca fala com um pedal de verdade ligado na máquina.
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [async ({ page }, use) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { value: undefined, configurable: true })
      Object.defineProperty(Navigator.prototype, 'bluetooth', { value: undefined, configurable: true })
    })
    const errors: string[] = []
    page.on('console', message => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', error => errors.push(error.message))
    await use(errors)
  }, { auto: true }],
})

export { expect }
