/** A quantity that varies with wavelength, given in nanometres. */
export type SpectralFunction = (wavelength: number) => number;

/**
 * Creates a spectral function from values tabulated at evenly spaced
 * wavelengths. Values are interpolated linearly between tabulated wavelengths
 * and are 0 outside the tabulated range.
 *
 * @param start wavelength of the first value, in nm
 * @param step spacing between tabulated wavelengths, in nm
 * @param values the tabulated values
 */
export function tabulated(
    start: number,
    step: number,
    values: readonly number[],
): SpectralFunction {
    if (values.length < 2) {
        throw new RangeError("A tabulated function needs at least two values");
    }
    if (!(step > 0)) {
        throw new RangeError("The wavelength step must be positive");
    }

    const last = values.length - 1;
    return (wavelength) => {
        const position = (wavelength - start) / step;
        if (!(position >= 0 && position <= last)) {
            return 0;
        }
        const i = Math.min(Math.floor(position), last - 1);
        return values[i] + (values[i + 1] - values[i]) * (position - i);
    };
}
