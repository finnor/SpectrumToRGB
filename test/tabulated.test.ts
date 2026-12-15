import { tabulated } from "../src";

describe("tabulated", () => {
    const f = tabulated(400, 10, [1, 3, 2]);

    test("returns tabulated values at tabulated wavelengths", () => {
        expect([f(400), f(410), f(420)]).toEqual([1, 3, 2]);
    });

    test("interpolates linearly between tabulated wavelengths", () => {
        expect(f(402.5)).toBeCloseTo(1.5, 12);
        expect(f(415)).toBeCloseTo(2.5, 12);
    });

    test("is 0 outside the tabulated range", () => {
        expect([f(399.9), f(420.1), f(NaN)]).toEqual([0, 0, 0]);
    });

    test("rejects tables it cannot interpolate", () => {
        expect(() => tabulated(400, 10, [1])).toThrow(RangeError);
        expect(() => tabulated(400, 0, [1, 2])).toThrow(RangeError);
    });
});
