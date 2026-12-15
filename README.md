# SpectrumToRGB

Converts a reflectance, absorbance or emission spectrum to the RGB color that displays it.

The spectrum is integrated against the CIE 1931 2° standard observer, by default under the CIE
D65 illuminant (average daylight), and rendered in sRGB, the color space of computer displays and
CSS. Written in TypeScript with no runtime dependencies.

## Installation

```sh
npm install spectrum-to-rgb
```

The package includes ES module and CommonJS builds with TypeScript type declarations:

```ts
import { spectrumToRgb } from "spectrum-to-rgb"; // ES modules
const { spectrumToRgb } = require("spectrum-to-rgb"); // CommonJS
```

In a browser without a bundler, load `dist/spectrum-to-rgb.min.js`, which defines a global
`SpectrumToRGB`:

```html
<script src="https://unpkg.com/spectrum-to-rgb"></script>
<script>
  const rgb = SpectrumToRGB.spectrumToRgb([
    [450, 1],
    [460, 1],
  ]);
</script>
```

## Usage

A spectrum is an array of `[wavelength in nm, value]` pairs, in any order and at even or uneven
spacing. The spectrum is integrated with the trapezoidal rule over the given wavelengths, so it
should be sampled finely enough to follow the color-matching functions: every 1–10 nm across the
visible range works well, while a few widely spaced points give inaccurate colors. Light outside
380–780 nm does not contribute to the color. The input is not modified.

```ts
import { spectrumToRgb, rgbToHex, rgbTo8Bit } from "spectrum-to-rgb";

const spectrum = [
  [400, 0.1],
  [500, 0.2],
  [600, 0.9],
  [700, 0.8],
];

const rgb = spectrumToRgb(spectrum); // { r: 1, g: 0.406, b: 0 }, each in [0, 1]
rgbToHex(rgb); // "#ff6800"
rgbTo8Bit(rgb); // { r: 255, g: 104, b: 0 }
```

### Options

```ts
spectrumToRgb(spectrum, {
  type: "absorbance", // "reflectance" (default), "absorbance" or "emission"
  absorbanceScale: 2, // multiplies absorbance, e.g. for twice the concentration; default 1
  illuminant: (wavelength) => 1, // light the sample is viewed under; defaults to D65
  brightness: "normalized", // "preserved" (default) or "normalized"
  colorSystem: SRGB, // defaults to sRGB
});
```

Spectrum types:

- **reflectance**: values are the fraction of light reflected or transmitted, where 1 is a
  perfect white reflector.
- **absorbance**: values are decadic absorbance _A_; the fraction of light transmitted is
  10<sup>−A × absorbanceScale</sup> (the Beer–Lambert law).
- **emission**: values are the power of emitted light; the illuminant is not used.

Brightness:

- **preserved** (default): brightness is measured against a perfect white reflector at the same
  wavelengths, so a 50% gray reflector renders as mid gray and strongly absorbing samples render
  dark. This is standard colorimetry (CIE XYZ to sRGB), and matches tools such as
  [colour-science](https://www.colour-science.org/). Components outside the sRGB gamut are
  clipped to 0, and colors too bright to display are scaled down to keep their hue. Not available
  for emission spectra, which have no reference white.
- **normalized** (default for emission spectra): the color is scaled so its brightest component
  is 1, keeping only hue and saturation. Colors outside the gamut are desaturated by adding white.

Invalid input, such as non-finite numbers or an unknown option value, throws a `TypeError` or
`RangeError`.

### API

| Export                                                   | Description                                                                                                                          |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `spectrumToRgb(spectrum, options?)`                      | Converts a spectrum to an rgb color with components in [0, 1].                                                                       |
| `spectrumToXyz(spectrum, options?)`                      | Returns CIE XYZ tristimulus values, with Y = 1 for a perfect white reflector (unscaled for emission spectra).                        |
| `xyzToRgb(xyz, { colorSystem, brightness }?)`            | Renders XYZ tristimulus values in a color system.                                                                                    |
| `rgbToHex(rgb)`                                          | Formats an rgb color as a CSS hex string, e.g. `"#ff6800"`.                                                                          |
| `rgbTo8Bit(rgb)`                                         | Scales an rgb color's components to integers in [0, 255].                                                                            |
| `createColorSystem({ red, green, blue, white, encode })` | Defines a color system from the xy chromaticities of its primaries and white point, and its transfer function.                       |
| `SRGB`, `srgbEncode`                                     | The sRGB color system and its transfer function.                                                                                     |
| `illuminantD65`                                          | CIE standard illuminant D65, the default illuminant.                                                                                 |
| `tabulated(start, step, values)`                         | Creates an illuminant (or any spectral function) from values at evenly spaced wavelengths, interpolated linearly and 0 outside them. |

All option and value types (`Spectrum`, `ConversionOptions`, `Rgb`, `Xyz`, `ColorSystem`, …) are
exported too.

## Examples

The [`examples/`](examples) folder contains measured reflectance spectra of paints, leaves and
brick, and a computed emission spectrum. Each file is JSON with the spectrum's `name`,
`description`, `type`, `units`, `source`, `license`, `modifications` (for measured spectra) and
`spectrum` (`[wavelength in nm, value]` pairs), so the spectrum can be passed straight to
`spectrumToRgb`. The examples below are run from the repository root and load them with:

```js
import { readFileSync } from "node:fs";
import { rgbToHex, spectrumToRgb } from "spectrum-to-rgb";

const load = (name) => JSON.parse(readFileSync(`examples/${name}.json`, "utf8"));
```

Preserved brightness (the default) shows how light or dark the surface looks under daylight,
while normalized brightness shows only the hue and saturation.

<!-- The section below is generated by `npm run examples`. -->
<!-- examples:start -->

### Aspen leaf

Green leaves from the top of an aspen tree (USGS sample Aspen-1). [`examples/aspen-leaf.json`](examples/aspen-leaf.json)

```js
const { spectrum } = load("aspen-leaf");
rgbToHex(spectrumToRgb(spectrum)); // "#4e5b3f"
rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "#deffb7"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/aspen-leaf-preserved.svg" alt="#4e5b3f" width="120" height="48"><br>preserved <code>#4e5b3f</code></td>
    <td align="center"><img src="examples/swatches/aspen-leaf-normalized.svg" alt="#deffb7" width="120" height="48"><br>normalized <code>#deffb7</code></td>
  </tr>
</table>

### Cadmium red

Cadmium red 2 artist’s paint (USGS sample GDS778). [`examples/cadmium-red.json`](examples/cadmium-red.json)

```js
const { spectrum } = load("cadmium-red");
rgbToHex(spectrumToRgb(spectrum)); // "#7b051a"
rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "#ff1640"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/cadmium-red-preserved.svg" alt="#7b051a" width="120" height="48"><br>preserved <code>#7b051a</code></td>
    <td align="center"><img src="examples/swatches/cadmium-red-normalized.svg" alt="#ff1640" width="120" height="48"><br>normalized <code>#ff1640</code></td>
  </tr>
</table>

### Cadmium yellow

Cadmium yellow 6 medium artist’s paint (USGS sample GDS788). [`examples/cadmium-yellow.json`](examples/cadmium-yellow.json)

```js
const { spectrum } = load("cadmium-yellow");
rgbToHex(spectrumToRgb(spectrum)); // "#df9d00"
rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "#ffb900"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/cadmium-yellow-preserved.svg" alt="#df9d00" width="120" height="48"><br>preserved <code>#df9d00</code></td>
    <td align="center"><img src="examples/swatches/cadmium-yellow-normalized.svg" alt="#ffb900" width="120" height="48"><br>normalized <code>#ffb900</code></td>
  </tr>
</table>

### Cobalt blue

Cobalt blue artist’s paint (USGS sample GDS790). [`examples/cobalt-blue.json`](examples/cobalt-blue.json)

```js
const { spectrum } = load("cobalt-blue");
rgbToHex(spectrumToRgb(spectrum)); // "#004c93"
rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "#008aff"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/cobalt-blue-preserved.svg" alt="#004c93" width="120" height="48"><br>preserved <code>#004c93</code></td>
    <td align="center"><img src="examples/swatches/cobalt-blue-normalized.svg" alt="#008aff" width="120" height="48"><br>normalized <code>#008aff</code></td>
  </tr>
</table>

### Incandescent light (2856 K)

Light from an ideal black body at 2856 K, the temperature of CIE standard illuminant A (a tungsten-filament lamp). [`examples/incandescent-2856k.json`](examples/incandescent-2856k.json)

```js
const { spectrum } = load("incandescent-2856k");
rgbToHex(spectrumToRgb(spectrum, { type: "emission" })); // "#ffb264"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/incandescent-2856k-normalized.svg" alt="#ffb264" width="120" height="48"><br>normalized <code>#ffb264</code></td>
  </tr>
</table>

### Red brick

Red paving brick (USGS sample GDS349). [`examples/red-brick.json`](examples/red-brick.json)

```js
const { spectrum } = load("red-brick");
rgbToHex(spectrumToRgb(spectrum)); // "#764c40"
rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "#ffa991"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/red-brick-preserved.svg" alt="#764c40" width="120" height="48"><br>preserved <code>#764c40</code></td>
    <td align="center"><img src="examples/swatches/red-brick-normalized.svg" alt="#ffa991" width="120" height="48"><br>normalized <code>#ffa991</code></td>
  </tr>
</table>

### Viridian

Viridian artist’s paint (USGS sample GDS800). [`examples/viridian.json`](examples/viridian.json)

```js
const { spectrum } = load("viridian");
rgbToHex(spectrumToRgb(spectrum)); // "#006251"
rgbToHex(spectrumToRgb(spectrum, { brightness: "normalized" })); // "#00ffdf"
```

<table>
  <tr>
    <td align="center"><img src="examples/swatches/viridian-preserved.svg" alt="#006251" width="120" height="48"><br>preserved <code>#006251</code></td>
    <td align="center"><img src="examples/swatches/viridian-normalized.svg" alt="#00ffdf" width="120" height="48"><br>normalized <code>#00ffdf</code></td>
  </tr>
</table>

<!-- examples:end -->

## Upgrading from 1.x

Version 2 replaces the `Spectrum` and `Converter` classes with functions, and fixes the
conversion itself, so colors differ from 1.x.

```ts
// 1.x
new Converter().convert(new Spectrum(data, false)); // { r, g, b } with getRed() etc.
// 2.x
spectrumToRgb(data, { type: "absorbance" }); // { r, g, b }; use rgbTo8Bit for 0–255
```

Absorbance is now converted with the Beer–Lambert law rather than as 1 − A/A<sub>max</sub>.
Colors also keep their brightness by default, so dark samples render dark; pass
`brightness: "normalized"` to scale colors to full brightness instead.

## Development

Requires Node.js 22 or later.

```sh
npm install               # also installs the git pre-commit hook
npm test                  # run the tests with Jest
npm run test:watch        # rerun tests on change
npm run test:coverage     # run the tests with a coverage report
npm run lint              # lint with ESLint
npm run format            # format with Prettier (format:check only checks)
npm run typecheck         # type-check with TypeScript
npm run build             # development build of dist/ (source maps; only the browser bundle is minified)
npm run build:prod        # production build of dist/ (all minified, no source maps; used when publishing)
npm run examples          # regenerate the example swatches and README examples section
```

The pre-commit hook lints and formats staged files, type-checks, and runs the tests.

After changing an example or the conversion, run `npm run examples` to regenerate the swatches
in `examples/swatches/` and the examples section of this README.

TypeScript is kept on 6.x because typescript-eslint and ts-jest do not support TypeScript 7 yet.

Source is in `src/` (the CIE and D65 tables are in `src/data/`), tests in `test/`, and the build
is configured in `tsup.config.ts`.

### Continuous integration and releases

GitHub Actions workflows in `.github/workflows/`:

- **CI** (`ci.yml`, pull requests): lint, format check and type-check; tests on Node 22 and 24;
  coverage report.
- **Build** (`build.yml`, pull requests and pushes to `master`): production build, uploaded as
  the `dist` artifact.
- **Release** (`release.yml`, when a GitHub release is published): checks that the release tag
  matches the `package.json` version (e.g. `v2.0.0`) and is not already on npm, runs the checks
  and tests, builds, and publishes to npm. Pre-releases are published under the `next` tag.
  Publishing uses npm trusted publishing, so the repository must be set up as a trusted
  publisher for the package on npmjs.com.

## License

MIT. See [LICENSE](LICENSE).

## Attribution

The CIE 1931 2° colour-matching functions in `src/data/cie1931.ts` are from the
[Colour & Vision Research Laboratory (CVRL)](http://cvrl.ioo.ucl.ac.uk/) database.

The measured spectra in `examples/` (all except `incandescent-2856k.json`) are from the USGS
Spectral Library Version 7, and are in the public domain as data produced by the
[U.S. Geological Survey](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits).
Credit: U.S. Geological Survey.

> Kokaly, R.F., Clark, R.N., Swayze, G.A., Livo, K.E., Hoefen, T.M., Pearson, N.C., Wise, R.A.,
> Benzel, W.M., Lowers, H.A., Driscoll, R.L., and Klein, A.J., 2017, USGS Spectral Library
> Version 7 Data: U.S. Geological Survey data release, https://doi.org/10.5066/F7RR1WDJ.

The spectra were converted from micrometres to nanometres and trimmed to 380–780 nm, and channels
the source marks as deleted were removed from the aspen leaf spectrum; each file's
`modifications` field describes the changes to it. These changes are not approved or endorsed by the USGS.

`examples/incandescent-2856k.json` was computed for this repository from Planck's law.
