import { SRGB, createColorSystem, srgbEncode, xyzToRgb, type Xyz } from "../src";
import { multiply } from "../src/matrix";

describe("createColorSystem", () => {
    test("maps white with Y = 1 to r = g = b = 1 and each primary to one channel", () => {
        const xyz = ({ x, y }: { x: number; y: number }) => [x / y, 1, (1 - x - y) / y] as const;
        const toRgb = (c: { x: number; y: number }) => multiply(SRGB.xyzToLinearRgb, xyz(c));

        const white = toRgb(SRGB.white);
        white.forEach((c) => expect(c).toBeCloseTo(1, 12));

        const red = toRgb(SRGB.red);
        expect(red[1]).toBeCloseTo(0, 12);
        expect(red[2]).toBeCloseTo(0, 12);
        const blue = toRgb(SRGB.blue);
        expect(blue[0]).toBeCloseTo(0, 12);
        expect(blue[1]).toBeCloseTo(0, 12);
    });

    const primaries = { red: SRGB.red, green: SRGB.green, blue: SRGB.blue, encode: srgbEncode };

    test("rejects primaries that do not span a color space", () => {
        expect(() =>
            createColorSystem({
                ...primaries,
                green: { x: 0.395, y: 0.195 }, // on the line from red to blue
                white: SRGB.white,
            }),
        ).toThrow(RangeError);
    });

    test("rejects a white point outside the primaries' triangle", () => {
        expect(() => createColorSystem({ ...primaries, white: { x: 0.1, y: 0.8 } })).toThrow(
            RangeError,
        );
    });
});

describe("srgbEncode", () => {
    test.each([
        [0, 0],
        [0.002, 0.02584],
        [0.5, 0.73536],
        [1, 1],
        [-0.5, 0],
        [2, 1],
    ])("encodes %p as %p", (linear, encoded) => {
        expect(srgbEncode(linear)).toBeCloseTo(encoded, 5);
    });
});

describe("xyzToRgb", () => {
    const linearSrgb = createColorSystem({ ...SRGB, encode: (c) => c });

    test("renders the white point as white", () => {
        const white = { x: 0.3127 / 0.329, y: 1, z: (1 - 0.3127 - 0.329) / 0.329 };
        expect(xyzToRgb(white)).toEqual({
            r: expect.closeTo(1, 12),
            g: expect.closeTo(1, 12),
            b: expect.closeTo(1, 12),
        });
    });

    test("with normalized brightness, desaturates colors outside the gamut by adding white", () => {
        // A spectral green, well outside the sRGB gamut.
        const rgb = xyzToRgb({ x: 0.0743, y: 0.8338, z: 0.0919 }, { brightness: "normalized" });

        expect(Math.min(rgb.r, rgb.g, rgb.b)).toBe(0);
        expect(Math.max(rgb.r, rgb.g, rgb.b)).toBeCloseTo(1, 12);
    });

    test("with preserved brightness, clips components outside the gamut to 0", () => {
        const xyz: Xyz = { x: 0.0743 * 0.3, y: 0.8338 * 0.3, z: 0.0919 * 0.3 };
        const [r, g, b] = multiply(SRGB.xyzToLinearRgb, [xyz.x, xyz.y, xyz.z]);
        const rgb = xyzToRgb(xyz, { colorSystem: linearSrgb });

        expect(Math.min(r, g, b)).toBeLessThan(0);
        expect(rgb).toEqual({ r: Math.max(r, 0), g: Math.max(g, 0), b: Math.max(b, 0) });
    });

    test("rejects an unknown brightness", () => {
        expect(() =>
            xyzToRgb({ x: 0.3, y: 0.3, z: 0.4 }, { brightness: "absolute" as "preserved" }),
        ).toThrow(TypeError);
    });

    test("renders black as black", () => {
        expect(xyzToRgb({ x: 0, y: 0, z: 0 })).toEqual({ r: 0, g: 0, b: 0 });
        expect(xyzToRgb({ x: 0, y: 0, z: 0 }, { brightness: "preserved" })).toEqual({
            r: 0,
            g: 0,
            b: 0,
        });
    });
});
