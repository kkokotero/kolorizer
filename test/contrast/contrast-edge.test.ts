import {
	DEFAULT_CONTRAST_THRESHOLDS,
	getContrastRatio,
	getContrastReport,
	getRelativeLuminance,
	meetsContrast,
} from "@kolorizer/contrast";
import { Hct } from "@kolorizer/hct";
import { OPAQUE_BLACK, OPAQUE_WHITE } from "@kolorizer/internal/core/channels";
import {
	passesAAFromArgb,
	passesAAAFromArgb,
	passesLargeFromArgb,
	passesUIFromArgb,
} from "@kolorizer/internal/core/contrast/checks";
import {
	contrastLevelFromArgb,
	contrastRatioFromArgb,
} from "@kolorizer/internal/core/contrast/ratio";
import { describe, expect, it } from "vitest";

describe("contrast input edge cases", () => {
	it("accepts HCT instances and hex strings interchangeably", () => {
		const color = Hct.hex("#336699");

		expect(getRelativeLuminance(color)).toBeCloseTo(
			getRelativeLuminance("#336699"),
			12,
		);
		expect(getContrastRatio(color, "#ffffff")).toBeCloseTo(
			getContrastRatio("#336699", Hct.hex("#ffffff")),
			12,
		);
		expect(getContrastReport(color, Hct.hex("#ffffff"))).toEqual(
			getContrastReport("#336699", "#ffffff"),
		);
	});

	it("parses shorthand hexadecimal input", () => {
		expect(getContrastRatio("#fff", "#000")).toBeCloseTo(21, 10);
		expect(getContrastReport("#000", "#fff").upper).toBe("#000000");
	});

	it("treats fully transparent colors as their backdrop", () => {
		expect(getRelativeLuminance(Hct.rgb(0, 0, 0, 0), "#ffffff")).toBeCloseTo(
			1,
			10,
		);
		expect(
			getContrastRatio(Hct.rgb(255, 255, 255, 0), "#000000", {
				backdrop: "#000000",
			}),
		).toBeCloseTo(1, 10);
		expect(
			getContrastRatio("#ffffff", "#00000000", {
				backdrop: Hct.hex("#000000"),
			}),
		).toBeCloseTo(21, 10);
	});

	it("keeps alpha in the reported hex strings", () => {
		const report = getContrastReport("#33669980", "#ffffff");

		expect(report.upper).toBe("#33669980");
		expect(report.under).toBe("#ffffff");
	});
});

describe("contrast threshold edge cases", () => {
	it("exports the WCAG 2.1 defaults", () => {
		expect(DEFAULT_CONTRAST_THRESHOLDS).toEqual({
			aa: 4.5,
			aaa: 7,
			large: 3,
			ui: 3,
		});
	});

	it("applies threshold overrides independently", () => {
		const report = getContrastReport("#777777", "#ffffff", {
			thresholds: { aa: 5, aaa: 6, large: 4, ui: 3 },
		});

		expect(report.normalText.required).toBe(5);
		expect(report.largeText.required).toBe(4);
		expect(report.ui.required).toBe(3);
		expect(report.passesAA).toBe(false);
		expect(report.passesAAA).toBe(false);
		expect(report.passesAALarge).toBe(true);
		expect(report.passesUI).toBe(true);
		expect(report.level).toBe("fail");
	});

	it("includes the ratio itself when checking a requirement", () => {
		expect(meetsContrast("#000000", "#ffffff", 21)).toBe(true);
		expect(meetsContrast("#000000", "#ffffff", 21.0001)).toBe(false);
	});
});

describe("scalar contrast helpers", () => {
	it("maps ratios to WCAG levels", () => {
		const failingGray = Hct.hex("#777777").toArgb();
		const aaGray = Hct.hex("#767676").toArgb();

		expect(contrastRatioFromArgb(OPAQUE_BLACK, OPAQUE_WHITE)).toBeCloseTo(
			21,
			10,
		);
		expect(contrastLevelFromArgb(OPAQUE_BLACK, OPAQUE_WHITE)).toBe(2);
		expect(contrastLevelFromArgb(failingGray, OPAQUE_WHITE)).toBe(0);
		expect(contrastLevelFromArgb(aaGray, OPAQUE_WHITE)).toBe(1);
	});

	it("checks every threshold against packed ARGB colors", () => {
		expect(passesAAFromArgb(OPAQUE_BLACK, OPAQUE_WHITE)).toBe(true);
		expect(passesAAAFromArgb(OPAQUE_BLACK, OPAQUE_WHITE)).toBe(true);
		expect(passesLargeFromArgb(OPAQUE_BLACK, OPAQUE_WHITE)).toBe(true);
		expect(passesUIFromArgb(OPAQUE_BLACK, OPAQUE_WHITE)).toBe(true);
	});

	it("uses the backdrop for translucent under colors", () => {
		const white = Hct.hex("#ffffff").toArgb();
		const transparent = Hct.hex("#00000000").toArgb();

		expect(passesAAFromArgb(white, transparent, OPAQUE_BLACK)).toBe(true);
		expect(passesAAFromArgb(white, transparent, OPAQUE_WHITE)).toBe(false);
	});
});
