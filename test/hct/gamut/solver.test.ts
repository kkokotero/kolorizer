import { forwardCam16Linear } from "@kolorizer/hct/color-science/cam16";
import { gammaCompressSrgbChannel } from "@kolorizer/hct/color-science/srgb";
import { solveGamutBoundary } from "@kolorizer/hct/gamut/geometry";
import { isBufferInGamut } from "@kolorizer/hct/gamut/lightness";
import { resolveChromaAndTone } from "@kolorizer/hct/gamut/solver";
import { describe, expect, it } from "vitest";

const angularDistanceDegrees = (a: number, b: number): number => {
	const difference = Math.abs(a - b) % 360;
	return Math.min(difference, 360 - difference);
};

const packBuffer = (buffer: [number, number, number]): number => {
	const red = gammaCompressSrgbChannel(buffer[0]);
	const green = gammaCompressSrgbChannel(buffer[1]);
	const blue = gammaCompressSrgbChannel(buffer[2]);

	return (red << 16) | (green << 8) | blue;
};

describe("solveGamutBoundary", () => {
	it.each([0, 120, 240])("finds an in-gamut boundary for hue %i", (hue) => {
		const buffer: [number, number, number] = [0, 0, 0];
		const chroma = solveGamutBoundary(hue, 0.5, buffer);

		expect(chroma).toBeDefined();
		expect(chroma).toBeGreaterThan(0);
		expect(isBufferInGamut(buffer)).toBe(true);

		const [boundaryHue, boundaryChroma] = forwardCam16Linear(
			buffer[0],
			buffer[1],
			buffer[2],
		);

		expect(boundaryChroma).toBeCloseTo(chroma!, 10);
		expect(angularDistanceDegrees(boundaryHue, hue)).toBeLessThan(0.25);
	});

	it("throws when the luminance plane misses the gamut", () => {
		const buffer: [number, number, number] = [0, 0, 0];

		expect(() => solveGamutBoundary(0, 1.5, buffer)).toThrow(
			"Unable to find the sRGB gamut boundary at the target tone.",
		);
	});
});

describe("resolveChromaAndTone", () => {
	it("returns a neutral gray for near-zero chroma", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(120, 0, 0.1841865, buffer);

		expect(resolved.chroma).toBe(0);
		expect(resolved.lightnessJ).toBeCloseTo(47.20865, 3);
		expect(resolved.rgbValue).toBe(0x777777);
	});

	it("treats negative chroma as neutral", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(120, -10, 0.1841865, buffer);

		expect(resolved.chroma).toBe(0);
		expect(resolved.rgbValue).toBe(0x777777);
	});

	it("keeps chroma that already fits in the gamut", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(210, 10, 0.2, buffer);

		expect(resolved.chroma).toBe(10);
		expect(resolved.lightnessJ).toBeCloseTo(41.5091, 3);
		expect(resolved.rgbValue).toBeUndefined();
		expect(isBufferInGamut(buffer)).toBe(true);
	});

	it("reduces chroma that falls outside the gamut", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(210, 100, 0.5, buffer);

		expect(resolved.chroma).toBeCloseTo(52.5588, 3);
		expect(resolved.chroma).toBeLessThan(100);
		expect(resolved.lightnessJ).toBeCloseTo(64.2929, 3);
		expect(resolved.rgbValue).toBe(0x00cee5);
		expect(isBufferInGamut(buffer)).toBe(true);
	});

	it("packs the solved boundary into the returned RGB value", () => {
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(210, 100, 0.5, buffer);

		expect(resolved.rgbValue).toBe(packBuffer(buffer));
	});
});
