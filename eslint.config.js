import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// These rules enforce the layer table in the architecture document.
const MAP_SDKS = {
  group: ['maplibre-gl', 'maplibre-gl/*', 'terra-draw', 'terra-draw-*', '@googlemaps/*'],
  message: 'Use the MapAdapter interface from @/map (AD-3).',
};
const STORE_INTERNALS = {
  group: ['@/store/*', '@/data', '@/data/*'],
  message: 'Use the scoped hooks and actions exported by @/store (AD-2).',
};
const FEATURES = {
  group: ['@/features/*', '@/app/*'],
  message: 'Wrong dependency direction (AD-11).',
};
const STORE = { group: ['@/store', '@/store/*'], message: 'This layer must not know the store.' };
const MAP = { group: ['@/map', '@/map/*'], message: 'This layer must not know the map.' };

const restrict = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      '.features-gen',
      'playwright-report',
      'test-results',
      '_bmad',
      '_bmad-output',
      '.agents',
      '.claude',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  {
    // Stubs keep their parameters, marked with an underscore.
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  restrict(
    ['src/domain/**'],
    [FEATURES, STORE, MAP, MAP_SDKS, { group: ['@/*'], message: 'domain/ has no dependencies.' }],
  ),
  restrict(['src/gis/**', 'src/auth/**', 'src/data/**'], [FEATURES, STORE, MAP, MAP_SDKS]),
  restrict(['src/store/**'], [FEATURES, MAP, MAP_SDKS]),
  restrict(
    ['src/map/**'],
    [FEATURES, STORE, MAP_SDKS],
    ['src/map/fallback/**', 'src/map/google/**'],
  ),
  restrict(['src/map/fallback/**', 'src/map/google/**'], [FEATURES, STORE]),
  restrict(['src/features/**'], [FEATURES, STORE_INTERNALS, MAP_SDKS]),
  restrict(['src/app/**', 'src/components/**', 'src/lib/**'], [STORE_INTERNALS, MAP_SDKS]),
);
