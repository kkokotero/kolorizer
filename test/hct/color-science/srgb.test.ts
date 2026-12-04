import {
	gammaCompressSrgbChannel,
	lightnessToLuminanceY,
	linearizeSrgbByte,
	linearizeSrgbChannel,
	luminanceYToLightness,
} from "@kolorizer/hct/color-science/srgb";
import { describe, expect, it } from "vitest";

describe("linearizeSrgbChannel", () => {
	it("maps the endpoints to zero and one", () => {
		expect(linearizeSrgbChannel(0)).toBe(0);
		expect(linearizeSrgbChannel(255)).toBe(1);
	});

	it("matches the standard transfer function at mid-gray", () => {
		expect(linearizeSrgbChannel(128)).toBeCloseTo(0.2158605, 6);
	});

	it("is monotonically increasing", () => {
		let previous = linearizeSrgbChannel(0);

		for (let channel = 1; channel <= 255; channel++) {
			const current = linearizeSrgbChannel(channel);

			expect(current).toBeGreaterThan(previous);
			previous = current;
		}
	});
});

describe("linearizeSrgbByte", () => {
	it("matches the standard channel conversion for every 8-bit value", () => {
		for (let channel = 0; channel <= 255; channel++) {
			expect(linearizeSrgbByte(channel)).toBe(linearizeSrgbChannel(channel));
		}
	});
});

describe("gammaCompressSrgbChannel", () => {
	it("maps the linear endpoints to encoded bytes", () => {
		expect(gammaCompressSrgbChannel(0)).toBe(0);
		expect(gammaCompressSrgbChannel(1)).toBe(255);
	});

	it("clamps out-of-range input", () => {
		expect(gammaCompressSrgbChannel(-1)).toBe(0);
		expect(gammaCompressSrgbChannel(2)).toBe(255);
	});

	it("encodes mid-gray correctly", () => {
		expect(gammaCompressSrgbChannel(0.5)).toBe(188);
	});

	it("round-trips every 8-bit channel", () => {
		for (let channel = 0; channel <= 255; channel++) {
			expect(gammaCompressSrgbChannel(linearizeSrgbChannel(channel))).toBe(
				channel,
			);
		}
	});
});

describe("luminanceYToLightness", () => {
	it("maps relative luminance endpoints to CIE L*", () => {
		expect(luminanceYToLightness(0)).toBe(0);
		expect(luminanceYToLightness(1)).toBe(100);
	});

	it("returns 50 for the mid-gray luminance", () => {
		expect(luminanceYToLightness(lightnessToLuminanceY(50))).toBeCloseTo(50, 9);
		expect(lightnessToLuminanceY(50)).toBeCloseTo(0.1841865, 6);
	});

	it("is the inverse of lightnessToLuminanceY", () => {
		for (let lightness = 0; lightness <= 100; lightness += 5) {
			expect(
				luminanceYToLightness(lightnessToLuminanceY(lightness)),
			).toBeCloseTo(lightness, 9);
		}
	});

	it("is monotonically increasing", () => {
		let previous = luminanceYToLightness(0);

		for (let y = 0.1; y <= 1; y += 0.1) {
			const current = luminanceYToLightness(y);

			expect(current).toBeGreaterThan(previous);
			previous = current;
		}
	});
});

describe("lightnessToLuminanceY", () => {
	it("maps CIE L* endpoints to relative luminance", () => {
		expect(lightnessToLuminanceY(0)).toBe(0);
		expect(lightnessToLuminanceY(100)).toBe(1);
	});

	it("is monotonically increasing", () => {
		let previous = lightnessToLuminanceY(0);

		for (let lightness = 5; lightness <= 100; lightness += 5) {
			const current = lightnessToLuminanceY(lightness);

			expect(current).toBeGreaterThan(previous);
			previous = current;
		}
	});
});
