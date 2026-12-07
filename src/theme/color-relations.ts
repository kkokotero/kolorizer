/**
 * Reusable hue-relation and temperature helpers for color schemes.
 *
 * The `content` and `fidelity` schemes previously carried private copies of
 * these calculations. They are now shared utilities: the stateful variant is
 * created per seed with {@link createColorRelations}, while the stateless
 * functions are safe to call with any color input.
 *
 * @module theme/color-relations
 */

import { Hct } from "../hct";
import { asHct } from "../internal/color";
import type { ColorInput } from "../internal/types";
import { normalizeHue } from "./hue-utils";

/** Converts an sRGB byte to linear light. */
const linearize = (channel: number): number => {
	const normalized = channel / 255;
	return normalized <= 0.04045
		? normalized / 12.92
		: ((normalized + 0.055) / 1.055) ** 2.4;
};

/** Applies the CIE Lab nonlinear response function. */
const labF = (value: number): number => {
	const e = 216 / 24389;
	const kappa = 24389 / 27;
	return value > e ? Math.cbrt(value) : (kappa * value + 16) / 116;
};

/** Checks whether `angle` lies on the arc from `start` to `end`. */
const isBetween = (angle: number, start: number, end: number): boolean =>
	start < end ? angle >= start && angle <= end : angle >= start || angle <= end;

/**
 * Computes the Lab-based warmth score of a color.
 *
 * The score is negative for cool hues and positive for warm hues; its magnitude
 * grows with chroma. It is the basis for analogous and complementary palettes.
 *
 * @param color - Color to evaluate, as an `Hct` instance or hex string.
 * @returns The raw temperature score.
 */
export function colorTemperature(color: ColorInput): number {
	const { r, g, b } = asHct(color).rgb;
	const red = linearize(r);
	const green = linearize(g);
	const blue = linearize(b);
	const x =
		(0.41233895 * red + 0.35762064 * green + 0.18051042 * blue) / 0.95047;
	const y = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
	const z =
		(0.01932141 * red + 0.11916382 * green + 0.95034478 * blue) / 1.08883;
	const fx = labF(x);
	const fy = labF(y);
	const fz = labF(z);
	const a = 500 * (fx - fy);
	const labB = 200 * (fy - fz);
	const hue = normalizeHue((Math.atan2(labB, a) * 180) / Math.PI);
	const chroma = Math.sqrt(a * a + labB * labB);
	return -0.5 + 0.02 * chroma ** 1.07 * Math.cos(((hue - 50) * Math.PI) / 180);
}

/**
 * Returns a color's warmth relative to two reference temperatures.
 *
 * @param color - Color to evaluate.
 * @param coldest - Temperature score of the coolest reference color.
 * @param warmest - Temperature score of the warmest reference color.
 * @returns Relative warmth in `[0, 1]`, or `0.5` when both references match.
 */
export function relativeTemperature(
	color: ColorInput,
	coldest: number,
	warmest: number,
): number {
	const range = warmest - coldest;
	return range === 0 ? 0.5 : (colorTemperature(color) - coldest) / range;
}

/**
 * Reports whether a color falls in the yellow-green range that is uncomfortable
 * for role colors at high chroma and low tone.
 *
 * @param color - Color to evaluate.
 * @returns `true` when hue is 90–111, chroma is above 16, and tone is below 65
 * (all values rounded).
 */
export function isDislikedColor(color: ColorInput): boolean {
	const candidate = asHct(color);
	return (
		Math.round(candidate.hue) >= 90 &&
		Math.round(candidate.hue) <= 111 &&
		Math.round(candidate.chroma) > 16 &&
		Math.round(candidate.tone) < 65
	);
}

/**
 * Moves a disliked color to a comfortable tone while preserving hue and chroma.
 *
 * This is a narrow comfort adjustment used by theme schemes; it is not the
 * general-purpose contrast correction provided by `correctColor`.
 *
 * @param color - Color to adjust.
 * @returns A new color at tone 70 when disliked, otherwise the input color.
 */
export function fixDislikedColor(color: ColorInput): Hct {
	const candidate = asHct(color);
	return isDislikedColor(candidate)
		? Hct.from(candidate.hue, candidate.chroma, 70)
		: candidate;
}

/** Cached temperature-based relations for one seed color. */
export interface ColorRelations {
	/** Seed color used to sample the hue circle. */
	readonly seed: Hct;
	/** HCT samples at every integer hue, in hue order. */
	readonly samples: readonly Hct[];
	/** Returns the cached temperature of a sample, or computes it on demand. */
	temperature(color: Hct): number;
	/** Returns the warmth of a sample relative to the coolest and warmest ones. */
	relativeTemperature(color: Hct, coldest?: number, warmest?: number): number;
	/** Samples sorted from coolest to warmest. */
	readonly sortedByTemperature: readonly Hct[];
	/** Returns the sample closest to a hue angle. */
	colorAtHue(hue: number): Hct;
	/** Generates analogous colors around the seed hue. */
	analogous(count: number, divisions: number): Hct[];
	/** Returns the temperature-derived complement of the seed. */
	complement(): Hct;
}

/**
 * Creates a lazy, seed-scoped set of temperature relations.
 *
 * The 361 hue samples and their temperature map are computed on first use and
 * reused afterwards. Each seed gets its own cache; no state is shared globally.
 *
 * @param seed - Primary color used to sample the hue circle.
 * @returns The relations object for that seed.
 */
export function createColorRelations(seed: ColorInput): ColorRelations {
	const primary = asHct(seed);
	let sampleCache: Hct[] | undefined;
	let temperatureCache: Map<Hct, number> | undefined;
	let sortedCache: Hct[] | undefined;

	const samples = (): Hct[] => {
		if (sampleCache !== undefined) return sampleCache;
		sampleCache = Array.from({ length: 361 }, (_, hue) => {
			const color = Hct.from(hue, primary.chroma, primary.tone);
			return Hct.hex(color.hex);
		});
		return sampleCache;
	};

	const temperatureMap = (): Map<Hct, number> => {
		if (temperatureCache !== undefined) return temperatureCache;
		temperatureCache = new Map(
			[...samples(), primary].map((color) => [color, colorTemperature(color)]),
		);
		return temperatureCache;
	};

	const temperature = (color: Hct): number =>
		temperatureMap().get(color) ?? colorTemperature(color);

	const sorted = (): Hct[] => {
		if (sortedCache !== undefined) return sortedCache;
		sortedCache = [...samples(), primary].toSorted(
			(a, b) => temperature(a) - temperature(b),
		);
		return sortedCache;
	};

	const relative = (
		color: Hct,
		coldest = temperature(sorted()[0] ?? color),
		warmest = temperature(sorted().at(-1) ?? color),
	): number => {
		const range = warmest - coldest;
		return range === 0 ? 0.5 : (temperature(color) - coldest) / range;
	};

	const colorAtHue = (hue: number): Hct => {
		const color = samples()[normalizeHue(hue)];
		if (color === undefined) throw new RangeError("Missing HCT hue sample.");
		return color;
	};

	const analogous = (count: number, divisions: number): Hct[] => {
		const startHue = Math.round(primary.hue);
		const startColor = colorAtHue(startHue);
		let lastTemperature = relative(startColor);
		const colors = [startColor];
		let absoluteTemperatureDelta = 0;
		for (let index = 0; index < 360; index += 1) {
			const hue = normalizeHue(startHue + index);
			const color = colorAtHue(hue);
			const currentTemperature = relative(color);
			absoluteTemperatureDelta += Math.abs(
				currentTemperature - lastTemperature,
			);
			lastTemperature = currentTemperature;
		}

		const temperatureStep = absoluteTemperatureDelta / divisions;
		let hueOffset = 1;
		let totalTemperatureDelta = 0;
		lastTemperature = relative(startColor);
		while (colors.length < divisions) {
			const hue = normalizeHue(startHue + hueOffset);
			const color = colorAtHue(hue);
			const currentTemperature = relative(color);
			totalTemperatureDelta += Math.abs(currentTemperature - lastTemperature);
			let indexSatisfied =
				totalTemperatureDelta >= colors.length * temperatureStep;
			let indexOffset = 1;
			while (indexSatisfied && colors.length < divisions) {
				colors.push(color);
				indexSatisfied =
					totalTemperatureDelta >=
					(colors.length + indexOffset) * temperatureStep;
				indexOffset += 1;
			}
			lastTemperature = currentTemperature;
			hueOffset += 1;
			if (hueOffset > 360) {
				while (colors.length < divisions) colors.push(color);
				break;
			}
		}

		const answers = [primary];
		const increaseHueCount = Math.floor((count - 1) / 2);
		for (let index = 1; index <= increaseHueCount; index += 1) {
			const offset =
				(((colors.length - index) % colors.length) + colors.length) %
				colors.length;
			const color = colors[offset];
			if (color !== undefined) answers.unshift(color);
		}
		const decreaseHueCount = count - increaseHueCount - 1;
		for (let index = 1; index <= decreaseHueCount; index += 1) {
			const color = colors[index % colors.length];
			if (color !== undefined) answers.push(color);
		}
		return answers;
	};

	const complement = (): Hct => {
		const coldest = sorted()[0];
		const warmest = sorted().at(-1);
		if (coldest === undefined || warmest === undefined) {
			throw new RangeError("Unable to calculate a complementary color.");
		}
		const coldestHue = coldest.hue;
		const coldestTemp = temperature(coldest);
		const warmestHue = warmest.hue;
		const warmestTemp = temperature(warmest);
		const range = warmestTemp - coldestTemp;
		const startsColdToWarm = isBetween(primary.hue, coldestHue, warmestHue);
		const startHue = startsColdToWarm ? warmestHue : coldestHue;
		const endHue = startsColdToWarm ? coldestHue : warmestHue;
		let smallestError = 1000;
		let answer = colorAtHue(Math.round(primary.hue));
		const complementTemperature =
			1 - relative(primary, coldestTemp, warmestTemp);

		for (let addend = 0; addend <= 360; addend += 1) {
			const hue = normalizeHue(startHue + addend);
			if (!isBetween(hue, startHue, endHue)) continue;
			const candidate = colorAtHue(Math.round(hue));
			const candidateTemperature =
				(temperature(candidate) - coldestTemp) / range;
			const error = Math.abs(complementTemperature - candidateTemperature);
			if (error < smallestError) {
				smallestError = error;
				answer = candidate;
			}
		}
		return answer;
	};

	return {
		seed: primary,
		get samples() {
			return samples();
		},
		temperature,
		relativeTemperature: relative,
		get sortedByTemperature() {
			return sorted();
		},
		colorAtHue,
		analogous,
		complement,
	};
}

/**
 * Generates analogous colors around a seed hue.
 *
 * @param seed - Primary color that supplies hue, chroma, and tone.
 * @param count - Number of colors to generate.
 * @param divisions - Number of temperature intervals per hue step.
 * @returns The generated colors, with the seed first.
 */
export function analogousColors(
	seed: ColorInput,
	count: number,
	divisions: number,
): Hct[] {
	return createColorRelations(seed).analogous(count, divisions);
}

/**
 * Returns the temperature-derived complement of a seed color.
 *
 * @param seed - Primary color to complement.
 * @returns The complementary HCT color.
 */
export function complementColor(seed: ColorInput): Hct {
	return createColorRelations(seed).complement();
}
