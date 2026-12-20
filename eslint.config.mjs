// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

// As mesmas regras do fullstack: a camada base (layers/base) é a mesma nos dois.
export default withNuxt(
  // Momentos copiados do kit design-taste-frontend: arquivos de terceiros, servidos como estão.
  { ignores: ['public/assets/**'] },
  {
    rules: {
      // Os logs por requisição ficam num objeto indexado pelo id.
      '@typescript-eslint/no-dynamic-delete': 'off',
      // `Promise<T | void>` deixa a função de trabalho não devolver nada.
      '@typescript-eslint/no-invalid-void-type': 'off',
    },
  },
  // Testes do protocolo e dos transportes (vindos da Livtra): pedal falso em `switch` de uma linha por comando
  // e mocks das APIs do navegador.
  {
    files: ['**/__tests__/**'],
    rules: {
      '@stylistic/max-statements-per-line': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
)
