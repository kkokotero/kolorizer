import { Hct } from "@kolorizer/hct";
import {
	suggestContrastColor,
	suggestContrastColors,
	suggestContrastPair,
} from "@kolorizer/suggestions";
import { createCandidates } from "@kolorizer/suggestions/candidates";
import { describe, expect, it } from "vitest";

describe("suggestion option edge cases", () => {
	it("clamps negative and fractional counts", () => {
		expect(suggestContrastColors("#777777", { count: -3 })).toEqual([]);
		expect(suggestContrastColors("#777777", { count: 2.9 })).toHaveLength(2);
		expect(
			suggestContrastColors("#777777", { count: 50 }).length,
		).toBeLessThanOrEqual(14);
	});

	it("returns nothing when every candidate family is disabled", () => {
		const options = {
			includeNeutrals: false,
			includeTonal: false,
			includeHueVariants: false,
		} as const;

		expect(suggestContrastColors("#777777", options)).toEqual([]);
		expect(suggestContrastColor("#777777", options)).toBeUndefined();
		expect(suggestContrastPair("#777777", options)).toEqual({
			upper: undefined,
			under: undefined,
		});
	});

	it("returns nothing when the ratio filter is impossible", () => {
		expect(suggestContrastColors("#777777", { minRatio: 100 })).toEqual([]);
	});

	it("accepts HCT sources and custom backdrops", () => {
		const source = Hct.hex("#77777780");
		const suggestions = suggestContrastColors(source, {
			backdrop: "#000000",
			count: 3,
		});

		expect(suggestions).toHaveLength(3);
		for (const suggestion of suggestions) {
			expect(suggestion.report.ratio).toBe(suggestion.ratio);
			expect(suggestion.report.under).toBe(source.toString());
		}
	});
});

describe("candidate generation edge cases", () => {
	it("clamps the tone step to the supported interval", () => {
		const source = Hct.hex("#6750a4");
		const smallStep = createCandidates(source, { toneStep: -5 }).filter(
			(candidate) => candidate.source === "tonal",
		);
		const largeStep = createCandidates(source, { toneStep: 100 }).filter(
			(candidate) => candidate.source === "tonal",
		);

		expect(smallStep.map((candidate) => candidate.color.tone)).toEqual([1, 99]);
		expect(largeStep.map((candidate) => candidate.color.tone)).toEqual([50]);
	});

	it("deduplicates candidates across families", () => {
		const candidates = createCandidates(Hct.hex("#808080"), {});
		const hexes = candidates.map((candidate) => candidate.color.hex.hex);

		expect(candidates.length).toBeGreaterThan(0);
		expect(new Set(hexes).size).toBe(hexes.length);
	});

	it("uses every documented generation source", () => {
		const sources = createCandidates(Hct.hex("#6750a4"), {}).map(
			(candidate) => candidate.source,
		);

		expect(new Set(sources)).toEqual(
			new Set(["neutral", "tonal", "complement", "analogous", "triadic"]),
		);
	});
});
