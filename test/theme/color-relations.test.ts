import { Hct } from "@kolorizer/hct";
import {
	analogousColors,
	colorTemperature,
	complementColor,
	createColorRelations,
	fixDislikedColor,
	isDislikedColor,
	relativeTemperature,
} from "@kolorizer/theme";
import { describe, expect, it } from "vitest";

describe("colorTemperature", () => {
	it("scores warm hues above cool hues", () => {
		expect(colorTemperature("#ff0000")).toBeGreaterThan(
			colorTemperature("#0000ff"),
		);
		expect(colorTemperature("#808080")).toBeCloseTo(-0.5, 6);
	});

	it("accepts HCT instances and hex strings interchangeably", () => {
		const color = Hct.hex("#6750a4");

		expect(colorTemperature(color)).toBeCloseTo(
			colorTemperature("#6750a4"),
			10,
		);
	});
});

describe("relativeTemperature", () => {
	it("normalizes between two reference scores", () => {
		const coldest = colorTemperature("#0000ff");
		const warmest = colorTemperature("#ff0000");

		expect(relativeTemperature("#0000ff", coldest, warmest)).toBeCloseTo(0, 6);
		expect(relativeTemperature("#ff0000", coldest, warmest)).toBeCloseTo(1, 6);
	});

	it("returns the neutral score when both references match", () => {
		expect(relativeTemperature("#6750a4", 0.25, 0.25)).toBe(0.5);
	});
});

describe("disliked colors", () => {
	it("detects the uncomfortable yellow-green range", () => {
		expect(isDislikedColor(Hct.from(100, 20, 60))).toBe(true);
		expect(isDislikedColor(Hct.from(89, 20, 60))).toBe(false);
		expect(isDislikedColor(Hct.from(112, 20, 60))).toBe(false);
		expect(isDislikedColor(Hct.from(100, 16, 60))).toBe(false);
		expect(isDislikedColor(Hct.from(100, 20, 65))).toBe(false);
		expect(isDislikedColor(Hct.from(100, 20, 60).hex.hex)).toBe(true);
	});

	it("moves disliked colors to tone 70 and keeps other colors as-is", () => {
		const disliked = Hct.from(100, 20, 60);
		const fixed = fixDislikedColor(disliked);

		expect(fixed.hue).toBeCloseTo(disliked.hue, 10);
		expect(fixed.chroma).toBeCloseTo(disliked.chroma, 10);
		expect(fixed.tone).toBe(70);
		expect(disliked.tone).toBe(60);

		const liked = Hct.hex("#ffffff");

		expect(fixDislikedColor(liked)).toBe(liked);
		expect(fixDislikedColor("#ffffff").hex.hex).toBe("#ffffff");
	});
});

describe("color relations", () => {
	it("caches samples and sorted colors per seed", () => {
		const relations = createColorRelations("#6750a4");

		expect(relations.samples).toHaveLength(361);
		expect(relations.samples).toBe(relations.samples);
		expect(relations.sortedByTemperature).toHaveLength(362);
		expect(relations.sortedByTemperature).toBe(relations.sortedByTemperature);
		expect(relations.colorAtHue(-30)).toBe(relations.colorAtHue(330));
	});

	it("keeps caches independent across seeds", () => {
		const first = createColorRelations("#6750a4");
		const second = createColorRelations("#00a884");

		expect(first.seed.toArgb()).not.toBe(second.seed.toArgb());
		expect(first.samples[120]).not.toBe(second.samples[120]);
	});

	it("exposes the same analogous and complement results as the public helpers", () => {
		const relations = createColorRelations("#6750a4");
		const analogous = relations.analogous(3, 6);

		expect(analogous).toHaveLength(3);
		expect(analogous[1]).toBe(relations.seed);
		expect(analogous[1]?.hex.hex).toBe("#6750a4");
		expect(analogous.map((color) => color.hex.hex)).toEqual(
			analogousColors("#6750a4", 3, 6).map((color) => color.hex.hex),
		);
		expect(relations.complement().hex.hex).toBe("#765b00");
		expect(complementColor("#6750a4").hex.hex).toBe("#765b00");
	});
});
