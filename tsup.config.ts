import { defineConfig } from "tsup";

export default defineConfig((options) => {
    // `npm run build:prod` sets NODE_ENV=production: minified, without source maps.
    const production = options.env?.NODE_ENV === "production";

    return [
        {
            entry: ["src/index.ts"],
            format: ["esm", "cjs"],
            dts: true,
            minify: production,
            sourcemap: !production,
            // Both builds write to dist in parallel, so each cleans only its own files.
            clean: ["index.*"],
        },
        {
            entry: { "spectrum-to-rgb": "src/index.ts" },
            format: ["iife"],
            globalName: "SpectrumToRGB",
            platform: "browser",
            minify: true,
            sourcemap: !production,
            clean: ["spectrum-to-rgb.*"],
            outExtension: () => ({ js: ".min.js" }),
        },
    ];
});
