import { Hct } from "@kolorizer/hct";
import { describe, expect, it } from "vitest";

describe("Hct reference color vectors", () => {
	describe("HCT to hex", () => {
		it.each([
			{ h: 0, c: 100, t: 50, hex: "#e7007d" },
			{ h: 120, c: 50, t: 50, hex: "#6e7f10" },
			{ h: 240, c: 60, t: 40, hex: "#006590" },
			{ h: 30, c: 80, t: 70, hex: "#ff8a73" },
			{ h: 280, c: 40, t: 1, hex: "#00011c" },
			{ h: 45, c: 60, t: 5, hex: "#230900" },
			{ h: 40, c: 60, t: 1, hex: "#0c0100" },
			{ h: 60, c: 40, t: 5, hex: "#1f0c00" },
			{ h: 12, c: 60, t: 21, hex: "#6b0221" },
			{ h: 260, c: 20, t: 1, hex: "#00040e" },
			{ h: 120, c: 0, t: 99, hex: "#fcfcfc" },
			{ h: 180, c: 60, t: 99, hex: "#f3fffa" },
		])("converts HCT($h, $c, $t) to $hex", ({ h, c, t, hex }) => {
			expect(Hct.from(h, c, t).hex).toEqual({ hex });
		});

		it.each([
			{ h: 320, c: 20, t: 1, hex: "#0a0111" },
			{ h: 340, c: 20, t: 20, hex: "#42283a" },
		])(
			"stays within one RGB level of the reference at HCT($h, $c, $t)",
			({ h, c, t, hex }) => {
				const actual = Hct.from(h, c, t).rgb;
				const expected = {
					r: Number.parseInt(hex.slice(1, 3), 16),
					g: Number.parseInt(hex.slice(3, 5), 16),
					b: Number.parseInt(hex.slice(5, 7), 16),
				};

				expect(Math.abs(actual.r - expected.r)).toBeLessThanOrEqual(1);
				expect(Math.abs(actual.g - expected.g)).toBeLessThanOrEqual(1);
				expect(Math.abs(actual.b - expected.b)).toBeLessThanOrEqual(1);
			},
		);

		it.each([
			{ h: 0, c: 100, t: 50 },
			{ h: 210, c: 20, t: 50 },
			{ h: 280, c: 40, t: 1 },
			{ h: 120, c: 0, t: 99 },
		])(
			"preserves hue and tone and never increases chroma at HCT($h, $c, $t)",
			({ h, c, t }) => {
				const color = Hct.from(h, c, t);

				expect(color.hue).toBeCloseTo(h, 10);
				expect(color.tone).toBeCloseTo(t, 10);
				expect(color.chroma).toBeGreaterThanOrEqual(0);
				expect(color.chroma).toBeLessThanOrEqual(c + 1e-9);
			},
		);
	});

	describe("RGB to HCT", () => {
		it.each([
			{ hex: "#000000", h: 0, c: 0, t: 0 },
			{ hex: "#ffffff", h: 209.492, c: 2.869, t: 100 },
			{ hex: "#ff0000", h: 27.4082, c: 113.3579, t: 53.2329 },
			{ hex: "#00ff00", h: 142.1399, c: 108.4101, t: 87.737 },
			{ hex: "#0000ff", h: 282.7882, c: 87.2307, t: 32.3026 },
			{ hex: "#808080", h: 209.4938, c: 1.896, t: 53.585 },
			{ hex: "#336699", h: 253.5761, c: 39.4251, t: 42.01 },
		])("converts $hex to the expected HCT coordinates", ({ hex, h, c, t }) => {
			const color = Hct.hex(hex).hct;

			expect(color.h).toBeCloseTo(h, 3);
			expect(color.c).toBeCloseTo(c, 3);
			expect(color.t).toBeCloseTo(t, 3);
		});
	});

	describe("tonal scale", () => {
		it.each([
			{ t: 10, hex: "#001f24" },
			{ t: 20, hex: "#12353a" },
			{ t: 30, hex: "#2a4c51" },
			{ t: 40, hex: "#426469" },
			{ t: 50, hex: "#5b7d83" },
			{ t: 60, hex: "#74969d" },
			{ t: 70, hex: "#8fb1b8" },
			{ t: 80, hex: "#a9cdd3" },
			{ t: 90, hex: "#c5e9ef" },
		])("maps tone $t of a muted blue to $hex", ({ t, hex }) => {
			expect(Hct.from(210, 20, t).hex).toEqual({ hex });
		});
	});
});
