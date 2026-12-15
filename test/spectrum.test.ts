import {
    createColorSystem,
    illuminantD65,
    spectrumToRgb,
    spectrumToXyz,
    srgbEncode,
    type Rgb,
    type Spectrum,
} from "../src";

const range = (start: number, end: number, step: number): number[] => {
    const values: number[] = [];
    for (let v = start; v <= end; v += step) values.push(v);
    return values;
};
const gaussian = (center: number, width: number) => (wavelength: number) =>
    Math.exp(-(((wavelength - center) / width) ** 2));
const sample = (wavelengths: number[], f: (wavelength: number) => number): Spectrum =>
    wavelengths.map((wavelength) => [wavelength, f(wavelength)]);

function expectRgb(actual: { r: number; g: number; b: number }, expected: number[]) {
    expect(actual.r).toBeCloseTo(expected[0], 4);
    expect(actual.g).toBeCloseTo(expected[1], 4);
    expect(actual.b).toBeCloseTo(expected[2], 4);
}

describe("spectrumToRgb", () => {
    // Expected values from the reference Python implementation (numpy, CIE 1931, sRGB).
    test.each<[string, Spectrum, number[]]>([
        [
            "flat reflectance, extending past the visible range",
            sample(range(300, 895, 5), () => 1),
            [1, 0.99999, 0.99986],
        ],
        ["blue peak at 1 nm steps", sample(range(380, 780, 1), gaussian(450, 20)), [0.38071, 0, 1]],
        [
            "green peak at 10 nm steps",
            sample(range(380, 780, 10), gaussian(550, 30)),
            [0.40181, 1, 0],
        ],
        [
            "red peak at uneven wavelengths",
            sample(range(380.5, 779.9, 2.3), gaussian(650, 25)),
            [1, 0, 0.27738],
        ],
        [
            "single spike at 520 nm",
            sample(range(380, 780, 1), (l) => (l === 520 ? 1 : 0)),
            [0, 1, 0.66079],
        ],
    ])("%s matches the reference with normalized brightness", (_, spectrum, expected) => {
        expectRgb(spectrumToRgb(spectrum, { brightness: "normalized" }), expected);
    });

    test("is unaffected by the order of the points and does not modify them", () => {
        const sorted = sample(range(380, 780, 5), gaussian(600, 40));
        const shuffled = Object.freeze(
            [...sorted].reverse().map((point) => Object.freeze(point)),
        ) as Spectrum;

        expect(spectrumToRgb(shuffled)).toEqual(spectrumToRgb(sorted));
        expect(shuffled[0]).toEqual([780, gaussian(600, 40)(780)]);
    });

    test("treats absorbance A as a transmittance of 10^-A (Beer–Lambert)", () => {
        const absorbance = sample(range(380, 780, 5), (l) => 0.8 * gaussian(500, 30)(l));
        const transmittance = (scale: number) =>
            absorbance.map(([l, a]): [number, number] => [l, 10 ** (-a * scale)]);
        const options = { type: "absorbance", brightness: "preserved" } as const;

        expect(spectrumToRgb(absorbance, options)).toEqual(
            spectrumToRgb(transmittance(1), { brightness: "preserved" }),
        );
        expect(spectrumToRgb(absorbance, { ...options, absorbanceScale: 2.5 })).toEqual(
            spectrumToRgb(transmittance(2.5), { brightness: "preserved" }),
        );
        expect(() => spectrumToRgb(absorbance, { ...options, absorbanceScale: NaN })).toThrow(
            RangeError,
        );
    });

    test("renders zero absorbance like a perfect reflector", () => {
        const spectrum = sample(range(380, 780, 5), () => 0);
        expect(spectrumToRgb(spectrum, { type: "absorbance" })).toEqual(
            spectrumToRgb(sample(range(380, 780, 5), () => 1)),
        );
    });

    test("uses the given color system", () => {
        const linear = createColorSystem({
            red: { x: 0.64, y: 0.33 },
            green: { x: 0.3, y: 0.6 },
            blue: { x: 0.15, y: 0.06 },
            white: { x: 0.3127, y: 0.329 },
            encode: (c) => c,
        });
        const rgb = spectrumToRgb(sample(range(380, 780, 1), gaussian(450, 20)), {
            colorSystem: linear,
            brightness: "normalized",
        });

        // The same color as the sRGB reference, before encoding.
        expect(srgbEncode(rgb.r)).toBeCloseTo(0.38071, 4);
        expect(rgb.g).toBe(0);
        expect(rgb.b).toBe(1);
    });

    test("defaults to preserved brightness, or normalized for emission spectra", () => {
        const spectrum = sample(range(380, 780, 5), (l) => 0.3 * gaussian(550, 60)(l));

        expect(spectrumToRgb(spectrum)).toEqual(
            spectrumToRgb(spectrum, { brightness: "preserved" }),
        );
        expect(spectrumToRgb(spectrum, { type: "emission" })).toEqual(
            spectrumToRgb(spectrum, { type: "emission", brightness: "normalized" }),
        );
    });

    describe("with preserved brightness", () => {
        const wavelengths = range(380, 780, 5);
        const preserved = { brightness: "preserved" } as const;

        // A perfect reflector under tabulated D65 is within 0.0002 of sRGB white.
        const expectWhitish = ({ r, g, b }: { r: number; g: number; b: number }, level = 1) =>
            [r, g, b].forEach((c) => expect(c).toBeCloseTo(level, 3));

        test("renders a perfect reflector as white and a 50% reflector as mid gray", () => {
            expectWhitish(
                spectrumToRgb(
                    sample(wavelengths, () => 1),
                    preserved,
                ),
            );
            expectWhitish(
                spectrumToRgb(
                    sample(wavelengths, () => 0.5),
                    preserved,
                ),
                srgbEncode(0.5),
            );
        });

        test("measures brightness against white at the spectrum's own wavelengths", () => {
            expect(spectrumToXyz(sample(range(500, 600, 10), () => 1)).y).toBeCloseTo(1, 12);
        });

        test("renders more strongly absorbing samples darker", () => {
            const chlorophyllLike = sample(
                wavelengths,
                (l) => gaussian(430, 20)(l) + 0.8 * gaussian(662, 10)(l),
            );
            const options = (absorbanceScale: number) =>
                ({ ...preserved, type: "absorbance", absorbanceScale }) as const;
            const light = spectrumToRgb(chlorophyllLike, options(1));
            const dark = spectrumToRgb(chlorophyllLike, options(4));

            expect(spectrumToXyz(chlorophyllLike, options(4)).y).toBeLessThan(
                spectrumToXyz(chlorophyllLike, options(1)).y,
            );
            expect(dark.r).toBeLessThan(light.r);
            expect(dark.b).toBeLessThan(light.b);
        });

        test("scales colors too bright to display down to fit", () => {
            expectWhitish(
                spectrumToRgb(
                    sample(wavelengths, () => 2),
                    preserved,
                ),
            );
        });

        test("is not available for emission spectra", () => {
            expect(() =>
                spectrumToRgb(
                    sample(wavelengths, () => 1),
                    { ...preserved, type: "emission" },
                ),
            ).toThrow(RangeError);
        });
    });

    test("renders spectra with no visible light as black", () => {
        const black = { r: 0, g: 0, b: 0 };
        expect(spectrumToRgb([])).toEqual(black);
        expect(spectrumToRgb([[550, 1]])).toEqual(black);
        expect(spectrumToRgb(sample(range(800, 1000, 10), () => 1))).toEqual(black);
    });
});

describe("spectrumToXyz", () => {
    test("gives equal-energy light a chromaticity of about (1/3, 1/3, 1/3)", () => {
        const xyz = spectrumToXyz(
            sample(range(380, 780, 1), () => 1),
            { type: "emission" },
        );

        const total = xyz.x + xyz.y + xyz.z;

        expect(xyz.x / total).toBeCloseTo(1 / 3, 3);
        expect(xyz.y / total).toBeCloseTo(1 / 3, 3);
    });

    test("gives a white reflector under D65 the D65 white point, with Y = 1", () => {
        const xyz = spectrumToXyz(sample(range(380, 780, 1), () => 1));
        const total = xyz.x + xyz.y + xyz.z;

        expect(xyz.y).toBeCloseTo(1, 12);
        expect(xyz.x / total).toBeCloseTo(0.3127, 3);
        expect(xyz.y / total).toBeCloseTo(0.329, 3);
    });

    test("multiplies reflectance by the illuminant", () => {
        const spectrum = sample(range(380, 780, 5), gaussian(520, 50));
        const emitted = spectrum.map(([l, v]): [number, number] => [l, v * illuminantD65(l)]);

        // The paths scale XYZ differently before normalizing, so allow rounding differences.
        const expectSameRgb = (actual: Rgb, expected: Rgb) =>
            expect(actual).toEqual({
                r: expect.closeTo(expected.r, 12),
                g: expect.closeTo(expected.g, 12),
                b: expect.closeTo(expected.b, 12),
            });

        const normalized = { brightness: "normalized" } as const;
        expectSameRgb(
            spectrumToRgb(spectrum, normalized),
            spectrumToRgb(emitted, { type: "emission" }),
        );
        expectSameRgb(
            spectrumToRgb(spectrum, { ...normalized, illuminant: () => 1 }),
            spectrumToRgb(spectrum, { type: "emission" }),
        );
    });

    test("rejects invalid input", () => {
        expect(() => spectrumToXyz([[500, NaN]])).toThrow(TypeError);
        expect(() => spectrumToXyz([[Infinity, 1]])).toThrow(TypeError);
        expect(() => spectrumToXyz([[500, 1]], { type: "transmittance" as "emission" })).toThrow(
            TypeError,
        );
    });
});
