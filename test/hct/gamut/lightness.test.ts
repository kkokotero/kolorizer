import { createCam16HueFactors } from "@kolorizer/hct/color-science/cam16";
import {
	fitLightnessForY,
	isBufferInGamut,
} from "@kolorizer/hct/gamut/lightness";
import { describe, expect, it } from "vitest";

const luminanceOf = (buffer: [number, number, number]): number =>
	0.2126 * buffer[0] + 0.7152 * buffer[1] + 0.0722 * buffer[2];

describe("isBufferInGamut", () => {
	it("accepts colors inside the unit cube", () => {
		expect(isBufferInGamut([0, 0, 0])).toBe(true);
		expect(isBufferInGamut([1, 1, 1])).toBe(true);
		expect(isBufferInGamut([0.25, 0.5, 0.75])).toBe(true);
	});

	it("tolerates small floating-point overshoot above one", () => {
		expect(isBufferInGamut([1.00005, 0.5, 0.5])).toBe(true);
	});

	it("rejects channels outside the tolerated bounds", () => {
		expect(isBufferInGamut([1.0002, 0.5, 0.5])).toBe(false);
		expect(isBufferInGamut([-0.0001, 0.5, 0.5])).toBe(false);
		expect(isBufferInGamut([0.5, 1.1, 0.5])).toBe(false);
	});
});

describe("fitLightnessForY", () => {
	it.each([
		{ hue: 210, chroma: 0, targetY: 0.1841865 },
		{ hue: 210, chroma: 20, targetY: 0.2 },
		{ hue: 0, chroma: 100, targetY: 0.1841865 },
		{ hue: 120, chroma: 40, targetY: 0.6 },
	])(
		"matches luminance $targetY for hue $hue and chroma $chroma",
		({ hue, chroma, targetY }) => {
			const buffer: [number, number, number] = [0, 0, 0];

			const lightnessJ = fitLightnessForY(hue, chroma, targetY, buffer);

			expect(lightnessJ).toBeGreaterThanOrEqual(0);
			expect(lightnessJ).toBeLessThanOrEqual(100);
			expect(luminanceOf(buffer)).toBeCloseTo(targetY, 5);
		},
	);

	it("uses precomputed hue factors without changing the result", () => {
		const first: [number, number, number] = [0, 0, 0];
		const second: [number, number, number] = [0, 0, 0];

		const withDefault = fitLightnessForY(210, 20, 0.2, first);
		const withFactors = fitLightnessForY(
			210,
			20,
			0.2,
			second,
			createCam16HueFactors(210),
		);

		expect(withFactors).toBeCloseTo(withDefault, 10);
		expect(second).toEqual(first);
	});

	it("honors a zero iteration budget while still filling the buffer", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const lightnessJ = fitLightnessForY(
			210,
			20,
			0.2,
			buffer,
			createCam16HueFactors(210),
			0,
		);

		expect(lightnessJ).toBeCloseTo(Math.sqrt(0.2 * 100) * 11, 10);
		expect(buffer.every((channel) => Number.isFinite(channel))).toBe(true);
		expect(luminanceOf(buffer)).toBeGreaterThan(0);
	});
});
