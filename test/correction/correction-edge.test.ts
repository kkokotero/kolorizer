import { getContrastReport, getContrastRatio } from "@kolorizer/contrast";
import {
	adjustToneForContrast,
	correctColor,
	correctColorPair,
	Layer,
	Preference,
	Strength,
} from "@kolorizer/correction";
import { Hct } from "@kolorizer/hct";
import { describe, expect, it } from "vitest";

describe("adjustToneForContrast edge cases", () => {
	it("accepts the numeric option enums", () => {
		const adjusted = adjustToneForContrast("#777777", "#000000", 7, {
			role: Layer.Upper,
			prefer: Preference.Lighter,
		});

		expect(adjusted.tone).toBeGreaterThan(Hct.hex("#777777").tone);
		expect(getContrastRatio(adjusted, "#000000")).toBeGreaterThanOrEqual(7);
	});

	it("supports the darker direction against a light fixed color", () => {
		const original = Hct.hex("#777777");
		const adjusted = adjustToneForContrast(original, "#ffffff", 4.5, {
			prefer: Preference.Darker,
		});

		expect(adjusted.tone).toBeLessThan(original.tone);
		expect(getContrastRatio(adjusted, "#ffffff")).toBeGreaterThanOrEqual(4.5);
	});

	it("adjusts the under layer without changing the upper layer", () => {
		const original = Hct.hex("#777777");
		const adjusted = adjustToneForContrast(original, "#000000", 7, {
			role: Layer.Under,
		});
		const report = getContrastReport("#000000", adjusted);

		expect(adjusted.tone).toBeGreaterThan(original.tone);
		expect(report.upper).toBe("#000000");
		expect(report.under).toBe(adjusted.toString());
		expect(report.ratio).toBeGreaterThanOrEqual(7);
	});

	it("clamps the solved tone to a configured range", () => {
		const adjusted = adjustToneForContrast("#777777", "#ffffff", 4.5, {
			toneRange: [50, 51],
		});

		expect(adjusted.tone).toBeGreaterThanOrEqual(50);
		expect(adjusted.tone).toBeLessThanOrEqual(51);
	});

	it("returns the closest endpoint when a target is unreachable", () => {
		expect(
			adjustToneForContrast("#777777", "#ffffff", 22, {
				prefer: "darker",
			}).hex.hex,
		).toBe("#000000");
		expect(
			adjustToneForContrast("#777777", "#000000", 22, {
				prefer: "lighter",
			}).hex.hex,
		).toBe("#ffffff");
	});

	it("uses the backdrop when both layers contain alpha", () => {
		const whiteOverWhiteBackdrop = adjustToneForContrast(
			"#ffffff80",
			"#00000000",
			4.5,
			{ backdrop: "#ffffff" },
		);
		const whiteOverBlackBackdrop = adjustToneForContrast(
			"#ffffff80",
			"#00000000",
			4.5,
			{ backdrop: "#000000" },
		);

		expect(whiteOverWhiteBackdrop.hex.hex).not.toBe("#ffffff");
		expect(whiteOverBlackBackdrop.hex.hex).toBe("#ffffff");
	});
});

describe("correctColor edge cases", () => {
	it("accepts numeric strength and layer enums", () => {
		const result = correctColor(Hct.hex("#00ff40"), {
			strength: Strength.Strong,
			role: Layer.Under,
			against: "#ff0000",
			minContrast: 4.5,
		});

		expect(result.corrected.chroma).toBeLessThanOrEqual(32);
		expect(result.contrast?.ratio).toBeGreaterThanOrEqual(4.5);
	});

	it("reports contrast against a fixed color even without a target", () => {
		const original = Hct.hex("#777777");
		const result = correctColor(original, { against: "#ffffff" });

		expect(result.changed).toBe(false);
		expect(result.corrected.hex.hex).toBe(original.hex.hex);
		expect(result.contrast?.ratio).toBeCloseTo(
			getContrastRatio(original, "#ffffff"),
			10,
		);
	});

	it("raises near-gray chroma when grayscale preservation is disabled", () => {
		const result = correctColor("#808080", {
			chromaRange: [20, 80],
			preserveGrayscale: false,
		});

		expect(result.corrected.chroma).toBeCloseTo(20, 6);
		expect(result.corrected.hue).toBeCloseTo(Hct.hex("#808080").hue, 6);
	});

	it("normalizes reversed tone and chroma ranges", () => {
		const result = correctColor("#ffffff", {
			toneRange: [92, 8],
			chromaRange: [80, 0],
		});

		expect(result.corrected.tone).toBe(92);
		expect(result.corrected.chroma).toBeLessThanOrEqual(80);
		expect(result.corrected.chroma).toBeGreaterThanOrEqual(0);
	});

	it("preserves alpha when the comfort stage rebuilds the color", () => {
		const original = Hct.rgb(0, 255, 64, 0.5);
		const result = correctColor(original, { strength: Strength.Medium });

		expect(result.changed).toBe(true);
		expect(result.corrected.alpha).toBeCloseTo(0.5, 10);
		expect(result.corrected.argb.a).toBe(128);
	});

	it("respects a restricted contrast tone range", () => {
		const result = correctColor("#777777", {
			against: "#ffffff",
			minContrast: 7,
			contrastToneRange: [60, 100],
		});

		expect(result.corrected.tone).toBeGreaterThanOrEqual(60);
		expect(result.contrast?.ratio).toBeLessThan(7);
	});
});

describe("correctColorPair edge cases", () => {
	it("softens both layers without a contrast target", () => {
		const result = correctColorPair("#00ff40", "#ff0000", {
			strength: Strength.Soft,
		});

		expect(result.upper.corrected.chroma).toBeLessThanOrEqual(80);
		expect(result.under.corrected.chroma).toBeLessThanOrEqual(80);
		expect(result.contrast.ratio).toBeGreaterThan(1);
		expect(result.upper.contrast).toEqual(result.contrast);
		expect(result.under.contrast).toEqual(result.contrast);
	});

	it("accepts HCT inputs for both layers", () => {
		const upper = Hct.hex("#00ff40");
		const under = Hct.hex("#ff0000");
		const result = correctColorPair(upper, under, {
			minContrast: 4.5,
			role: Layer.Under,
		});

		expect(result.upper.original.toArgb()).toBe(upper.toArgb());
		expect(result.under.original.toArgb()).toBe(under.toArgb());
		expect(result.contrast.ratio).toBeGreaterThanOrEqual(4.5);
	});
});
