// Renders the spectra in examples/ to SVG color swatches and regenerates the
// examples section of README.md. Run with `npm run examples` (builds first).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { rgbToHex, spectrumToRgb } from "../dist/index.mjs";

const README = "README.md";
const START = "<!-- examples:start -->";
const END = "<!-- examples:end -->";

const swatch = (hex) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="48" viewBox="0 0 120 48">` +
    `<rect width="120" height="48" rx="6" fill="${hex}"/></svg>\n`;

const cell = (id, label, hex) => {
    const file = `examples/swatches/${id}-${label}.svg`;
    writeFileSync(file, swatch(hex));
    return { label, hex, file };
};

mkdirSync("examples/swatches", { recursive: true });

const sections = readdirSync("examples")
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => {
        const id = file.replace(/\.json$/, "");
        const example = JSON.parse(readFileSync(`examples/${file}`, "utf8"));
        const isEmission = example.type === "emission";
        const typeOption = isEmission ? `{ type: "emission" }` : "";

        // The default brightness is "preserved", except for emission spectra.
        const defaultHex = rgbToHex(spectrumToRgb(example.spectrum, { type: example.type }));
        const lines = [
            `const { spectrum } = load("${id}");`,
            `rgbToHex(spectrumToRgb(spectrum${typeOption ? `, ${typeOption}` : ""})); // "${defaultHex}"`,
        ];
        const cells = [cell(id, isEmission ? "normalized" : "preserved", defaultHex)];

        if (!isEmission) {
            const normalized = rgbToHex(
                spectrumToRgb(example.spectrum, { brightness: "normalized" }),
            );
            lines.push(
                `rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "${normalized}"`,
            );
            cells.push(cell(id, "normalized", normalized));
        }

        return [
            `### ${example.name}`,
            "",
            `${example.description}. [\`examples/${file}\`](examples/${file})`,
            "",
            "```js",
            ...lines,
            "```",
            "",
            "<table>",
            "  <tr>",
            ...cells.map(
                (c) =>
                    `    <td align="center"><img src="${c.file}" alt="${c.hex}" width="120" height="48"><br>${c.label} <code>${c.hex}</code></td>`,
            ),
            "  </tr>",
            "</table>",
        ].join("\n");
    });

const readme = readFileSync(README, "utf8");
const start = readme.indexOf(START);
const end = readme.indexOf(END);
if (start < 0 || end < start) {
    throw new Error(`${README} must contain ${START} and ${END}`);
}
writeFileSync(
    README,
    `${readme.slice(0, start + START.length)}\n\n${sections.join("\n\n")}\n\n${readme.slice(end)}`,
);
console.log(`Rendered ${sections.length} examples`);
