import { rgbTo8Bit, rgbToHex } from "../src";

test("rgbTo8Bit scales, rounds and clamps components", () => {
    expect(rgbTo8Bit({ r: 1, g: 0.5, b: 0 })).toEqual({ r: 255, g: 128, b: 0 });
    expect(rgbTo8Bit({ r: 1.5, g: -0.2, b: 0.001 })).toEqual({ r: 255, g: 0, b: 0 });
});

test("rgbToHex formats a zero-padded hex string", () => {
    expect(rgbToHex({ r: 1, g: 0.5, b: 0 })).toBe("#ff8000");
    expect(rgbToHex({ r: 0, g: 0, b: 0.02 })).toBe("#000005");
});
