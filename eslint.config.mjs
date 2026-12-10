import js from "@eslint/js"
import tseslint from "typescript-eslint"

/**
 * Root ESLint configuration for the workspaces that do not ship their own
 * config (packages/compliance-rules and apps/alerts). apps/web keeps its
 * Next.js config.
 */
export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/dist-package/**",
      "**/.next/**",
      "**/coverage/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.mjs"],
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
      },
    },
  }
)
