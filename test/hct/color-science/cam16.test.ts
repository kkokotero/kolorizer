import {
	cam16HueFromLinear,
	createCam16HueFactors,
	forwardCam16,
	forwardCam16Linear,
	inverseCam16ToBuffer,
} from "@kolorizer/hct/color-science/cam16";
import { DEG_TO_RAD } from "@kolorizer/hct/color-science/matrix";
import { linearizeSrgbByte } from "@kolorizer/hct/color-science/srgb";
import { CAM16_VIEWING_CONDITIONS } from "@kolorizer/hct/color-science/viewing-conditions";
import { describe, expect, it } from "vitest";

describe("forwardCam16", () => {
	it.each([
		{ red: 255, green: 0, blue: 0, hue: 27.4082, chroma: 113.3579 },
		{ red: 0, green: 255, blue: 0, hue: 142.1399, chroma: 108.4101 },
		{ red: 0, green: 0, blue: 255, hue: 282.7882, chroma: 87.2307 },
	])(
		"matches the reference hue and chroma for rgb($red, $green, $blue)",
		({ red, green, blue, hue, chroma }) => {
			const [actualHue, actualChroma] = forwardCam16(red, green, blue);

			expect(actualHue).toBeCloseTo(hue, 3);
			expect(actualChroma).toBeCloseTo(chroma, 3);
		},
	);

	it("returns zero hue and chroma for black", () => {
		expect(forwardCam16(0, 0, 0)).toEqual([0, 0]);
	});

	it("treats white and gray as nearly achromatic", () => {
		for (const value of [128, 200, 255]) {
			const [hue, chroma] = forwardCam16(value, value, value);

			expect(chroma).toBeLessThan(3);
			expect(hue).toBeGreaterThanOrEqual(0);
			expect(hue).toBeLessThan(360);
		}
	});

	it("matches the linear-light transform after decoding the bytes", () => {
		const [hue, chroma] = forwardCam16(51, 102, 153);
		const [linearHue, linearChroma] = forwardCam16Linear(
			linearizeSrgbByte(51),
			linearizeSrgbByte(102),
			linearizeSrgbByte(153),
		);

		expect(linearHue).toBeCloseTo(hue, 10);
		expect(linearChroma).toBeCloseTo(chroma, 10);
	});
});

describe("cam16HueFromLinear", () => {
	it("matches the hue returned by the full forward transform", () => {
		const samples = [
			[0.1, 0.2, 0.3],
			[0.8, 0.1, 0.05],
			[0.05, 0.7, 0.2],
			[1, 1, 1],
		];

		for (const [red, green, blue] of samples) {
			const [hue] = forwardCam16Linear(red!, green!, blue!);

			expect(cam16HueFromLinear(red!, green!, blue!)).toBeCloseTo(hue, 10);
		}
	});

	it("normalizes hues to [0, 360)", () => {
		for (const [red, green, blue] of [
			[0, 0, 1],
			[0, 1, 0],
			[1, 0, 0],
			[0.3, 0.3, 0.3],
		]) {
			const hue = cam16HueFromLinear(red!, green!, blue!);

			expect(hue).toBeGreaterThanOrEqual(0);
			expect(hue).toBeLessThan(360);
		}
	});
});

describe("createCam16HueFactors", () => {
	it("precomputes the trigonometric terms for a hue", () => {
		const hue = 200;
		const radians = hue * DEG_TO_RAD;
		const factors = createCam16HueFactors(hue);

		expect(factors.sinHue).toBeCloseTo(Math.sin(radians), 12);
		expect(factors.cosHue).toBeCloseTo(Math.cos(radians), 12);

		const eccentricity = 0.25 * (Math.cos(radians + 2) + 3.8);
		expect(factors.p1).toBeCloseTo(
			eccentricity * CAM16_VIEWING_CONDITIONS.constantP1,
			9,
		);
	});
});

describe("inverseCam16ToBuffer", () => {
	it.each([
		{ lightness: 50, chroma: 30, hue: 200 },
		{ lightness: 80, chroma: 20, hue: 300 },
		{ lightness: 35, chroma: 15, hue: 40 },
	])(
		"round-trips J=$lightness C=$chroma h=$hue",
		({ lightness, chroma, hue }) => {
			const buffer: [number, number, number] = [0, 0, 0];

			inverseCam16ToBuffer(lightness, chroma, hue, buffer);

			const [actualHue, actualChroma] = forwardCam16Linear(
				buffer[0],
				buffer[1],
				buffer[2],
			);

			expect(actualHue).toBeCloseTo(hue, 4);
			expect(actualChroma).toBeCloseTo(chroma, 4);
		},
	);

	it("produces finite channels for a neutral color", () => {
		const buffer: [number, number, number] = [0, 0, 0];

		inverseCam16ToBuffer(60, 0, 0, buffer);

		for (const channel of buffer) {
			expect(Number.isFinite(channel)).toBe(true);
		}
	});
});
