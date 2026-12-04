import { normalizeHct } from "@kolorizer/hct/coordinates";
import { describe, expect, it } from "vitest";

describe("normalizeHct", () => {
	it("wraps hue into the interval [0, 360)", () => {
		expect(normalizeHct(0, 10, 50).h).toBe(0);
		expect(normalizeHct(360, 10, 50).h).toBe(0);
		expect(normalizeHct(390, 10, 50).h).toBe(30);
		expect(normalizeHct(-30, 10, 50).h).toBe(330);
		expect(normalizeHct(-360, 10, 50).h).toBe(0);
		expect(normalizeHct(720, 10, 50).h).toBe(0);
	});

	it("preserves fractional hue angles", () => {
		expect(normalizeHct(45.5, 10, 50).h).toBe(45.5);
		expect(normalizeHct(-0.5, 10, 50).h).toBe(359.5);
	});

	it("floors chroma at zero without capping it", () => {
		expect(normalizeHct(120, -10, 50).c).toBe(0);
		expect(normalizeHct(120, 0, 50).c).toBe(0);
		expect(normalizeHct(120, 42.5, 50).c).toBe(42.5);
		expect(normalizeHct(120, 500, 50).c).toBe(500);
	});

	it("clamps tone into the interval [0, 100]", () => {
		expect(normalizeHct(120, 10, -10).t).toBe(0);
		expect(normalizeHct(120, 10, 0).t).toBe(0);
		expect(normalizeHct(120, 10, 50.5).t).toBe(50.5);
		expect(normalizeHct(120, 10, 100).t).toBe(100);
		expect(normalizeHct(120, 10, 110).t).toBe(100);
	});

	it("normalizes all channels at once", () => {
		expect(normalizeHct(-30, -5, 140)).toEqual({ h: 330, c: 0, t: 100 });
	});
});
