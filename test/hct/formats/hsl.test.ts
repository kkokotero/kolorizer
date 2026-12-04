import { unpackHsl } from "@kolorizer/hct/formats/hsl";
import { describe, expect, it } from "vitest";

describe("unpackHsl", () => {
	it("converts primary colors to the expected hue sectors", () => {
		expect(unpackHsl(0xff0000)).toEqual({ h: 0, s: 100, l: 50 });
		expect(unpackHsl(0x00ff00)).toEqual({ h: 120, s: 100, l: 50 });
		expect(unpackHsl(0x0000ff)).toEqual({ h: 240, s: 100, l: 50 });
	});

	it("converts secondary colors to the expected hue sectors", () => {
		expect(unpackHsl(0xffff00)).toEqual({ h: 60, s: 100, l: 50 });
		expect(unpackHsl(0x00ffff)).toEqual({ h: 180, s: 100, l: 50 });
		expect(unpackHsl(0xff00ff)).toEqual({ h: 300, s: 100, l: 50 });
	});

	it("reports neutral colors with zero saturation", () => {
		expect(unpackHsl(0x000000)).toEqual({ h: 0, s: 0, l: 0 });
		expect(unpackHsl(0x808080)).toEqual({ h: 0, s: 0, l: 50 });
		expect(unpackHsl(0xffffff)).toEqual({ h: 0, s: 0, l: 100 });
	});

	it("rounds channels for intermediate colors", () => {
		expect(unpackHsl(0x336699)).toEqual({ h: 210, s: 50, l: 40 });
		expect(unpackHsl(0x010203)).toEqual({ h: 210, s: 50, l: 1 });
	});

	it("wraps negative hue sectors back into [0, 360)", () => {
		// Magenta selects the red branch, whose raw hue sector is -1.
		expect(unpackHsl(0xff00ff).h).toBe(300);
	});
});
