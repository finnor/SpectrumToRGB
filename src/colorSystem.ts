import { invert, multiply, scaleRows, type Matrix3, type Vector3 } from "./matrix";
import type { Rgb } from "./rgb";

/** A CIE xy chromaticity coordinate. */
export interface Chromaticity {
    readonly x: number;
    readonly y: number;
}

/**
 * CIE XYZ tristimulus values, scaled so that Y = 1 is the luminance of white.
 * A chromaticity (where x + y + z = 1) can be used when brightness is normalized.
 */
export interface Xyz {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}

/** Converts a linear rgb component in [0, 1] to its encoded ("gamma corrected") value. */
export type TransferFunction = (linear: number) => number;

export interface ColorSystemDefinition {
    readonly red: Chromaticity;
    readonly green: Chromaticity;
    readonly blue: Chromaticity;
    readonly white: Chromaticity;
    readonly encode: TransferFunction;
}

export interface ColorSystem extends ColorSystemDefinition {
    /** Converts XYZ tristimulus values to linear rgb, mapping white with Y = 1 to r = g = b = 1. */
    readonly xyzToLinearRgb: Matrix3;
}

const toXyz = ({ x, y }: Chromaticity): Vector3 => [x, y, 1 - x - y];

/** Creates a color system from the chromaticities of its primaries and white point. */
export function createColorSystem(definition: ColorSystemDefinition): ColorSystem {
    const red = toXyz(definition.red);
    const green = toXyz(definition.green);
    const blue = toXyz(definition.blue);

    // The columns of P are the primaries. Scaling each column by s, chosen so
    // that r = g = b = 1 gives white with Y = 1, gives the rgb -> XYZ matrix
    // P·diag(s), whose inverse is diag(1/s)·P⁻¹.
    const inverse = invert([
        [red[0], green[0], blue[0]],
        [red[1], green[1], blue[1]],
        [red[2], green[2], blue[2]],
    ]);
    const white = toXyz(definition.white);
    const s = multiply(inverse, [white[0] / white[1], 1, white[2] / white[1]]);
    if (!s.every((k) => k > 0)) {
        throw new RangeError("The white point must lie inside the triangle of the primaries");
    }
    const xyzToLinearRgb = scaleRows(inverse, [1 / s[0], 1 / s[1], 1 / s[2]]);

    return { ...definition, xyzToLinearRgb };
}

/** The sRGB transfer function (IEC 61966-2-1). Input is clamped to [0, 1]. */
export function srgbEncode(linear: number): number {
    const c = Math.min(Math.max(linear, 0), 1);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

/** The sRGB color system of computer displays and CSS: Rec. 709 primaries with a D65 white point. */
export const SRGB: ColorSystem = createColorSystem({
    red: { x: 0.64, y: 0.33 },
    green: { x: 0.3, y: 0.6 },
    blue: { x: 0.15, y: 0.06 },
    white: { x: 0.3127, y: 0.329 },
    encode: srgbEncode,
});

/**
 * How bright a rendered color is:
 * - "preserved": Y = 1 is rendered as the color system's white, so darker
 *   colors stay dark. Components outside the gamut are clipped to 0, and
 *   colors too bright to display are scaled down to fit.
 * - "normalized": scaled so its largest rgb component is 1; only hue and
 *   saturation are kept. Colors outside the gamut are desaturated by adding
 *   white until no component is negative.
 */
export type Brightness = "preserved" | "normalized";

export interface RenderOptions {
    /** Defaults to sRGB. */
    readonly colorSystem?: ColorSystem;
    /** Defaults to "preserved". */
    readonly brightness?: Brightness;
}

/**
 * Converts XYZ tristimulus values to the encoded rgb color that displays them,
 * brightened or clipped as set by `brightness`, then encoded with the color
 * system's transfer function.
 */
export function xyzToRgb(xyz: Xyz, options: RenderOptions = {}): Rgb {
    const { colorSystem = SRGB, brightness = "preserved" } = options;
    let [r, g, b] = multiply(colorSystem.xyzToLinearRgb, [xyz.x, xyz.y, xyz.z]);

    if (brightness === "preserved") {
        r = Math.max(r, 0);
        g = Math.max(g, 0);
        b = Math.max(b, 0);
    } else if (brightness === "normalized") {
        const min = Math.min(r, g, b);
        if (min < 0) {
            r -= min;
            g -= min;
            b -= min;
        }
    } else {
        throw new TypeError(`Unknown brightness: ${String(brightness)}`);
    }

    const max = Math.max(r, g, b);
    if (max > 0 && (brightness === "normalized" || max > 1)) {
        r /= max;
        g /= max;
        b /= max;
    }

    const { encode } = colorSystem;
    return { r: encode(r), g: encode(g), b: encode(b) };
}
