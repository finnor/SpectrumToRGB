/** An rgb color with components in [0, 1]. */
export interface Rgb {
    readonly r: number;
    readonly g: number;
    readonly b: number;
}

const to8Bit = (c: number): number => Math.round(Math.min(Math.max(c, 0), 1) * 255);

/** Scales an rgb color's components to integers in [0, 255]. */
export function rgbTo8Bit({ r, g, b }: Rgb): Rgb {
    return { r: to8Bit(r), g: to8Bit(g), b: to8Bit(b) };
}

/** Formats an rgb color as a CSS hex string, e.g. "#ff8000". */
export function rgbToHex(rgb: Rgb): string {
    const { r, g, b } = rgbTo8Bit(rgb);
    return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}
