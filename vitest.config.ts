import { defineConfig } from 'vitest/config'

// Três grupos: o protocolo da pedaleira (Node puro, como o servidor MCP e a rota da IA o usam),
// os transportes do navegador (Web MIDI e Bluetooth, num DOM simulado) e as regras do app e da IA.
export default defineConfig({
  test: {
    projects: [
      { extends: './packages/protocol/vitest.config.ts', test: { name: 'protocolo', root: './packages/protocol' } },
      { test: { name: 'transportes', include: ['app/midi/__tests__/**/*.test.ts'], environment: 'jsdom', globals: true } },
      { test: { name: 'app', include: ['shared/**/*.test.ts', 'server/**/*.test.ts'], environment: 'node' } },
    ],
  },
})
