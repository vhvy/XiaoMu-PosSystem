import { defineConfig } from "eslint/config";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import stylistic from "@stylistic/eslint-plugin";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

export default defineConfig([
  {
    ignores: ["**/dist/**", "**/build/**", "**/node_modules/**"],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    plugins: {
      "@stylistic": stylistic,
    },
    rules: {
      "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
      "@stylistic/jsx-quotes": ["error", "prefer-double"],
      "@stylistic/semi": ["error", "always"],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}", "packages/web/**/*.{ts,tsx}"],
    extends: [
      reactHooks.configs.flat["recommended-latest"]
    ],
    plugins: {
      "react-refresh": reactRefresh,
    },
    rules: {
      "react-refresh/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
          extraHOCs: [
            "createFileRoute",
            "createRootRoute",
            "createRootRouteWithContext",
            "createLazyFileRoute",
          ]
        }
      ],
    },
  },
]);
