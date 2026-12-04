import {
	errorPaletteHue,
	normalizeHue,
	piecewiseHue,
	piecewiseValue,
	rotateHue,
} from "@kolorizer/theme";
import { describe, expect, it } from "vitest";

describe("normalizeHue", () => {
	it("wraps angles into [0, 360)", () => {
		expect(normalizeHue(0)).toBe(0);
		expect(normalizeHue(360)).toBe(0);
		expect(normalizeHue(390)).toBe(30);
		expect(normalizeHue(-30)).toBe(330);
		expect(normalizeHue(-720)).toBe(0);
	});

	it("preserves angles already inside the interval", () => {
		expect(normalizeHue(45.5)).toBe(45.5);
		expect(normalizeHue(359.9)).toBe(359.9);
	});
});

describe("piecewiseValue", () => {
	it("uses half-open hue intervals", () => {
		const breakpoints = [0, 90, 180, 360];
		const values = [10, 20, 30];

		expect(piecewiseValue(0, breakpoints, values)).toBe(10);
		expect(piecewiseValue(89.9, breakpoints, values)).toBe(10);
		expect(piecewiseValue(90, breakpoints, values)).toBe(20);
		expect(piecewiseValue(180, breakpoints, values)).toBe(30);
		expect(piecewiseValue(360, breakpoints, values)).toBe(0);
	});

	it("ignores values without a matching interval", () => {
		expect(piecewiseValue(45, [0, 90], [])).toBe(0);
		expect(piecewiseValue(45, [0], [10])).toBe(0);
	});

	it("does not mutate its inputs", () => {
		const breakpoints = [0, 90, 360];
		const values = [10, 20];

		piecewiseValue(45, breakpoints, values);

		expect(breakpoints).toEqual([0, 90, 360]);
		expect(values).toEqual([10, 20]);
	});
});

describe("piecewiseHue", () => {
	it("normalizes the selected value", () => {
		expect(piecewiseHue(100, [0, 200, 360], [-30, 400])).toBe(330);
		expect(piecewiseHue(300, [0, 200, 360], [-30, 400])).toBe(40);
	});
});

describe("rotateHue", () => {
	it("applies a piecewise rotation and wraps the result", () => {
		expect(rotateHue(100, [0, 200, 360], [20, -20])).toBe(120);
		expect(rotateHue(300, [0, 200, 360], [20, -20])).toBe(280);
		expect(rotateHue(350, [0, 360], [30])).toBe(20);
	});
});

describe("errorPaletteHue", () => {
	it("uses the fixed Material error-hue table", () => {
		expect(errorPaletteHue(0)).toBe(12);
		expect(errorPaletteHue(5)).toBe(22);
		expect(errorPaletteHue(100)).toBe(32);
		expect(errorPaletteHue(200)).toBe(22);
		expect(errorPaletteHue(300)).toBe(12);
	});
});
