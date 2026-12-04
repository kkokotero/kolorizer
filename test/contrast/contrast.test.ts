import {
	getContrastRatio,
	meetsContrast,
	getRelativeLuminance,
	getContrastReport,
} from "@kolorizer/contrast";
import { describe, expect, it } from "vitest";

describe("getRelativeLuminance", () => {
	it("returns the WCAG endpoints for black and white", () => {
		expect(getRelativeLuminance("#000000")).toBeCloseTo(0, 10);
		expect(getRelativeLuminance("#ffffff")).toBeCloseTo(1, 10);
	});

	it("uses the sRGB luminance coefficients", () => {
		expect(getRelativeLuminance("#ff0000")).toBeCloseTo(0.2126, 6);
		expect(getRelativeLuminance("#00ff00")).toBeCloseTo(0.7152, 6);
		expect(getRelativeLuminance("#0000ff")).toBeCloseTo(0.0722, 6);
	});

	it("composites translucent colors over the backdrop", () => {
		expect(getRelativeLuminance("#00000000", "#ffffff")).toBeCloseTo(1, 10);
		expect(getRelativeLuminance("#00000080", "#ffffff")).toBeLessThan(1);
	});
});

describe("getContrastRatio", () => {
	it("returns 21 for black on white", () => {
		expect(getContrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 10);
		expect(getContrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 10);
	});

	it("is symmetric", () => {
		expect(getContrastRatio("#336699", "#f5f5f5")).toBeCloseTo(
			getContrastRatio("#f5f5f5", "#336699"),
			10,
		);
	});

	it("returns 1 for identical opaque colors", () => {
		expect(getContrastRatio("#123456", "#123456")).toBeCloseTo(1, 10);
	});

	it("composites upper-layer alpha over the under color", () => {
		const ratio = getContrastRatio("#00000080", "#ffffff");

		expect(ratio).toBeGreaterThan(3.5);
		expect(ratio).toBeLessThan(5);
	});

	it("respects layer order when both colors are translucent", () => {
		const upperOverUnder = getContrastRatio("#00000080", "#ffffff80");
		const underOverUpper = getContrastRatio("#ffffff80", "#00000080");

		expect(upperOverUnder).not.toBeCloseTo(underOverUpper, 3);
	});

	it("uses the configured backdrop for under-layer alpha", () => {
		expect(
			getContrastRatio("#ffffff", "#00000000", { backdrop: "#ffffff" }),
		).toBeCloseTo(1, 10);
	});
});

describe("getContrastReport", () => {
	it("reports every WCAG level for black on white", () => {
		const report = getContrastReport("#000000", "#ffffff");

		expect(report.ratio).toBeCloseTo(21, 10);
		expect(report.normalText.required).toBe(4.5);
		expect(report.largeText.required).toBe(3);
		expect(report.ui.required).toBe(3);
		expect(report.passesAA).toBe(true);
		expect(report.passesAAA).toBe(true);
		expect(report.passesAALarge).toBe(true);
		expect(report.passesUI).toBe(true);
		expect(report.level).toBe("AAA");
		expect(report.upper).toBe("#000000");
		expect(report.under).toBe("#ffffff");
	});

	it("keeps the known #777777 edge just below AA on white", () => {
		const report = getContrastReport("#777777", "#ffffff");

		expect(report.ratio).toBeLessThan(4.5);
		expect(report.passesAA).toBe(false);
		expect(report.passesAALarge).toBe(true);
		expect(report.level).toBe("fail");
	});

	it("accepts threshold overrides", () => {
		const report = getContrastReport("#777777", "#ffffff", {
			thresholds: { aa: 4.4 },
		});

		expect(report.passesAA).toBe(true);
		expect(report.normalText.required).toBe(4.4);
	});
});

describe("meetsContrast", () => {
	it("compares the measured ratio with the requested minimum", () => {
		expect(meetsContrast("#000000", "#ffffff", 21)).toBe(true);
		expect(meetsContrast("#777777", "#ffffff", 4.5)).toBe(false);
	});
});
