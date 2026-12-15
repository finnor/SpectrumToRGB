import { xyzToRgb, type RenderOptions, type Xyz } from "./colorSystem";
import { CIE1931_X, CIE1931_Y, CIE1931_Z } from "./data/cie1931";
import { illuminantD65 } from "./illuminants";
import type { Rgb } from "./rgb";
import { tabulated, type SpectralFunction } from "./tabulated";

/** A measurement at a single wavelength: [wavelength in nm, value]. */
export type SpectrumPoint = readonly [wavelength: number, value: number];

/** A spectrum, as measurements at any wavelengths in any order. */
export type Spectrum = readonly SpectrumPoint[];

/**
 * What a spectrum's values measure:
 * - "reflectance": the fraction of the illuminant's light reflected (or
 *   transmitted), where 1 is a perfect white reflector
 * - "absorbance": decadic absorbance A, so the fraction of light transmitted
 *   is 10^-A (the Beer–Lambert law)
 * - "emission": the power of emitted light; the illuminant is not used
 */
export type SpectrumType = "reflectance" | "absorbance" | "emission";

export interface SpectrumOptions {
    /** Defaults to "reflectance". */
    readonly type?: SpectrumType;
    /** Light that a reflectance or absorbance spectrum is viewed under. Defaults to D65. */
    readonly illuminant?: SpectralFunction;
    /**
     * Multiplies absorbance values, e.g. to model a different concentration or
     * path length than the one measured. Defaults to 1.
     */
    readonly absorbanceScale?: number;
}

/**
 * Options for spectrumToRgb. Preserved brightness needs a reference white, so
 * it is only available for reflectance and absorbance spectra. Brightness
 * defaults to "preserved" for those, and to "normalized" for emission spectra.
 */
export interface ConversionOptions extends SpectrumOptions, RenderOptions {}

const xBar = tabulated(380, 1, CIE1931_X);
const yBar = tabulated(380, 1, CIE1931_Y);
const zBar = tabulated(380, 1, CIE1931_Z);

/** Validates a spectrum and returns it sorted by wavelength, copying it only if needed. */
function sortByWavelength(spectrum: Spectrum): Spectrum {
    let sorted = true;
    for (let i = 0; i < spectrum.length; i++) {
        const [wavelength, value] = spectrum[i];
        if (!Number.isFinite(wavelength) || !Number.isFinite(value)) {
            throw new TypeError(`Spectrum point ${i} is not a pair of finite numbers`);
        }
        if (i > 0 && wavelength < spectrum[i - 1][0]) {
            sorted = false;
        }
    }
    return sorted ? spectrum : [...spectrum].sort((a, b) => a[0] - b[0]);
}

/** Returns a function giving the power of light reaching the eye from a spectrum point. */
function lightPower(type: SpectrumType, illuminant: SpectralFunction, absorbanceScale: number) {
    switch (type) {
        case "emission":
            return ([, value]: SpectrumPoint) => value;
        case "reflectance":
            return ([wavelength, value]: SpectrumPoint) => value * illuminant(wavelength);
        case "absorbance":
            if (!Number.isFinite(absorbanceScale)) {
                throw new RangeError("absorbanceScale must be a finite number");
            }
            return ([wavelength, value]: SpectrumPoint) =>
                10 ** (-value * absorbanceScale) * illuminant(wavelength);
        default:
            throw new TypeError(`Unknown spectrum type: ${String(type)}`);
    }
}

/**
 * Converts a spectrum to CIE XYZ tristimulus values using the CIE 1931 2°
 * standard observer, integrating over wavelength with the trapezoidal rule.
 * Wavelengths outside 380–780 nm contribute nothing.
 *
 * For reflectance and absorbance spectra, the values are relative to a perfect
 * white reflector measured at the same wavelengths, which has Y = 1. For
 * emission spectra, they are the unscaled integrals of power × x̄, ȳ and z̄.
 */
export function spectrumToXyz(spectrum: Spectrum, options: SpectrumOptions = {}): Xyz {
    const { type = "reflectance", illuminant = illuminantD65, absorbanceScale = 1 } = options;
    const points = sortByWavelength(spectrum);
    const power = lightPower(type, illuminant, absorbanceScale);

    let X = 0;
    let Y = 0;
    let Z = 0;
    let whiteY = 0;
    let previous = { wavelength: 0, x: 0, y: 0, z: 0, whiteY: 0 };

    for (let i = 0; i < points.length; i++) {
        const wavelength = points[i][0];
        const p = power(points[i]);
        const ybar = yBar(wavelength);
        const current = {
            wavelength,
            x: p * xBar(wavelength),
            y: p * ybar,
            z: p * zBar(wavelength),
            whiteY: type === "emission" ? 0 : illuminant(wavelength) * ybar,
        };

        if (i > 0) {
            const halfWidth = (wavelength - previous.wavelength) / 2;
            X += (current.x + previous.x) * halfWidth;
            Y += (current.y + previous.y) * halfWidth;
            Z += (current.z + previous.z) * halfWidth;
            whiteY += (current.whiteY + previous.whiteY) * halfWidth;
        }
        previous = current;
    }

    if (type === "emission") {
        return { x: X, y: Y, z: Z };
    }
    return whiteY > 0 ? { x: X / whiteY, y: Y / whiteY, z: Z / whiteY } : { x: 0, y: 0, z: 0 };
}

/** Converts a spectrum to the encoded rgb color that displays it (sRGB by default). */
export function spectrumToRgb(spectrum: Spectrum, options: ConversionOptions = {}): Rgb {
    const isEmission = options.type === "emission";
    const { brightness = isEmission ? "normalized" : "preserved" } = options;
    if (brightness === "preserved" && isEmission) {
        throw new RangeError("Preserved brightness is not available for emission spectra");
    }
    return xyzToRgb(spectrumToXyz(spectrum, options), { ...options, brightness });
}
