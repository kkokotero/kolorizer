import { gammaCompressSrgbChannel } from "@kolorizer/hct/color-science/srgb";
import {
	findBoundarySegment,
	getLuminancePlaneVertices,
} from "@kolorizer/hct/gamut/boundary-segment";
import {
	fitLightnessForY,
	isBufferInGamut,
} from "@kolorizer/hct/gamut/lightness";
import { resolveChromaAndTone } from "@kolorizer/hct/gamut/solver";
import { refineToEncodedBoundary } from "@kolorizer/hct/gamut/srgb-boundary";
import { describe, expect, it } from "vitest";

const luminanceOf = (buffer: [number, number, number]): number =>
	0.2126 * buffer[0] + 0.7152 * buffer[1] + 0.0722 * buffer[2];

const packBuffer = (buffer: [number, number, number]): number => {
	const red = gammaCompressSrgbChannel(buffer[0]);
	const green = gammaCompressSrgbChannel(buffer[1]);
	const blue = gammaCompressSrgbChannel(buffer[2]);

	return (red << 16) | (green << 8) | blue;
};

describe("gamut geometry edge cases", () => {
	it.each([0.001, 0.1, 0.9, 0.999])(
		"builds valid polygon vertices at luminance %f",
		(targetY) => {
			const vertices = getLuminancePlaneVertices(targetY);

			expect(vertices.length).toBeGreaterThanOrEqual(3);
			for (const vertex of vertices) {
				expect(luminanceOf(vertex.rgb)).toBeCloseTo(targetY, 10);
				for (const channel of vertex.rgb) {
					expect(channel).toBeGreaterThanOrEqual(0);
					expect(channel).toBeLessThanOrEqual(1);
				}
			}
		},
	);

	it.each([0, 1])("handles the degenerate luminance plane at %f", (targetY) => {
		const vertices = getLuminancePlaneVertices(targetY);
		const segment = findBoundarySegment(vertices, 0.5);
		const boundary = refineToEncodedBoundary(segment, 0.5);

		expect(boundary.every((channel) => Number.isFinite(channel))).toBe(true);
		expect(boundary.every((channel) => channel >= 0 && channel <= 1)).toBe(
			true,
		);
	});
});

describe("lightness fitting edge cases", () => {
	it("fits the black luminance endpoint", () => {
		const buffer: [number, number, number] = [0, 0, 0];

		expect(fitLightnessForY(210, 20, 0, buffer)).toBe(0);
		expect(buffer).toEqual([0, 0, 0]);
	});

	it("fits a lightness near white at the maximum luminance", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const lightness = fitLightnessForY(210, 20, 1, buffer);

		expect(lightness).toBeGreaterThan(99);
		expect(lightness).toBeLessThanOrEqual(100);
		expect(buffer.every((channel) => Number.isFinite(channel))).toBe(true);
	});

	it("stays finite when the requested chroma cannot be rendered", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const lightness = fitLightnessForY(210, 1e6, 0.5, buffer);

		expect(Number.isFinite(lightness)).toBe(true);
		expect(lightness).toBeGreaterThanOrEqual(0);
		expect(lightness).toBeLessThanOrEqual(100);
		expect(buffer.every((channel) => Number.isFinite(channel))).toBe(true);
	});
});

describe("chroma and tone solver edge cases", () => {
	it.each([0.2, 0.5, 0.8])(
		"reduces extreme chroma at luminance %f without leaving the gamut",
		(targetY) => {
			const buffer: [number, number, number] = [0, 0, 0];
			const resolved = resolveChromaAndTone(210, 100, targetY, buffer);

			expect(resolved.chroma).toBeGreaterThan(0);
			expect(resolved.chroma).toBeLessThanOrEqual(100);
			expect(resolved.rgbValue).toBeDefined();
			expect(resolved.rgbValue).toBe(packBuffer(buffer));
			expect(isBufferInGamut(buffer)).toBe(true);
			expect(luminanceOf(buffer)).toBeCloseTo(targetY, 2);
		},
	);

	it("renders achromatic endpoints without allocating an RGB value", () => {
		const buffer: [number, number, number] = [1, 1, 1];

		expect(resolveChromaAndTone(0, 0, 0, buffer).rgbValue).toBe(0x000000);
		expect(resolveChromaAndTone(120, -10, 1, buffer).rgbValue).toBe(0xffffff);
	});

	it("treats negative chroma as neutral at a mid tone", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(120, -10, 0.1841865, buffer);

		expect(resolved.chroma).toBe(0);
		expect(resolved.rgbValue).toBe(0x777777);
	});
});
