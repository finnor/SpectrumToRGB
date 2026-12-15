/*
    SpectrumToRGB
    Adrian Flannery
    https://github.com/finnor/SpectrumToRGB
*/

export {
    spectrumToRgb,
    spectrumToXyz,
    type ConversionOptions,
    type Spectrum,
    type SpectrumOptions,
    type SpectrumPoint,
    type SpectrumType,
} from "./spectrum";
export {
    SRGB,
    createColorSystem,
    srgbEncode,
    xyzToRgb,
    type Brightness,
    type Chromaticity,
    type ColorSystem,
    type ColorSystemDefinition,
    type RenderOptions,
    type TransferFunction,
    type Xyz,
} from "./colorSystem";
export { rgbTo8Bit, rgbToHex, type Rgb } from "./rgb";
export { illuminantD65 } from "./illuminants";
export { tabulated, type SpectralFunction } from "./tabulated";
export type { Matrix3, Vector3 } from "./matrix";
