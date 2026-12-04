import { Hct } from "@kolorizer/hct";
import { linearizeSrgbByte } from "@kolorizer/hct/color-science/srgb";
import { describe, expect, it } from "vitest";

describe("Hct factories", () => {
	it("exports Hct as the public color API", () => {
		const color = Hct.hex("#336699");

		expect(color.rgb).toEqual({ r: 51, g: 102, b: 153 });
		expect(color.hex).toEqual({ hex: "#336699" });
		expect(color.hct).toEqual({
			h: color.hue,
			c: color.chroma,
			t: color.tone,
		});
	});

	it("preserves in-gamut HCT coordinates", () => {
		const color = Hct.from(210, 10, 50);

		expect(color.hct).toEqual({ h: 210, c: 10, t: 50 });
		expect(color.alpha).toBe(1);
	});

	it("reduces out-of-gamut chroma without changing hue or tone", () => {
		const clipped = Hct.from(0, 100, 50);

		expect(clipped.hue).toBe(0);
		expect(clipped.tone).toBe(50);
		expect(clipped.chroma).toBeGreaterThan(0);
		expect(clipped.chroma).toBeLessThan(100);
		expect(clipped.hct.c).toBe(clipped.chroma);
	});

	it("normalizes hue and clamps chroma and tone", () => {
		expect(Hct.from(-30, -10, 50).hct).toEqual({ h: 330, c: 0, t: 50 });
		expect(Hct.from(390, 40, -10).hct).toEqual({ h: 30, c: 0, t: 0 });
		expect(Hct.from(390, 40, 110).hct).toEqual({ h: 30, c: 0, t: 100 });
		expect(Hct.from(360, 10, 50).hue).toBe(0);
		expect(Hct.from(-180, 10, 50).hue).toBe(180);
		expect(Hct.from(720, 10, 50).hue).toBe(0);
	});

	it("maps endpoint tones to black and white", () => {
		expect(Hct.from(120, 80, 0).hex).toEqual({ hex: "#000000" });
		expect(Hct.from(240, 80, 100).hex).toEqual({ hex: "#ffffff" });
		expect(Hct.from(120, 80, 0).chroma).toBe(0);
		expect(Hct.from(240, 80, 100).chroma).toBe(0);
	});

	it("produces the same neutral gray for every hue", () => {
		for (const hue of [0, 60, 120, 180, 240, 300]) {
			expect(Hct.from(hue, 0, 50).hex).toEqual({ hex: "#777777" });
		}
	});

	it("clamps and rounds RGB input channels", () => {
		expect(Hct.rgb(-5, 23.6, 300).rgb).toEqual({ r: 0, g: 24, b: 255 });
	});

	it("preserves source RGB channels exactly", () => {
		const color = Hct.rgb(17, 83, 219);

		expect(color.rgb).toEqual({ r: 17, g: 83, b: 219 });
	});

	it("preserves channels across a sample of the RGB cube", () => {
		const channelValues = [0, 51, 102, 153, 204, 255];

		for (const red of channelValues) {
			for (const green of channelValues) {
				for (const blue of channelValues) {
					expect(Hct.rgb(red, green, blue).rgb).toEqual({
						r: red,
						g: green,
						b: blue,
					});
				}
			}
		}
	});

	it("parses every hexadecimal notation, with or without a leading hash", () => {
		expect(Hct.hex("#369").rgb).toEqual({ r: 51, g: 102, b: 153 });
		expect(Hct.hex("369").rgb).toEqual({ r: 51, g: 102, b: 153 });
		expect(Hct.hex("#3698").hexa).toEqual({ hexa: "#33669988" });
		expect(Hct.hex("3698").hexa).toEqual({ hexa: "#33669988" });
		expect(Hct.hex("AABBCC").rgb).toEqual({ r: 170, g: 187, b: 204 });
	});

	it("round-trips primary, secondary, and neutral hex colors", () => {
		const hexes = [
			"#000000",
			"#ffffff",
			"#ff0000",
			"#00ff00",
			"#0000ff",
			"#ffff00",
			"#00ffff",
			"#ff00ff",
			"#336699",
			"#abcdef",
		];

		for (const hex of hexes) {
			expect(Hct.hex(hex).hex).toEqual({ hex });
		}
	});

	it("converts packed ARGB input and preserves its channels", () => {
		const color = Hct.argb(0x80445566);

		expect(color.rgb).toEqual({ r: 68, g: 85, b: 102 });
		expect(color.argb).toEqual({ a: 128, r: 68, g: 85, b: 102 });
	});
});

describe("Hct instances", () => {
	it("returns alpha formats as objects", () => {
		const color = Hct.hex("#33669980");

		expect(color.rgba).toEqual({ r: 51, g: 102, b: 153, a: 0.502 });
		expect(color.argb).toEqual({ a: 128, r: 51, g: 102, b: 153 });
		expect(color.hexa).toEqual({ hexa: "#33669980" });
		expect(color.hsla).toEqual({ ...color.hsl, a: 0.502 });
	});

	it("keeps alpha when creating colors from every factory", () => {
		expect(Hct.from(210, 10, 50, 0.25).alpha).toBe(0.25);
		expect(Hct.rgb(17, 83, 219, 0.5).alpha).toBe(0.5);
		expect(Hct.hex("#33669980").alpha).toBeCloseTo(128 / 255, 10);
		expect(Hct.argb(0x80445566).alpha).toBeCloseTo(128 / 255, 10);
	});

	it("formats opaque and translucent strings appropriately", () => {
		const opaque = Hct.rgb(17, 83, 219);

		expect(opaque.toString()).toBe("#1153db");
		expect(opaque.hexa).toEqual({ hexa: "#1153dbff" });
		expect(Hct.rgb(17, 83, 219, 0.5).toString()).toBe("#1153db80");
	});

	it("does not store RGB channels as instance properties", () => {
		const color = Hct.from(210, 40, 50);

		expect(Object.hasOwn(color, "r")).toBe(false);
		expect(Object.hasOwn(color, "g")).toBe(false);
		expect(Object.hasOwn(color, "b")).toBe(false);
	});

	it("creates modified colors without mutating the source instance", () => {
		const original = Hct.from(210, 40, 50, 0.75);
		const modified = original.with({ h: 120, c: 0, t: 0, a: 0 });

		expect(modified.hct).toEqual({ h: 120, c: 0, t: 0 });
		expect(modified.alpha).toBe(0);
		expect(original.hct).toEqual({ h: 210, c: 40, t: 50 });
		expect(original.alpha).toBe(0.75);
	});

	it("applies partial overrides and inherits omitted fields", () => {
		const original = Hct.from(210, 10, 50, 0.75);

		expect(original.with({ t: 70 }).hct).toEqual({ h: 210, c: 10, t: 70 });
		expect(original.with({ t: 70 }).alpha).toBe(0.75);

		const transparent = original.with({ a: 0.2 });
		expect(transparent.hct).toEqual(original.hct);
		expect(transparent.alpha).toBe(0.2);
	});

	it("returns the expected HSL channel objects for primary colors", () => {
		expect(Hct.hex("#ff0000").hsl).toEqual({ h: 0, s: 100, l: 50 });
		expect(Hct.hex("#00ff00").hsl).toEqual({ h: 120, s: 100, l: 50 });
		expect(Hct.hex("#0000ff").hsl).toEqual({ h: 240, s: 100, l: 50 });
		expect(Hct.hex("#808080").hsl).toEqual({ h: 0, s: 0, l: 50 });
	});

	it("serializes all formats as separate objects", () => {
		const color = Hct.from(210, 40, 50);
		const serialized = JSON.parse(JSON.stringify(color)) as Record<
			string,
			unknown
		>;

		expect(serialized).toEqual({
			hct: color.hct,
			rgb: color.rgb,
			rgba: color.rgba,
			argb: color.argb,
			hex: color.hex,
			hexa: color.hexa,
			hsl: color.hsl,
			hsla: color.hsla,
		});
	});

	it("increases luminance monotonically across the tone scale", () => {
		let previousLuminance = -1;

		for (let tone = 0; tone <= 100; tone += 5) {
			const { r, g, b } = Hct.from(210, 20, tone).rgb;
			const luminance =
				0.2126 * linearizeSrgbByte(r) +
				0.7152 * linearizeSrgbByte(g) +
				0.0722 * linearizeSrgbByte(b);

			expect(luminance).toBeGreaterThanOrEqual(previousLuminance);
			previousLuminance = luminance;
		}

		expect(previousLuminance).toBeCloseTo(1, 10);
	});
});
