import { harmonizeHue } from "@kolorizer/correction";
import { describe, expect, it } from "vitest";

describe("harmonizeHue", () => {
	it("rotates half way toward the target hue", () => {
		expect(harmonizeHue(0, 60, 100)).toBe(30);
		expect(harmonizeHue(350, 10, 15)).toBe(0);
	});

	it("uses the shortest arc across the hue wrap", () => {
		expect(harmonizeHue(10, 350, 15)).toBe(0);
		expect(harmonizeHue(350, 10, 5)).toBe(355);
	});

	it("caps the rotation at the configured maximum", () => {
		expect(harmonizeHue(0, 180, 30)).toBe(330);
		expect(harmonizeHue(180, 0, 30)).toBe(150);
	});

	it("keeps equal hues and wrapped inputs stable", () => {
		expect(harmonizeHue(120, 120, 50)).toBe(120);
		expect(harmonizeHue(360, 360, 50)).toBe(0);
	});

	it("returns a hue in [0, 360)", () => {
		for (const hue of [0, 90, 180, 270, 359]) {
			const result = harmonizeHue(hue, (hue + 200) % 360, 45);

			expect(result).toBeGreaterThanOrEqual(0);
			expect(result).toBeLessThan(360);
		}
	});
});
