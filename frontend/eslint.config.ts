import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

export default defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      angular.configs.tsRecommended,
      eslintConfigPrettier,
    ],
    ignores: ['**node_modules/**/*', 'src/app/api/**/*', 'cypress.config.ts', 'coverage/**/*'],
    processor: angular.processInlineTemplates,

    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          style: 'camelCase',
          prefix: 'atlas',
        },
      ],

      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          style: 'kebab-case',
          prefix: 'atlas',
        },
      ],

      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
    },
  },
  {
    // Zoneless-ready code (see README "Current migration to zoneless"). Shared components pulled in
    // transitively are verified by `npm run check:zoneless`.
    files: ['src/app/pages/tth/**/*.ts', 'components/form/src/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='ChangeDetectionStrategy'][property.name='Eager']",
          message: 'Zoneless-ready code must use OnPush (the default). Notify via signals instead of Eager.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@angular/core',
              importNames: ['NgZone'],
              message: 'Zoneless-ready code must not depend on NgZone.',
            },
            {
              name: '@angular/core/testing',
              importNames: ['fakeAsync', 'waitForAsync', 'tick', 'flush', 'flushMicrotasks'],
              message: 'These helpers require zone.js. Use fixture.whenStable(), TestBed.tick() or vi.useFakeTimers().',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['cypress/**/*.ts'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended, eslintConfigPrettier],

    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
]);
