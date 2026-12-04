import {
	DEG_TO_RAD,
	M16_INVERSE_MATRIX,
	M16_MATRIX,
	multiplyMatrices,
	multiplyMatrixVector,
	SRGB_TO_CONE_MATRIX,
	SRGB_TO_XYZ_MATRIX,
	XYZ_TO_SRGB_MATRIX,
} from "@kolorizer/hct/color-science/matrix";
import type { Matrix3x3, RGBTuple } from "@kolorizer/hct/color-science/types";
import { describe, expect, it } from "vitest";

const IDENTITY: Matrix3x3 = [
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1],
];

describe("multiplyMatrixVector", () => {
	it("returns the vector unchanged for the identity matrix", () => {
		expect(multiplyMatrixVector(IDENTITY, [0.25, 0.5, 0.75])).toEqual([
			0.25, 0.5, 0.75,
		]);
	});

	it("computes one dot product per output channel", () => {
		expect(multiplyMatrixVector(SRGB_TO_XYZ_MATRIX, [1, 0, 0])).toEqual([
			0.41233895, 0.2126, 0.01932141,
		]);
	});
});

describe("multiplyMatrices", () => {
	it("is neutral on both sides", () => {
		expect(multiplyMatrices(IDENTITY, SRGB_TO_XYZ_MATRIX)).toEqual(
			SRGB_TO_XYZ_MATRIX,
		);
		expect(multiplyMatrices(SRGB_TO_XYZ_MATRIX, IDENTITY)).toEqual(
			SRGB_TO_XYZ_MATRIX,
		);
	});

	it("composes transforms in application order", () => {
		const composed = multiplyMatrices(SRGB_TO_XYZ_MATRIX, XYZ_TO_SRGB_MATRIX);
		const vector: RGBTuple = [0.2, 0.4, 0.6];

		const sequential = multiplyMatrixVector(
			SRGB_TO_XYZ_MATRIX,
			multiplyMatrixVector(XYZ_TO_SRGB_MATRIX, vector),
		);
		const combined = multiplyMatrixVector(composed, vector);

		for (let index = 0; index < 3; index++) {
			expect(combined[index]).toBeCloseTo(sequential[index]!, 10);
		}
	});

	it("returns close to the identity for inverse color matrices", () => {
		const products = [
			multiplyMatrices(SRGB_TO_XYZ_MATRIX, XYZ_TO_SRGB_MATRIX),
			multiplyMatrices(XYZ_TO_SRGB_MATRIX, SRGB_TO_XYZ_MATRIX),
			multiplyMatrices(M16_MATRIX, M16_INVERSE_MATRIX),
		];

		for (const product of products) {
			for (let row = 0; row < 3; row++) {
				for (let column = 0; column < 3; column++) {
					const difference = Math.abs(
						product[row]![column]! - IDENTITY[row]![column]!,
					);

					expect(difference).toBeLessThan(1e-8);
				}
			}
		}
	});
});

describe("precomputed matrices", () => {
	it("composes the sRGB-to-XYZ and XYZ-to-CAM16 transforms", () => {
		expect(SRGB_TO_CONE_MATRIX).toEqual(
			multiplyMatrices(M16_MATRIX, SRGB_TO_XYZ_MATRIX),
		);
	});

	it("uses the standard degree-to-radian factor", () => {
		expect(DEG_TO_RAD).toBeCloseTo(Math.PI / 180, 15);
	});
});
