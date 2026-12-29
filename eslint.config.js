import js from '@eslint/js'
import globals from 'globals'
export default [
  { ignores: ['dist/**', 'test-results/**', 'public/**', '.vercel/**'] },
  js.configs.recommended,
  { files: ['src/**/*.js', 'tests/**/*.js'], languageOptions: { globals: globals.browser } },
  {
    files: ['scripts/**/*.js', 'tests/**/*.js', '*.config.js'],
    languageOptions: { globals: globals.node },
  },
]
