import {
	formatHex,
	formatHexWithAlpha,
	parseHexColor,
} from "@kolorizer/hct/formats/hex";
import { describe, expect, it } from "vitest";

describe("parseHexColor", () => {
	it("parses six-digit colors with and without a leading hash", () => {
		expect(parseHexColor("#336699")).toEqual({
			red: 51,
			green: 102,
			blue: 153,
			alpha: 1,
		});
		expect(parseHexColor("336699")).toEqual(parseHexColor("#336699"));
	});

	it("expands three- and four-digit shorthand", () => {
		expect(parseHexColor("#369")).toEqual({
			red: 51,
			green: 102,
			blue: 153,
			alpha: 1,
		});
		expect(parseHexColor("#0f8")).toEqual({
			red: 0,
			green: 255,
			blue: 136,
			alpha: 1,
		});
		expect(parseHexColor("#3698")).toEqual({
			red: 51,
			green: 102,
			blue: 153,
			alpha: 136 / 255,
		});
	});

	it("normalizes the alpha byte to the interval [0, 1]", () => {
		expect(parseHexColor("#33669980").alpha).toBeCloseTo(128 / 255, 10);
		expect(parseHexColor("#336699ff").alpha).toBe(1);
		expect(parseHexColor("#33669900").alpha).toBe(0);
	});

	it("accepts uppercase digits", () => {
		expect(parseHexColor("#AABBCC")).toEqual({
			red: 170,
			green: 187,
			blue: 204,
			alpha: 1,
		});
		expect(parseHexColor("#AABBCCDD").alpha).toBeCloseTo(221 / 255, 10);
	});
});

describe("formatHex", () => {
	it("zero-pads every channel to two digits", () => {
		expect(formatHex(0x000000)).toBe("#000000");
		expect(formatHex(0x0000ff)).toBe("#0000ff");
		expect(formatHex(0x010203)).toBe("#010203");
		expect(formatHex(0xffffff)).toBe("#ffffff");
	});

	it("emits lowercase hexadecimal digits", () => {
		expect(formatHex(0xabcdef)).toBe("#abcdef");
	});
});

describe("formatHexWithAlpha", () => {
	it("appends a two-digit alpha byte", () => {
		expect(formatHexWithAlpha(0x336699, 0)).toBe("#33669900");
		expect(formatHexWithAlpha(0x336699, 1)).toBe("#336699ff");
		expect(formatHexWithAlpha(0x336699, 128 / 255)).toBe("#33669980");
		expect(formatHexWithAlpha(0x000000, 0.5)).toBe("#00000080");
	});

	it("round-trips through parseHexColor", () => {
		const color = parseHexColor(formatHexWithAlpha(0x123456, 170 / 255));

		expect(color).toEqual({
			red: 0x12,
			green: 0x34,
			blue: 0x56,
			alpha: 170 / 255,
		});
	});
});
