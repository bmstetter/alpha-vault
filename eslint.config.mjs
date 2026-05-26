import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: [
      "node_modules/",
      ".next/",
      ".amplify/",
      "amplify/",
      "amplify_outputs.json",
      "next-env.d.ts",
      "next.config.js",
    ],
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Relax rules that would flag too much in the current codebase
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-console": ["warn", { allow: ["error", "warn"] }],
    },
  },
];
