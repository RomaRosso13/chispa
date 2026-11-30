// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // TypeScript ya valida los imports; esta regla no sigue los `export *` (falso positivo)
    rules: { 'import/namespace': 'off' },
  },
]);
