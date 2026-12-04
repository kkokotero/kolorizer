import { cam16HueFromLinear } from "@kolorizer/hct/color-science/cam16";
import {
	findBoundarySegment,
	getLuminancePlaneVertices,
} from "@kolorizer/hct/gamut/boundary-segment";
import { refineToEncodedBoundary } from "@kolorizer/hct/gamut/srgb-boundary";
import { describe, expect, it } from "vitest";

const TWO_PI = 2 * Math.PI;

const normalizeRadians = (angle: number): number =>
	((angle % TWO_PI) + TWO_PI) % TWO_PI;

const isBetweenOnHueCircle = (a: number, b: number, c: number): boolean =>
	normalizeRadians(b - a) < normalizeRadians(c - a);

const angularDistanceDegrees = (a: number, b: number): number => {
	const difference = Math.abs(a - b) % 360;
	return Math.min(difference, 360 - difference);
};

describe("getLuminancePlaneVertices", () => {
	it("returns polygon vertices that satisfy the luminance plane", () => {
		const targetY = 0.5;
		const vertices = getLuminancePlaneVertices(targetY);

		expect(vertices.length).toBe(4);

		for (const vertex of vertices) {
			const luminance =
				0.2126 * vertex.rgb[0] +
				0.7152 * vertex.rgb[1] +
				0.0722 * vertex.rgb[2];

			expect(luminance).toBeCloseTo(targetY, 12);

			for (const channel of vertex.rgb) {
				expect(channel).toBeGreaterThanOrEqual(0);
				expect(channel).toBeLessThanOrEqual(1);
			}

			expect(vertex.hue).toBeGreaterThanOrEqual(0);
			expect(vertex.hue).toBeLessThan(TWO_PI);
		}
	});

	it("returns black vertices for zero luminance", () => {
		const vertices = getLuminancePlaneVertices(0);

		expect(vertices.length).toBeGreaterThanOrEqual(1);

		for (const vertex of vertices) {
			expect(vertex.rgb).toEqual([0, 0, 0]);
		}
	});

	it("returns white vertices for full luminance", () => {
		const vertices = getLuminancePlaneVertices(1);

		expect(vertices.length).toBeGreaterThanOrEqual(1);

		for (const vertex of vertices) {
			expect(vertex.rgb).toEqual([1, 1, 1]);
		}
	});

	it("returns no vertices outside the unit luminance range", () => {
		expect(getLuminancePlaneVertices(-0.1)).toEqual([]);
		expect(getLuminancePlaneVertices(1.5)).toEqual([]);
	});
});

describe("findBoundarySegment", () => {
	it("brackets the target hue on the cyclic interval", () => {
		const vertices = getLuminancePlaneVertices(0.5);

		for (const targetHue of [0, 0.5, 1, 2, 3, 4, 5, 6]) {
			const [left, right] = findBoundarySegment(vertices, targetHue);

			expect(isBetweenOnHueCircle(left.hue, targetHue, right.hue)).toBe(true);
			expect(vertices).toContain(left);
			expect(vertices).toContain(right);
		}
	});
});

describe("refineToEncodedBoundary", () => {
	it("returns an in-gamut point whose hue matches the target", () => {
		const vertices = getLuminancePlaneVertices(0.5);

		for (const targetHue of [0, 0.5, 1, 2, 3, 4, 5, 6]) {
			const segment = findBoundarySegment(vertices, targetHue);
			const boundary = refineToEncodedBoundary(segment, targetHue);

			for (const channel of boundary) {
				expect(channel).toBeGreaterThanOrEqual(0);
				expect(channel).toBeLessThanOrEqual(1.0001);
			}

			const hue = cam16HueFromLinear(boundary[0], boundary[1], boundary[2]);
			const targetHueDegrees = (targetHue * 180) / Math.PI;

			expect(angularDistanceDegrees(hue, targetHueDegrees)).toBeLessThan(0.25);
		}
	});
});
