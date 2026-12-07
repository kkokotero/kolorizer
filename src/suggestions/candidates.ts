/**
 * Constant-size candidate generation for contrast suggestions.
 *
 * Instead of materialising a 11-step tonal ladder for six hue families and
 * deduplicating hundreds of colors, this module produces at most fourteen
 * candidates: two extremes per family plus the two neutrals.
 *
 * @module suggestions/candidates
 */

import { Hct } from "../hct";
import { clamp } from "../internal/core/channels";
import type {
	ContrastSuggestionOptions,
	ContrastSuggestionSource,
} from "./types";

/** An internal candidate before contrast is measured. */
export interface Candidate {
	/** Generated HCT color. */
	color: Hct;
	/** How the candidate was generated. */
	source: ContrastSuggestionSource;
}

const HUE_VARIANTS: ReadonlyArray<{
	offset: number;
	source: "complement" | "analogous" | "triadic";
}> = [
	{ offset: 180, source: "complement" },
	{ offset: 30, source: "analogous" },
	{ offset: -30, source: "analogous" },
	{ offset: 120, source: "triadic" },
	{ offset: -120, source: "triadic" },
];

/**
 * Generates a small, deduplicated set of contrast candidates.
 *
 * At most fourteen candidates are produced: two extremes for each enabled hue
 * family plus the two neutrals. This keeps the search constant-sized and avoids
 * building and sorting a full tonal ladder.
 *
 * @param source - Source color whose hue and chroma seed the candidates.
 * @param options - Family switches and tone increment.
 * @returns Deduplicated candidates in generation order.
 */
export const createCandidates = (
	source: Hct,
	options: ContrastSuggestionOptions,
): Candidate[] => {
	const neutralBlack = Hct.from(0, 0, 0);
	const neutralWhite = Hct.from(0, 0, 100);
	const candidates: Candidate[] = [];
	const hexes: string[] = [];
	const push = (color: Hct, sourceName: ContrastSuggestionSource): void => {
		const hex = color.hex;
		if (hexes.includes(hex)) return;
		hexes.push(hex);
		candidates.push({ color, source: sourceName });
	};

	const includeNeutrals = options.includeNeutrals ?? true;
	if (includeNeutrals) {
		push(neutralBlack, "neutral");
		push(neutralWhite, "neutral");
	}

	const step = clamp(Math.round(options.toneStep ?? 10), 1, 50);
	const tones: readonly [number, number] = [step, 100 - step];
	const includeTonal = options.includeTonal ?? true;
	const includeHueVariants = options.includeHueVariants ?? true;

	if (includeTonal) {
		const chroma = source.chroma < 1 ? 32 : Math.min(80, source.chroma);
		for (const tone of tones) {
			push(Hct.from(source.hue, chroma, tone), "tonal");
		}
	}

	if (includeHueVariants) {
		const chroma = source.chroma < 1 ? 32 : clamp(source.chroma, 24, 64);
		for (const variant of HUE_VARIANTS) {
			for (const tone of tones) {
				push(
					Hct.from(source.hue + variant.offset, chroma, tone),
					variant.source,
				);
			}
		}
	}

	if (!includeNeutrals) {
		return candidates.filter(
			(candidate) =>
				candidate.color.hex !== neutralBlack.hex &&
				candidate.color.hex !== neutralWhite.hex,
		);
	}

	return candidates;
};
