import { getContrastReport } from "@kolorizer/contrast";
import {
	adjustToneForContrast,
	correctColor,
	correctColorPair,
} from "@kolorizer/correction";
import { Hct } from "@kolorizer/hct";
import { describe, expect, it } from "vitest";

const hueDistance = (first: number, second: number): number =>
	Math.abs(((second - first + 540) % 360) - 180);

describe("adjustToneForContrast", () => {
	it("returns the source when it already meets the target", () => {
		const adjusted = adjustToneForContrast("#ffffff", "#000000", 4.5);

		expect(adjusted.hex.hex).toBe("#ffffff");
	});

	it("darkens a color that fails against white", () => {
		const original = Hct.hex("#777777");
		const adjusted = adjustToneForContrast(original, "#ffffff", 4.5);

		expect(adjusted.tone).toBeLessThan(original.tone);
		expect(getContrastReport(adjusted, "#ffffff").ratio).toBeGreaterThanOrEqual(
			4.5,
		);
	});

	it("lightens when the lighter direction is preferred", () => {
		const original = Hct.hex("#777777");
		const adjusted = adjustToneForContrast(original, "#000000", 7, {
			prefer: "lighter",
		});

		expect(adjusted.tone).toBeGreaterThan(original.tone);
		expect(getContrastReport(adjusted, "#000000").ratio).toBeGreaterThanOrEqual(
			7,
		);
	});

	it("returns the highest-contrast fallback when the target is unreachable", () => {
		const adjusted = adjustToneForContrast("#777777", "#ffffff", 22);
		const report = getContrastReport(adjusted, "#ffffff");

		expect(report.ratio).toBeGreaterThan(1);
		expect(report.ratio).toBeLessThan(22);
	});
});

describe("correctColor", () => {
	it("caps aggressive chroma while preserving hue", () => {
		const original = Hct.hex("#00ff00");
		const result = correctColor(original);

		expect(result.changed).toBe(true);
		expect(result.corrected.chroma).toBeLessThanOrEqual(80);
		expect(result.corrected.tone).toBeGreaterThanOrEqual(8);
		expect(result.corrected.tone).toBeLessThanOrEqual(92);
		expect(result.corrected.hue).toBeCloseTo(original.hue, 10);
	});

	it("offers progressively stronger color comfort levels", () => {
		const original = Hct.hex("#00ff40");
		const against = Hct.hex("#ff0000");
		const strengths = ["soft", "medium", "strong"] as const;
		const results = strengths.map((strength) =>
			correctColor(original, {
				against,
				minContrast: 4.5,
				strength,
			}),
		);

		expect(results[0]!.corrected.chroma).toBeLessThanOrEqual(80);
		expect(results[1]!.corrected.chroma).toBeLessThanOrEqual(48);
		expect(results[2]!.corrected.chroma).toBeLessThanOrEqual(32);
		expect(results[0]!.corrected.chroma).toBeGreaterThanOrEqual(
			results[1]!.corrected.chroma,
		);
		expect(results[1]!.corrected.chroma).toBeGreaterThanOrEqual(
			results[2]!.corrected.chroma,
		);
		expect(hueDistance(results[1]!.corrected.hue, against.hue)).toBeLessThan(
			hueDistance(original.hue, against.hue),
		);
		expect(hueDistance(results[2]!.corrected.hue, against.hue)).toBeLessThan(
			hueDistance(results[1]!.corrected.hue, against.hue),
		);

		for (const result of results) {
			expect(result.contrast?.ratio).toBeGreaterThanOrEqual(4.5);
		}
	});

	it("softens both colors in a pair and reports the final contrast", () => {
		const result = correctColorPair("#00ff40", "#ff0000", {
			minContrast: 4.5,
			strength: "medium",
		});

		expect(result.upper.corrected.chroma).toBeLessThanOrEqual(48);
		expect(result.under.corrected.chroma).toBeLessThanOrEqual(48);
		expect(result.contrast.ratio).toBeGreaterThanOrEqual(4.5);
		expect(result.upper.contrast).toEqual(result.contrast);
		expect(result.under.contrast).toEqual(result.contrast);
	});

	it("can prioritize contrast adjustment on the under layer", () => {
		const result = correctColorPair("#ff0000", "#00ff40", {
			role: "under",
			minContrast: 4.5,
			strength: "strong",
		});

		expect(result.under.corrected.chroma).toBeLessThanOrEqual(32);
		expect(result.contrast.ratio).toBeGreaterThanOrEqual(4.5);
	});

	it("softens pure black by moving it into the tone range", () => {
		const result = correctColor("#000000");

		expect(result.corrected.tone).toBe(8);
		expect(result.corrected.chroma).toBe(0);
		expect(result.changed).toBe(true);
	});

	it("preserves grayscale when a minimum chroma is configured", () => {
		const original = Hct.hex("#808080");
		const result = correctColor(original, {
			chromaRange: [20, 80],
			preserveGrayscale: true,
		});

		expect(result.corrected.chroma).toBeCloseTo(original.chroma, 10);
	});

	it("leaves a comfortably balanced color unchanged", () => {
		const original = Hct.from(200, 40, 50);
		const result = correctColor(original);

		expect(result.changed).toBe(false);
		expect(result.corrected.hex.hex).toBe(original.hex.hex);
	});

	it("enforces a contrast target for the upper layer", () => {
		const original = Hct.hex("#777777");
		const result = correctColor(original, {
			against: "#ffffff",
			minContrast: 7,
		});

		expect(result.corrected.tone).toBeLessThan(original.tone);
		expect(result.contrast?.passesAAA).toBe(true);
		expect(result.contrast?.ratio).toBeGreaterThanOrEqual(7);
	});

	it("can correct the under layer against a fixed upper color", () => {
		const original = Hct.hex("#777777");
		const result = correctColor(original, {
			against: "#000000",
			role: "under",
			minContrast: 7,
		});

		expect(result.corrected.tone).toBeGreaterThan(original.tone);
		expect(result.contrast?.upper).toBe("#000000");
		expect(result.contrast?.under).toBe(result.corrected.hex.hex);
		expect(result.contrast?.ratio).toBeGreaterThanOrEqual(7);
	});

	it("can disable aesthetic clamping explicitly", () => {
		const original = Hct.hex("#000000");
		const result = correctColor(original, {
			toneRange: [0, 100],
			chromaRange: [0, 200],
		});

		expect(result.corrected.hex.hex).toBe("#000000");
		expect(result.changed).toBe(false);
	});
});
