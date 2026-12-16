import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },

  {
    files: [
      'src/features/buyer/components/BuyerNavbar.jsx',
      'src/features/buyer/pages/BuyerChatPage.jsx',
      'src/features/buyer/pages/BuyerDetailListingPage.jsx',
      'src/features/buyer/pages/BuyerEditProfilePage.jsx',
      'src/features/buyer/pages/BuyerProfilePage.jsx',
      'src/pages/SellerAddListingPage.jsx',
      'src/pages/SellerChatPage.jsx',
      'src/pages/SellerDashboardPage.jsx',
      'src/pages/SellerOrdersPage.jsx',
      'src/pages/SellerProfilePage.jsx',
    ],
    rules: {
      'react-hooks/set-state-in-effect': 'off',
    },
  },

])
