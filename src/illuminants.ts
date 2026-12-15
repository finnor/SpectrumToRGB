import { D65 } from "./data/d65";
import { tabulated, type SpectralFunction } from "./tabulated";

/** CIE standard illuminant D65 (average daylight), defined from 380 nm to 780 nm. */
export const illuminantD65: SpectralFunction = tabulated(380, 1, D65);
