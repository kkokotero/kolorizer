import {
	type HctFormatSet,
	serializeColorFormats,
} from "@kolorizer/hct/formats/serialization";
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

describe("serializeColorFormats", () => {
	it("returns every format in a stable property order", () => {
		const color = {
			hct: { h: 210, c: 20, t: 50 },
			rgb: { r: 1, g: 2, b: 3 },
			rgba: { r: 1, g: 2, b: 3, a: 0.5 },
			argb: { a: 128, r: 1, g: 2, b: 3 },
			hex: { hex: "#010203" },
			hexa: { hexa: "#01020380" },
			hsl: { h: 210, s: 50, l: 1 },
			hsla: { h: 210, s: 50, l: 1, a: 0.5 },
		} satisfies HctFormatSet;

		const serialized = serializeColorFormats(color);

		expect(Object.keys(serialized)).toEqual(FORMAT_KEYS);
		expect(serialized).toEqual(color);
	});

	it("reads each getter exactly once", () => {
		const counts = {
			hct: 0,
			rgb: 0,
			rgba: 0,
			argb: 0,
			hex: 0,
			hexa: 0,
			hsl: 0,
			hsla: 0,
		};

		const color = {
			get hct() {
				counts.hct++;
				return { h: 210, c: 20, t: 50 };
			},
			get rgb() {
				counts.rgb++;
				return { r: 1, g: 2, b: 3 };
			},
			get rgba() {
				counts.rgba++;
				return { r: 1, g: 2, b: 3, a: 0.5 };
			},
			get argb() {
				counts.argb++;
				return { a: 128, r: 1, g: 2, b: 3 };
			},
			get hex() {
				counts.hex++;
				return { hex: "#010203" };
			},
			get hexa() {
				counts.hexa++;
				return { hexa: "#01020380" };
			},
			get hsl() {
				counts.hsl++;
				return { h: 210, s: 50, l: 1 };
			},
			get hsla() {
				counts.hsla++;
				return { h: 210, s: 50, l: 1, a: 0.5 };
			},
		} satisfies HctFormatSet;

		serializeColorFormats(color);

		expect(counts).toEqual({
			hct: 1,
			rgb: 1,
			rgba: 1,
			argb: 1,
			hex: 1,
			hexa: 1,
			hsl: 1,
			hsla: 1,
		});
	});

	it("returns a new object rather than the input", () => {
		const color = {
			hct: { h: 210, c: 20, t: 50 },
			rgb: { r: 1, g: 2, b: 3 },
			rgba: { r: 1, g: 2, b: 3, a: 1 },
			argb: { a: 255, r: 1, g: 2, b: 3 },
			hex: { hex: "#010203" },
			hexa: { hexa: "#010203ff" },
			hsl: { h: 210, s: 50, l: 1 },
			hsla: { h: 210, s: 50, l: 1, a: 1 },
		} satisfies HctFormatSet;

		expect(serializeColorFormats(color)).not.toBe(color);
	});
});
