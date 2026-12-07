/**
 * JSON serialization of the public color-format set.
 *
 * @module formats/serialization
 */

import type {
	ArgbChannels,
	HctChannels,
	HslaChannels,
	HslChannels,
	RgbChannels,
	RgbaChannels,
} from "./types";

/**
 * All public color formats exposed by an HCT instance.
 *
 * The shape is used both as the return type of `Hct#toJSON` and as the input
 * contract for {@link serializeColorFormats}. Values are either plain strings
 * or channel objects, so the whole set can be serialized with `JSON.stringify`.
 */
export type HctFormatSet = {
	hct: HctChannels;
	rgb: RgbChannels;
	rgba: RgbaChannels;
	argb: ArgbChannels;
	hex: string;
	hexa: string;
	hsl: HslChannels;
	hsla: HslaChannels;
};

/**
 * Collects the supported color formats into a stable, JSON-friendly object.
 *
 * Each source getter is read exactly once so that expensive lazily computed
 * values (such as the packed RGB cache) are only produced when serialization
 * is requested. The explicit field list also guarantees a deterministic key
 * order in the serialized output.
 *
 * @param color - Any object implementing the {@link HctFormatSet} contract,
 * typically an {@link Hct} instance.
 * @returns A new object with the same values but a fixed property order.
 */
export const serializeColorFormats = (color: HctFormatSet): HctFormatSet => ({
	hct: color.hct,
	rgb: color.rgb,
	rgba: color.rgba,
	argb: color.argb,
	hex: color.hex,
	hexa: color.hexa,
	hsl: color.hsl,
	hsla: color.hsla,
});
