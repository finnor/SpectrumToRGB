import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(
    { ignores: ["dist", "coverage"] },
    js.configs.recommended,
    tseslint.configs.recommended,
    {
        files: ["**/*.js"],
        languageOptions: { globals: globals.node, sourceType: "commonjs" },
    },
    {
        files: ["scripts/**/*.mjs"],
        languageOptions: { globals: globals.node, sourceType: "module" },
    },
    prettier,
);
