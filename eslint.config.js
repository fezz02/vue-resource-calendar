import {
    defineConfigWithVueTs,
    vueTsConfigs,
} from '@vue/eslint-config-typescript';
import prettier from 'eslint-config-prettier/flat';
import vue from 'eslint-plugin-vue';

export default defineConfigWithVueTs(
    {
        ignores: ['dist/**', 'demo-dist/**', 'coverage/**', 'node_modules/**'],
    },
    vue.configs['flat/recommended'],
    vueTsConfigs.strictTypeChecked,
    vueTsConfigs.stylisticTypeChecked,
    {
        files: ['eslint.config.js'],
        extends: [vueTsConfigs.disableTypeChecked],
    },
    {
        rules: {
            curly: ['error', 'all'],
            eqeqeq: ['error', 'always'],
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/ban-ts-comment': 'error',
            '@typescript-eslint/consistent-type-imports': [
                'error',
                { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
            ],
            '@typescript-eslint/restrict-template-expressions': [
                'error',
                { allowNumber: true },
            ],
            'vue/multi-word-component-names': 'off',
            'vue/require-default-prop': 'off',
        },
    },
    {
        files: ['tests/**/*.ts'],
        rules: {
            'vue/one-component-per-file': 'off',
        },
    },
    prettier,
);
