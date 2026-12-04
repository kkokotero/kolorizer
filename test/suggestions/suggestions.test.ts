import {
	suggestContrastColor,
	suggestContrastPair,
	suggestContrastColors,
	suggestContrastColorsBothWays,
} from "@kolorizer/suggestions";
import { describe, expect, it } from "vitest";

describe("suggestContrastColor", () => {
	it("returns black as the strongest upper color for a mid gray", () => {
		const best = suggestContrastColor("#777777");

		expect(best?.hex).toBe("#000000");
		expect(best?.source).toBe("neutral");
	});

	it("returns white above a black under color", () => {
		const best = suggestContrastColor("#000000", { role: "upper" });

		expect(best?.hex).toBe("#ffffff");
		expect(best?.ratio).toBeCloseTo(21, 10);
	});

	it("returns black as the strongest under color for white text", () => {
		const best = suggestContrastColor("#ffffff", { role: "under" });

		expect(best?.hex).toBe("#000000");
		expect(best?.report.under).toBe("#000000");
	});

	it("returns undefined when every candidate is filtered out", () => {
		expect(suggestContrastColor("#777777", { minRatio: 21 })).toBeUndefined();
	});
});

describe("suggestContrastColors", () => {
	it("returns sorted, deduplicated suggestions", () => {
		const suggestions = suggestContrastColors("#777777", {
			count: 5,
			minRatio: 4.5,
		});

		expect(suggestions.length).toBeGreaterThan(0);
		expect(new Set(suggestions.map((item) => item.hex)).size).toBe(
			suggestions.length,
		);

		for (let index = 1; index < suggestions.length; index += 1) {
			expect(suggestions[index]!.ratio).toBeLessThanOrEqual(
				suggestions[index - 1]!.ratio,
			);
		}

		for (const suggestion of suggestions) {
			expect(suggestion.ratio).toBeGreaterThanOrEqual(4.5);
		}
	});

	it("can skip neutrals and tonal variants", () => {
		const suggestions = suggestContrastColors("#777777", {
			count: 10,
			includeNeutrals: false,
			includeTonal: false,
			includeHueVariants: true,
		});

		expect(suggestions.length).toBeGreaterThan(0);

		for (const suggestion of suggestions) {
			expect(["complement", "analogous", "triadic"]).toContain(
				suggestion.source,
			);
			expect(suggestion.hex).not.toBe("#000000");
			expect(suggestion.hex).not.toBe("#ffffff");
		}
	});

	it("returns an empty list when count is zero", () => {
		expect(suggestContrastColors("#777777", { count: 0 })).toEqual([]);
	});
});

describe("suggestContrastColorsBothWays", () => {
	it("returns candidates in both directions", () => {
		const both = suggestContrastColorsBothWays("#777777", {
			count: 3,
			minRatio: 1,
		});

		expect(both.upper).toHaveLength(3);
		expect(both.under).toHaveLength(3);
		expect(both.upper[0]?.report.under).toBe("#777777");
		expect(both.under[0]?.report.upper).toBe("#777777");
	});
});

describe("suggestContrastPair", () => {
	it("returns the strongest candidate in each direction", () => {
		const pair = suggestContrastPair("#777777");

		expect(pair.upper).toBeDefined();
		expect(pair.under).toBeDefined();
		expect(pair.upper?.ratio).toBeGreaterThan(1);
		expect(pair.under?.ratio).toBeGreaterThan(1);
	});
});
