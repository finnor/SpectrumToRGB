export type Vector3 = readonly [number, number, number];

/** A 3×3 matrix, stored as rows. */
export type Matrix3 = readonly [Vector3, Vector3, Vector3];

export function multiply(m: Matrix3, v: Vector3): Vector3 {
    return [
        m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
        m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
        m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
    ];
}

export function invert(m: Matrix3): Matrix3 {
    const [[a, b, c], [d, e, f], [g, h, i]] = m;
    const A = e * i - f * h;
    const B = f * g - d * i;
    const C = d * h - e * g;
    const det = a * A + b * B + c * C;
    const size = Math.max(...m.flat().map(Math.abs));
    if (!(Math.abs(det) > 1e-12 * size ** 3)) {
        throw new RangeError("Matrix is not invertible");
    }
    return [
        [A / det, (c * h - b * i) / det, (b * f - c * e) / det],
        [B / det, (a * i - c * g) / det, (c * d - a * f) / det],
        [C / det, (b * g - a * h) / det, (a * e - b * d) / det],
    ];
}

/** Returns diag(s)·m: the matrix m with row i multiplied by s[i]. */
export function scaleRows(m: Matrix3, s: Vector3): Matrix3 {
    const scale = (row: Vector3, k: number): Vector3 => [row[0] * k, row[1] * k, row[2] * k];
    return [scale(m[0], s[0]), scale(m[1], s[1]), scale(m[2], s[2])];
}
