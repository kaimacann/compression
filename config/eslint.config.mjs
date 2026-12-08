/**
 * config/eslint.config.mjs
 * ESLint settings for repository scripts and C sources.
 */

/*//////////////////////////////////////////////////
IMPORTS
//////////////////////////////////////////////////*/

// API
import js from '@eslint/js';
import globals from 'globals';

export default [{ ignores: ['dist/**', 'node_modules/**'] }, js.configs.recommended, { files: ['**/*.{js,cjs,mjs}'], languageOptions: { globals: globals.node } }];
