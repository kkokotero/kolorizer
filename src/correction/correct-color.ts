/**
 * Conservative aesthetic color correction.
 *
 * The comfort stage is pure scalar math; contrast correction is delegated to
 * the O(1) tone solver. No candidate arrays or search loops are involved.
 *
 * @module correction/correct-color
 */

import { getContrastReport } from "../contrast/report";
import type { ContrastOptions } from "../contrast/types";
import { Hct } from "../hct";
import { asHct, normalizeRange } from "../internal/color";
import { Layer } from "../internal/enums";
import { toLayer, toStrength } from "../internal/options";
import type { ChromaRange, ColorInput, ToneRange } from "../internal/types";
import { adjustToneForContrast } from "./adjust-tone-for-contrast";
import { harmonizeHue } from "./harmonize-hue";
import type {
	AdjustToneForContrastOptions,
	CorrectionOptions,
	CorrectionResult,
} from "./types";

/** CAM16 reports a small residual chroma for neutral sRGB grays. */
const NEAR_GRAY_CHROMA = 2.5;

/** Bounds and hue-shift limit for one comfort profile. */
interface Profile {
	/** Comfortable tone interval. */
	toneRange: ToneRange;
	/** Comfortable chroma interval. */
	chromaRange: ChromaRange;
	/** Maximum hue rotation toward the other color, in degrees. */
	maxHueShift: number;
}

/** Soft, medium and strong comfort profiles, indexed by `Strength`. */
const PROFILES: readonly Profile[] = [
	{ toneRange: [8, 92], chromaRange: [0, 80], maxHueShift: 0 },
	{ toneRange: [10, 90], chromaRange: [0, 48], maxHueShift: 7.5 },
	{ toneRange: [14, 86], chromaRange: [0, 32], maxHueShift: 15 },
];

/**
 * Applies a perceptual color correction with optional comfort intensity.
 *
 * The aesthetic stage clamps tone and chroma into a comfortable profile and
 * optionally harmonizes hue toward the other color. The contrast stage then
 * solves the required tone in constant time.
 *
 * @param color - Color to correct, as an `Hct` instance or hex string.
 * @param options - Comfort strength, optional contrast target and overrides.
 * @returns Original color, corrected color and their adjustments. A contrast
 * report is included when `options.against` was supplied.
 *
 * @example
 * ```ts
 * const result = correctColor("#00ff40", {
 *   against: "#ff0000",
 *   strength: "strong",
 *   minContrast: 4.5,
 * });
 * console.log(result.corrected.hex, result.contrast?.passesAA);
 * ```
 */
export const correctColor = (
	color: ColorInput,
	options: CorrectionOptions = {},
): CorrectionResult => {
	const original = asHct(color);
	const profile = PROFILES[toStrength(options.strength)]!;
	const [minimumTone, maximumTone] = normalizeRange(
		options.toneRange ?? profile.toneRange,
	);
	const [minimumChroma, maximumChroma] = normalizeRange(
		options.chromaRange ?? profile.chromaRange,
	);
	const preserveGrayscale = options.preserveGrayscale ?? true;
	const role = toLayer(options.role);
	const fixedColor =
		options.against !== undefined ? asHct(options.against) : undefined;
	const hue =
		fixedColor !== undefined &&
		profile.maxHueShift > 0 &&
		original.chroma >= NEAR_GRAY_CHROMA &&
		fixedColor.chroma >= NEAR_GRAY_CHROMA
			? harmonizeHue(original.hue, fixedColor.hue, profile.maxHueShift)
			: original.hue;

	const tone = Math.min(maximumTone, Math.max(minimumTone, original.tone));
	const chroma =
		preserveGrayscale && original.chroma < NEAR_GRAY_CHROMA
			? original.chroma
			: Math.min(maximumChroma, Math.max(minimumChroma, original.chroma));

	let corrected =
		hue === original.hue && chroma === original.chroma && tone === original.tone
			? original
			: Hct.from(hue, chroma, tone, original.alpha);

	if (options.against !== undefined && options.minContrast !== undefined) {
		const adjustOptions: AdjustToneForContrastOptions = {
			toneRange: options.contrastToneRange ?? [0, 100],
			step: options.step ?? 1,
			...(options.role !== undefined ? { role: options.role } : {}),
			...(options.prefer !== undefined ? { prefer: options.prefer } : {}),
			...(options.backdrop !== undefined ? { backdrop: options.backdrop } : {}),
		};

		corrected = adjustToneForContrast(
			corrected,
			options.against,
			options.minContrast,
			adjustOptions,
		);
	}

	const contrastOptions: ContrastOptions =
		options.backdrop !== undefined ? { backdrop: options.backdrop } : {};
	const contrast =
		options.against !== undefined
			? role === Layer.Upper
				? getContrastReport(corrected, options.against, contrastOptions)
				: getContrastReport(options.against, corrected, contrastOptions)
			: undefined;

	return {
		original,
		corrected,
		changed:
			original.hue !== corrected.hue ||
			original.chroma !== corrected.chroma ||
			original.tone !== corrected.tone ||
			original.alpha !== corrected.alpha,
		tone: { from: original.tone, to: corrected.tone },
		chroma: { from: original.chroma, to: corrected.chroma },
		...(contrast !== undefined ? { contrast } : {}),
	};
};
