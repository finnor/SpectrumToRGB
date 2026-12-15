import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { rgbToHex, spectrumToRgb, type Spectrum, type SpectrumType } from "../src";

const root = join(__dirname, "..");
const readme = readFileSync(join(root, "README.md"), "utf8");
const examples = readdirSync(join(root, "examples"))
    .filter((file) => file.endsWith(".json"))
    .map((file) => ({
        id: file.replace(/\.json$/, ""),
        ...(JSON.parse(readFileSync(join(root, "examples", file), "utf8")) as {
            type: SpectrumType;
            source: { citation: string };
            license: string;
            spectrum: Spectrum;
        }),
    }));

// If these fail, run `npm run examples` to regenerate the README section and swatches.
describe.each(examples)("example $id", ({ id, type, source, license, spectrum }) => {
    const renderings: [string, string][] = [
        ["normalized", rgbToHex(spectrumToRgb(spectrum, { type, brightness: "normalized" }))],
    ];
    if (type !== "emission") {
        renderings.unshift(["preserved", rgbToHex(spectrumToRgb(spectrum, { type }))]);
    }

    test.each(renderings)("README and swatch show the %s color", (label, hex) => {
        expect(readme).toContain(`<code>${hex}</code>`);
        const swatch = readFileSync(join(root, "examples/swatches", `${id}-${label}.svg`), "utf8");
        expect(swatch).toContain(`fill="${hex}"`);
    });

    test("credits its source and states its license", () => {
        expect(source.citation).toBeTruthy();
        expect(license).toBeTruthy();
    });
});

// colour-science 0.4.7: sd_to_XYZ (CIE 1931 2°, D65, "Integration"), then XYZ_to_RGB("sRGB"),
// clipped to [0, 1] and sRGB encoded. aspen-leaf is omitted because colour-science
// extrapolates over its missing 380–413 nm data.
test.each([
    ["cadmium-red", "#7b051a"],
    ["cadmium-yellow", "#df9d00"],
    ["cobalt-blue", "#004c93"],
    ["red-brick", "#764c40"],
    ["viridian", "#006251"],
])("example %s matches colour-science", (id, hex) => {
    const example = examples.find((e) => e.id === id)!;
    expect(rgbToHex(spectrumToRgb(example.spectrum))).toBe(hex);
});
