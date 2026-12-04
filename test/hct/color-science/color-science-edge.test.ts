import {
	cam16HueFromLinear,
	createCam16HueFactors,
	forwardCam16Linear,
	inverseCam16ToBuffer,
} from "@kolorizer/hct/color-science/cam16";
import {
	M16_MATRIX,
	multiplyMatrices,
	multiplyMatrixVector,
} from "@kolorizer/hct/color-science/matrix";
import {
	gammaCompressSrgbChannel,
	linearizeSrgbChannel,
} from "@kolorizer/hct/color-science/srgb";
import type { Matrix3x3 } from "@kolorizer/hct/color-science/types";
import { CAM16_VIEWING_CONDITIONS } from "@kolorizer/hct/color-science/viewing-conditions";
import { inverseConeResponse } from "@kolorizer/internal/core/hct/cam16";
import { describe, expect, it } from "vitest";

const ZERO_MATRIX: Matrix3x3 = [
	[0, 0, 0],
	[0, 0, 0],
	[0, 0, 0],
];

describe("CAM16 response edge cases", () => {
	it("keeps the nonlinear response signed", () => {
		const { nonlinearResponse } = CAM16_VIEWING_CONDITIONS;

		expect(nonlinearResponse(0)).toBeCloseTo(0, 12);
		expect(nonlinearResponse(-50)).toBeCloseTo(-nonlinearResponse(50), 12);
		expect(inverseConeResponse(-50)).toBeCloseTo(-inverseConeResponse(50), 12);
	});

	it("reuses cached hue factors in the inverse transform", () => {
		const direct: [number, number, number] = [0, 0, 0];
		const cached: [number, number, number] = [0, 0, 0];

		inverseCam16ToBuffer(55, 30, 210, direct);
		inverseCam16ToBuffer(55, 30, 210, cached, createCam16HueFactors(210));

		expect(cached).toEqual(direct);
	});

	it("keeps the inverse transform finite at zero lightness", () => {
		const buffer: [number, number, number] = [1, 1, 1];

		inverseCam16ToBuffer(0, 100, 210, buffer);

		expect(buffer.every((channel) => Number.isFinite(channel))).toBe(true);
	});

	it("returns finite coordinates for out-of-gamut linear input", () => {
		const [hue, chroma] = forwardCam16Linear(-0.1, 0.5, 1.2);

		expect(Number.isFinite(hue)).toBe(true);
		expect(Number.isFinite(chroma)).toBe(true);
		expect(cam16HueFromLinear(-0.1, 0.5, 1.2)).toBeCloseTo(hue, 10);
	});

	it("derives viewing constants inside their expected ranges", () => {
		const conditions = CAM16_VIEWING_CONDITIONS;

		expect(conditions.whitePointY).toBeGreaterThan(0);
		expect(conditions.whitePointY).toBeLessThan(1);
		expect(conditions.degreeOfAdaptationD).toBeGreaterThan(0);
		expect(conditions.degreeOfAdaptationD).toBeLessThan(1);
		expect(conditions.adaptingLuminance).toBeCloseTo(
			(200 / Math.PI) * conditions.whitePointY,
			12,
		);
	});
});

describe("sRGB transfer edge cases", () => {
	it("switches branches at the documented linear threshold", () => {
		const toe = linearizeSrgbChannel(10);
		const powerCurve = linearizeSrgbChannel(11);

		expect(toe).toBeCloseTo(10 / 255 / 12.92, 12);
		expect(powerCurve).toBeGreaterThan(toe);
		expect(gammaCompressSrgbChannel(toe)).toBe(10);
		expect(gammaCompressSrgbChannel(powerCurve)).toBe(11);
	});
});

describe("matrix arithmetic edge cases", () => {
	it("annihilates a vector and a matrix with a zero matrix", () => {
		expect(multiplyMatrixVector(ZERO_MATRIX, [1, 2, 3])).toEqual([0, 0, 0]);
		expect(multiplyMatrices(ZERO_MATRIX, M16_MATRIX)).toEqual(ZERO_MATRIX);
		expect(multiplyMatrices(M16_MATRIX, ZERO_MATRIX)).toEqual(ZERO_MATRIX);
	});
});
