import { describe, expect, it } from "vitest";

import {
	colorJsContrastRatio,
	kolorizerArgbFromHct,
	kolorizerContrastRatio,
	kolorizerHctFromHex,
	materialArgbFromHct,
	materialContrastRatio,
	materialHctFromHex,
	panmdaaArgbFromHct,
	panmdaaContrastRatio,
	panmdaaHctFromHex,
} from "./operations";

describe("HCT operations", () => {
	it("preserves the packed value when decoding opaque hex colors", () => {
		expect(kolorizerHctFromHex("#ff0000").toArgb() >>> 0).toBe(0xffff0000);
		expect(materialHctFromHex("#ff0000").toInt() >>> 0).toBe(0xffff0000);
		expect(panmdaaHctFromHex("#ff0000").toInt() >>> 0).toBe(0xffff0000);
	});

	it("renders neutral HCT coordinates to opaque grayscale in both implementations", () => {
		const kolorizerArgb = kolorizerArgbFromHct(0, 0, 50);
		const materialArgb = materialArgbFromHct(0, 0, 50);
		const panmdaaArgb = panmdaaArgbFromHct(0, 0, 50);

		for (const argb of [kolorizerArgb, materialArgb, panmdaaArgb]) {
			const red = (argb >>> 16) & 0xff;
			const green = (argb >>> 8) & 0xff;
			const blue = argb & 0xff;

			expect(argb >>> 24).toBe(0xff);
			expect(red).toBe(green);
			expect(green).toBe(blue);
		}
	});
});

describe("WCAG 2.1 contrast operations", () => {
	const implementations = [
		["Kolorizer", kolorizerContrastRatio],
		["Material Color Utilities", materialContrastRatio],
		["@panmdaa/colors", panmdaaContrastRatio],
		["Color.js", colorJsContrastRatio],
	] as const;

	it.each(implementations)(
		"%s returns the expected endpoint ratios",
		(_, ratio) => {
			expect(ratio("#000000", "#ffffff")).toBeCloseTo(21, 10);
			expect(ratio("#777777", "#777777")).toBeCloseTo(1, 10);
		},
	);
});
