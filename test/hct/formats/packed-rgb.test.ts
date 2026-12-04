import {
	unpackArgb,
	unpackRgb,
	unpackRgba,
} from "@kolorizer/hct/formats/packed-rgb";
import { describe, expect, it } from "vitest";

describe("unpackRgb", () => {
	it("splits a packed value into channel bytes", () => {
		expect(unpackRgb(0x336699)).toEqual({ r: 51, g: 102, b: 153 });
		expect(unpackRgb(0x000000)).toEqual({ r: 0, g: 0, b: 0 });
		expect(unpackRgb(0xffffff)).toEqual({ r: 255, g: 255, b: 255 });
	});

	it("ignores bits above the 24-bit RGB range", () => {
		expect(unpackRgb(0x80336699)).toEqual({ r: 51, g: 102, b: 153 });
	});
});

describe("unpackArgb", () => {
	it("encodes alpha as a byte", () => {
		expect(unpackArgb(0x336699, 0)).toEqual({
			a: 0,
			r: 51,
			g: 102,
			b: 153,
		});
		expect(unpackArgb(0x336699, 1)).toEqual({
			a: 255,
			r: 51,
			g: 102,
			b: 153,
		});
		expect(unpackArgb(0x336699, 0.5)).toEqual({
			a: 128,
			r: 51,
			g: 102,
			b: 153,
		});
	});
});

describe("unpackRgba", () => {
	it("rounds normalized alpha to three decimal places", () => {
		expect(unpackRgba(0x336699, 0.123456)).toEqual({
			r: 51,
			g: 102,
			b: 153,
			a: 0.123,
		});
		expect(unpackRgba(0x336699, 0.5)).toEqual({
			r: 51,
			g: 102,
			b: 153,
			a: 0.5,
		});
		expect(unpackRgba(0xffffff, 1)).toEqual({
			r: 255,
			g: 255,
			b: 255,
			a: 1,
		});
	});
});
