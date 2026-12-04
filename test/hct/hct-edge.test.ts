import { Hct } from "@kolorizer/hct";
import { serializeColorFormats } from "@kolorizer/hct/formats/serialization";
import { describe, expect, it } from "vitest";

const FORMAT_KEYS = [
	"hct",
	"rgb",
	"rgba",
	"argb",
	"hex",
	"hexa",
	"hsl",
	"hsla",
] as const;

describe("Hct input edge cases", () => {
	it("round-trips every alpha byte through the hexadecimal formats", () => {
		for (let alpha = 0; alpha <= 255; alpha += 1) {
			const hex = `#336699${alpha.toString(16).padStart(2, "0")}`;
			const color = Hct.hex(hex);

			expect(color.argb.a).toBe(alpha);
			expect(color.hexa.hexa).toBe(hex);
		}
	});

	it("clamps and rounds RGB channels at the boundaries", () => {
		expect(Hct.rgb(127.5, -3, 258).rgb).toEqual({ r: 128, g: 0, b: 255 });
		expect(Hct.rgb(Number.NaN, 0, 0).rgb).toEqual({ r: 0, g: 0, b: 0 });
	});

	it("falls back to black for malformed hexadecimal input", () => {
		for (const hex of ["", "#", "#gggggg", "zz"]) {
			expect(Hct.hex(hex).rgb).toEqual({ r: 0, g: 0, b: 0 });
		}
	});

	it("normalizes extreme hue magnitudes", () => {
		for (const hue of [1e6, -1e6, 360 * 1000 + 30]) {
			const normalized = Hct.from(hue, 10, 50).hue;

			expect(normalized).toBeGreaterThanOrEqual(0);
			expect(normalized).toBeLessThan(360);
		}
	});
});

describe("Hct instance edge cases", () => {
	it("returns a distinct instance from an empty override", () => {
		const original = Hct.from(210, 20, 50, 0.5);
		const copy = original.with({});

		expect(copy).not.toBe(original);
		expect(copy.hct).toEqual(original.hct);
		expect(copy.alpha).toBe(original.alpha);
	});

	it("encodes opacity in the high byte of the packed ARGB value", () => {
		expect(Hct.rgb(1, 2, 3, 0.25).toArgb() >>> 24).toBe(64);
		expect(Hct.rgb(1, 2, 3, 0).toArgb() >>> 24).toBe(0);
		expect(Hct.rgb(1, 2, 3, 1).toArgb() >>> 24).toBe(255);
	});

	it("keeps opaque hex output separate from the translucent string form", () => {
		const transparent = Hct.rgb(17, 83, 219, 0);

		expect(transparent.hex.hex).toBe("#1153db");
		expect(transparent.toString()).toBe("#1153db00");
	});

	it("serializes formats in a fixed key order", () => {
		const serialized = serializeColorFormats(Hct.from(210, 20, 50));

		expect(Object.keys(serialized)).toEqual(FORMAT_KEYS);
	});
});
