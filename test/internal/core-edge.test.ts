import { Hct } from "@kolorizer/hct";
import {
	asHct,
	argbFromColor,
	flattenRgb,
	toHex,
	WHITE_RGB,
} from "@kolorizer/internal/color";
import {
	alphaFromArgb,
	argbFromHex,
	argbFromRgb,
	blueFromArgb,
	clamp,
	flattenArgb,
	greenFromArgb,
	hexFromArgb,
	hexaFromArgb,
	OPAQUE_BLACK,
	OPAQUE_WHITE,
	redFromArgb,
	relativeLuminanceFromArgb,
} from "@kolorizer/internal/core/channels";
import { toneForContrast } from "@kolorizer/internal/core/contrast";
import {
	fitLightnessForY as fitCoreLightnessForY,
	hueFactors,
	isInGamut,
} from "@kolorizer/internal/core/hct/cam16";
import {
	decodeHctFromArgb,
	encodeHctDetailed,
	hctChromaFromArgb,
	hctHueFromArgb,
	hctToneFromArgb,
} from "@kolorizer/internal/core/hct/codec";
import {
	solveHct,
	solveHctToArgb,
} from "@kolorizer/internal/core/hct/material-solver";
import { renderHctDetailed } from "@kolorizer/internal/core/hct/rendering";
import { Layer, Preference, Strength } from "@kolorizer/internal/enums";
import {
	toLayer,
	type LayerInput,
	type PreferenceInput,
	type StrengthInput,
	toPreference,
	toStrength,
} from "@kolorizer/internal/options";
import { describe, expect, it } from "vitest";

describe("packed channel helpers", () => {
	it("clamps values to an inclusive interval", () => {
		expect(clamp(5, 0, 10)).toBe(5);
		expect(clamp(-1, 0, 10)).toBe(0);
		expect(clamp(11, 0, 10)).toBe(10);
	});

	it("rounds and clamps channels and alpha when packing", () => {
		expect(argbFromRgb(255.6, -1, 300, 2) >>> 0).toBe(0xffff00ff);
		expect(argbFromRgb(0, 0, 0, -1)).toBe(0);
	});

	it("extracts every byte of a packed color", () => {
		const argb = 0x80445566;

		expect(redFromArgb(argb)).toBe(68);
		expect(greenFromArgb(argb)).toBe(85);
		expect(blueFromArgb(argb)).toBe(102);
		expect(alphaFromArgb(argb)).toBeCloseTo(128 / 255, 10);
	});

	it("parses short, long, hashed, and malformed hex input", () => {
		expect(argbFromHex("#fff") >>> 0).toBe(OPAQUE_WHITE);
		expect(argbFromHex("00000000")).toBe(0);
		expect(alphaFromArgb(argbFromHex("#0f8c"))).toBeCloseTo(204 / 255, 10);
		expect(argbFromHex("not-hex")).toBe(0);
	});

	it("formats opaque and translucent hex strings", () => {
		expect(hexFromArgb(0x80123456)).toBe("#123456");
		expect(hexaFromArgb(argbFromRgb(1, 2, 3, 0.5))).toBe("#01020380");
	});

	it("flattens alpha at the endpoints and at mid opacity", () => {
		expect(flattenArgb(OPAQUE_WHITE, OPAQUE_BLACK)).toBe(0xffffff);
		expect(flattenArgb(0x00ffffff, OPAQUE_BLACK)).toBe(0x000000);
		expect(flattenArgb(0x80ffffff, OPAQUE_BLACK)).toBe(0x808080);
	});

	it("computes luminance from opaque and translucent colors", () => {
		expect(relativeLuminanceFromArgb(0xffff0000)).toBeCloseTo(0.2126, 10);
		expect(relativeLuminanceFromArgb(0x00000000, OPAQUE_WHITE)).toBeCloseTo(
			1,
			10,
		);
		expect(relativeLuminanceFromArgb(0x00000000, OPAQUE_BLACK)).toBeCloseTo(
			0,
			10,
		);
	});
});

describe("option converters", () => {
	it("passes numeric enums through", () => {
		expect(toLayer(Layer.Under)).toBe(Layer.Under);
		expect(toPreference(Preference.Darker)).toBe(Preference.Darker);
		expect(toStrength(Strength.Strong)).toBe(Strength.Strong);
	});

	it("falls back to the safe default for unsupported values", () => {
		expect(toLayer("unknown" as LayerInput)).toBe(Layer.Upper);
		expect(toPreference("unknown" as PreferenceInput)).toBe(Preference.Closest);
		expect(toStrength("unknown" as StrengthInput)).toBe(Strength.Soft);
	});
});

describe("internal color helpers", () => {
	it("resolves hex and HCT inputs to the same representation", () => {
		const color = Hct.hex("#33669980");

		expect(asHct("#33669980").toArgb()).toBe(color.toArgb());
		expect(asHct(color)).toBe(color);
		expect(argbFromColor("#33669980")).toBe(color.toArgb());
		expect(argbFromColor(color)).toBe(color.toArgb());
		expect(toHex(color)).toBe("#33669980");
	});

	it("flattens translucent colors over white", () => {
		const flat = flattenRgb(Hct.hex("#00000000"), WHITE_RGB);

		expect(flat).toEqual({ r: 255, g: 255, b: 255 });
	});
});

describe("internal HCT primitives", () => {
	it("round-trips HCT coordinates through the codec", () => {
		const encoded = encodeHctDetailed(210, 20, 50, 0.5);
		const decoded = decodeHctFromArgb(encoded.argb);
		const color = Hct.argb(encoded.argb);

		expect(decoded.hue).toBeCloseTo(210, 0);
		expect(decoded.tone).toBeCloseTo(50, 0);
		expect(decoded.chroma).toBeCloseTo(20, 0);
		expect(hctHueFromArgb(encoded.argb)).toBeCloseTo(color.hue, 10);
		expect(hctChromaFromArgb(encoded.argb)).toBeCloseTo(color.chroma, 10);
		expect(hctToneFromArgb(encoded.argb)).toBeCloseTo(color.tone, 10);
	});

	it("uses endpoint fast paths in the Material solver", () => {
		expect(solveHct(0, 100, 0)).toEqual({
			argb: 0xff000000,
			chroma: 0,
		});
		expect(solveHct(0, 100, 100)).toEqual({
			argb: 0xffffffff,
			chroma: 0,
		});
		expect(solveHct(210, 0, 50).chroma).toBe(0);
		expect(solveHctToArgb(210, 20, 50)).toBe(solveHct(210, 20, 50).argb);
	});

	it("renders detailed RGB with the resolved chroma", () => {
		expect(renderHctDetailed(210, 20, 0)).toEqual({
			rgb: 0x000000,
			chroma: 0,
		});
		expect(renderHctDetailed(210, 20, 50).rgb).toBe(0x5b7d83);
	});

	it("fits core lightness with precomputed hue factors", () => {
		const factors = hueFactors(210);
		const buffer: [number, number, number] = [0, 0, 0];
		const lightness = fitCoreLightnessForY(0, 0.2, factors, buffer);

		expect(lightness).toBeGreaterThan(0);
		expect(lightness).toBeLessThan(100);
		expect(isInGamut(buffer)).toBe(true);
	});
});

describe("tone solver", () => {
	it("supports both search directions and caps the ratio", () => {
		const lighter = toneForContrast(0.18, 2, Preference.Lighter, 50);
		const darker = toneForContrast(0.18, 2, Preference.Darker, 50);

		expect(lighter).toBeGreaterThan(darker);
		expect(toneForContrast(0, 100, Preference.Lighter, 50)).toBeCloseTo(100, 6);
		expect(toneForContrast(1, 100, Preference.Darker, 50)).toBeCloseTo(0, 6);
	});

	it("stays inside the tone range for extreme starting tones", () => {
		for (const startingTone of [-100, 0, 100, 1000]) {
			const tone = toneForContrast(0.2, 4.5, Preference.Closest, startingTone);

			expect(Number.isFinite(tone)).toBe(true);
			expect(tone).toBeGreaterThanOrEqual(0);
			expect(tone).toBeLessThanOrEqual(100);
		}
	});
});
