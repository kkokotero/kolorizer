import {
	gammaCompressSrgbChannel,
	lightnessToLuminanceY,
	linearizeSrgbChannel,
	luminanceYToLightness,
} from "@kolorizer/hct/color-science/srgb";
import { resolveChromaAndTone } from "@kolorizer/hct/gamut/solver";
import { renderHctRgb } from "@kolorizer/hct/rendering";
import { describe, expect, it } from "vitest";

describe("renderHctRgb", () => {
	it("returns black and white at the endpoint tones", () => {
		expect(renderHctRgb(210, 20, 0)).toBe(0x000000);
		expect(renderHctRgb(210, 20, 100)).toBe(0xffffff);
	});

	it("clamps tones outside the valid range", () => {
		expect(renderHctRgb(210, 20, -5)).toBe(0x000000);
		expect(renderHctRgb(210, 20, 105)).toBe(0xffffff);
	});

	it("renders a known muted blue at tone 50", () => {
		expect(renderHctRgb(210, 20, 50)).toBe(0x5b7d83);
	});

	it("encodes the final linear buffer into packed bytes", () => {
		const buffer: [number, number, number] = [-1, -1, -1];
		const packed = renderHctRgb(210, 20, 50, undefined, buffer);

		expect(gammaCompressSrgbChannel(buffer[0])).toBe((packed >> 16) & 0xff);
		expect(gammaCompressSrgbChannel(buffer[1])).toBe((packed >> 8) & 0xff);
		expect(gammaCompressSrgbChannel(buffer[2])).toBe(packed & 0xff);
	});

	it("fills the buffer with the endpoint value", () => {
		const black: [number, number, number] = [0.5, 0.5, 0.5];
		const white: [number, number, number] = [0.5, 0.5, 0.5];

		renderHctRgb(210, 20, 0, undefined, black);
		renderHctRgb(210, 20, 100, undefined, white);

		expect(black).toEqual([0, 0, 0]);
		expect(white).toEqual([1, 1, 1]);
	});

	it("reuses a precomputed lightness for in-gamut colors", () => {
		const hue = 210;
		const chroma = 20;
		const tone = 50;
		const buffer: [number, number, number] = [0, 0, 0];

		const direct = renderHctRgb(hue, chroma, tone);
		const resolved = resolveChromaAndTone(
			hue,
			chroma,
			lightnessToLuminanceY(tone),
			buffer,
		);

		expect(resolved.rgbValue).toBeUndefined();
		expect(renderHctRgb(hue, resolved.chroma, tone, resolved.lightnessJ)).toBe(
			direct,
		);
	});

	it("matches the solver result for out-of-gamut colors", () => {
		const targetY = 0.5;
		const tone = luminanceYToLightness(targetY);
		const buffer: [number, number, number] = [0, 0, 0];
		const resolved = resolveChromaAndTone(210, 100, targetY, buffer);

		expect(resolved.rgbValue).toBeDefined();
		expect(renderHctRgb(210, 100, tone)).toBe(resolved.rgbValue);
	});

	it("keeps the rendered tone on the gamut boundary for out-of-gamut input", () => {
		const targetY = 0.5;
		const tone = luminanceYToLightness(targetY);
		const packed = renderHctRgb(210, 100, tone);
		const red = ((packed >> 16) & 0xff) / 255;
		const green = ((packed >> 8) & 0xff) / 255;
		const blue = (packed & 0xff) / 255;

		const luminance =
			0.2126 * linearizeSrgbChannel(red * 255) +
			0.7152 * linearizeSrgbChannel(green * 255) +
			0.0722 * linearizeSrgbChannel(blue * 255);

		expect(luminance).toBeCloseTo(targetY, 2);
	});
});
