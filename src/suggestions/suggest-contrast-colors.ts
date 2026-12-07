/**
 * Search for colors with the strongest contrast against a source.
 *
 * @module suggestions/suggest-contrast-colors
 */

import { getContrastReport } from "../contrast/report";
import type { ContrastOptions } from "../contrast/types";
import type { Hct } from "../hct";
import { asHct } from "../internal/color";
import type { ColorInput } from "../internal/types";
import { type Candidate, createCandidates } from "./candidates";
import type {
	ContrastRole,
	ContrastSuggestion,
	ContrastSuggestionOptions,
} from "./types";

/** Default number of suggestions returned by {@link suggestContrastColors}. */
const DEFAULT_COUNT = 5;

/**
 * Measures a candidate against the source and builds the public suggestion.
 *
 * @param candidate - Generated candidate.
 * @param source - Input color.
 * @param role - Layer occupied by the candidate.
 * @param options - Backdrop used for translucent colors.
 * @returns Suggestion with ratio, report, and origin.
 */
const toSuggestion = (
	candidate: Candidate,
	source: Hct,
	role: ContrastRole,
	options: ContrastOptions,
): ContrastSuggestion => {
	const upper = role === "upper" ? candidate.color : source;
	const under = role === "upper" ? source : candidate.color;
	const report = getContrastReport(upper, under, options);

	return {
		color: candidate.color,
		hex: candidate.color.hex,
		ratio: report.ratio,
		report,
		source: candidate.source,
	};
};

/**
 * Finds the best contrasting colors for a source color.
 *
 * The generated candidate can occupy either layer:
 *
 * - `role: "upper"` (default) returns candidates to place above the input.
 * - `role: "under"` returns candidates to place beneath the input.
 *
 * Results are sorted from highest to lowest contrast ratio and deduplicated by
 * hex. Use `minRatio` to discard candidates that do not reach a target, or
 * `includeNeutrals: false` to skip black and white.
 *
 * @param color - Source color.
 * @param options - Role, count, filters, and generation options.
 * @returns Contrast suggestions, strongest first.
 *
 * @example
 * ```ts
 * const suggestions = suggestContrastColors("#777777", {
 *   count: 3,
 *   minRatio: 4.5,
 * });
 *
 * suggestions[0]?.report.passesAA; // true
 * ```
 */
export const suggestContrastColors = (
	color: ColorInput,
	options: ContrastSuggestionOptions = {},
): ContrastSuggestion[] => {
	const source = asHct(color);
	const role = options.role ?? "upper";
	const count = Math.max(0, Math.floor(options.count ?? DEFAULT_COUNT));

	if (count === 0) {
		return [];
	}

	const contrastOptions: ContrastOptions =
		options.backdrop !== undefined ? { backdrop: options.backdrop } : {};
	const sourceHex = source.hex;
	const suggestions: ContrastSuggestion[] = [];

	for (const candidate of createCandidates(source, options)) {
		// Do not suggest the source itself. Translucent sources are kept because
		// their composited appearance can differ from an opaque candidate.
		if (candidate.color.hex === sourceHex && source.alpha >= 1) {
			continue;
		}

		const suggestion = toSuggestion(candidate, source, role, contrastOptions);

		if (options.minRatio !== undefined && suggestion.ratio < options.minRatio) {
			continue;
		}

		suggestions.push(suggestion);
	}

	suggestions.sort((left, right) => right.ratio - left.ratio);
	return suggestions.slice(0, count);
};

/**
 * Returns the single strongest contrast candidate for a source color.
 *
 * This is a convenience wrapper around {@link suggestContrastColors} with
 * `count: 1`. It returns `undefined` when every candidate is filtered out.
 *
 * @param color - Source color.
 * @param options - Role, filters, and generation options.
 * @returns The strongest suggestion, or `undefined`.
 */
export const suggestContrastColor = (
	color: ColorInput,
	options: ContrastSuggestionOptions = {},
): ContrastSuggestion | undefined =>
	suggestContrastColors(color, { ...options, count: 1 })[0];
