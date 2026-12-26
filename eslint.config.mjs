import eslint from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import typescriptEslint from 'typescript-eslint'

export default typescriptEslint.config(
  { ignores: ['dist/**', 'docs-dist/**', 'test-results/**', 'playwright-report/**', '.pnpm-store/**', 'shadcn/**'] },
  eslint.configs.recommended,
  ...typescriptEslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'separate-type-imports', prefer: 'type-imports' }] },
  },
  {
    files: ['docs/src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'JSXOpeningElement[name.name=/^(button|input|select|textarea|details|summary|dialog|table|kbd|pre)$/]',
        message: 'Use the component from the library. If it has none, add one there first.',
      }],
    },
  },
)
