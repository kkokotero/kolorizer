/**
 * Immutable HCT color value object.
 *
 * `Hct` is the public façade over the scalar core in `src/internal/core`. RGB is
 * resolved eagerly in the factories and stored as a read-only packed ARGB
 * integer, so no getter mutates state and no heavy work happens at module load.
 * The class keeps hue, chroma and tone stable when the tone changes, which
 * makes it well suited to tonal palettes and accessible color systems.
 *
 * @module hct
 *
 * @example
 * ```ts
 * import { Hct } from "kolorizer/hct";
 *
 * const brand = Hct.hex("#0be07d");
 * const darker = brand.with({ t: 40 });
 * console.log(darker.hex.hex);
 * ```
 */

import {
	argbFromHex,
	argbFromRgb,
	clamp,
	hexFromArgb,
	hexaFromArgb,
	luminanceFromTone,
} from "../internal/core/channels";
import { decodeHctFromArgb, encodeHctDetailed } from "../internal/core/hct";
import { gammaCompressSrgbChannel } from "./color-science/srgb";
import { normalizeHct } from "./coordinates";
import { unpackHsl } from "./formats/hsl";
import { unpackArgb, unpackRgb, unpackRgba } from "./formats/packed-rgb";
import {
	serializeColorFormats,
	type HctFormatSet,
} from "./formats/serialization";
import type {
	ArgbChannels,
	HctChannels,
	HslaChannels,
	HslChannels,
	RgbChannels,
	RgbaChannels,
} from "./formats/types";



/**
 * An immutable color in HCT with lazily formatted output objects.
 *
 * Instances are created through the static factories and never change. Methods
 * that alter a coordinate return a new instance. Hue is wrapped into
 * `[0, 360)`, chroma is floored at zero and tone is clamped to `[0, 100]`;
 * chroma is reduced automatically when the color falls outside sRGB.
 */
export class Hct {
	private constructor(
		/** Hue angle in degrees, in `[0, 360)`. */
		readonly hue: number,
		/** CAM16 chroma, reduced to the largest value that fits sRGB. */
		readonly chroma: number,
		/** CIE L* tone in `[0, 100]`. */
		readonly tone: number,
		/** Opacity in `[0, 1]`. */
		readonly alpha: number,
		private readonly packedArgb: number,
	) {}

	/**
	 * Creates a color from HCT coordinates.
	 *
	 * @param hue - Hue angle in degrees; values outside `[0, 360)` are wrapped.
	 * @param chroma - Requested CAM16 chroma; out-of-gamut values are reduced.
	 * @param tone - CIE L* tone in `[0, 100]`.
	 * @param alpha - Opacity in `[0, 1]`. Defaults to `1`.
	 * @returns A new immutable color.
	 *
	 * @example
	 * ```ts
	 * Hct.from(200, 40, 60).hct; // { h: 200, c: ..., t: 60 }
	 * ```
	 */
	static from(hue: number, chroma: number, tone: number, alpha = 1): Hct {
		const coordinates = normalizeHct(hue, chroma, tone);
		// Fast path: achromatic colors need no CAM16 gamut solving.
		if (coordinates.c === 0) {
			const y = luminanceFromTone(coordinates.t);
			const gray = gammaCompressSrgbChannel(y);
			const argb =
				((clamp(Math.round(alpha * 255), 0, 255) & 255) << 24) |
				((gray & 255) << 16) |
				((gray & 255) << 8) |
				(gray & 255);
			return new Hct(coordinates.h, 0, coordinates.t, alpha, argb);
		}
		const encoded = encodeHctDetailed(
			coordinates.h,
			coordinates.c,
			coordinates.t,
			alpha,
		);
		return new Hct(
			coordinates.h,
			encoded.chroma,
			coordinates.t,
			alpha,
			encoded.argb,
		);
	}

	/**
	 * Creates a color from 8-bit sRGB channels, preserving the exact source
	 * bytes when the color is rendered again.
	 *
	 * @param red - Red channel, clamped and rounded to `[0, 255]`.
	 * @param green - Green channel, clamped and rounded to `[0, 255]`.
	 * @param blue - Blue channel, clamped and rounded to `[0, 255]`.
	 * @param alpha - Opacity in `[0, 1]`. Defaults to `1`.
	 * @returns A new immutable color.
	 */
	static rgb(red: number, green: number, blue: number, alpha = 1): Hct {
		const argb = argbFromRgb(red, green, blue, alpha);
		const decoded = decodeHctFromArgb(argb);
		return new Hct(decoded.hue, decoded.chroma, decoded.tone, alpha, argb);
	}

	/**
	 * Creates a color from a CSS hexadecimal string.
	 *
	 * Accepts `#rgb`, `#rgba`, `#rrggbb` and `#rrggbbaa`, with or without the
	 * leading `#`.
	 *
	 * @param hex - Hexadecimal color string.
	 * @returns A new immutable color.
	 */
	static hex(hex: string): Hct {
		return Hct.fromArgb(argbFromHex(hex));
	}

	/**
	 * Creates a color from a packed unsigned ARGB integer.
	 *
	 * @param argbValue - Packed integer in `0xAARRGGBB` form.
	 * @returns A new immutable color.
	 *
	 * @example
	 * ```ts
	 * Hct.argb(0xff336699); // opaque #336699
	 * ```
	 */
	static argb(argbValue: number): Hct {
		return Hct.fromArgb(argbValue);
	}

	/**
	 * Creates an Hct instance directly from a packed ARGB integer, skipping the
	 * redundant byte extraction and re-encoding that `rgb` performs. The alpha
	 * channel is read from the high byte of the packed integer.
	 *
	 * @param argbValue - Packed integer in `0xAARRGGBB` form.
	 * @returns A new immutable color.
	 */
	static fromArgb(argbValue: number): Hct {
		const decoded = decodeHctFromArgb(argbValue);
		const alpha = ((argbValue >>> 24) & 255) / 255;
		return new Hct(decoded.hue, decoded.chroma, decoded.tone, alpha, argbValue);
	}

	/**
	 * Returns a copy with selected HCT coordinates or opacity replaced.
	 *
	 * @param overrides - Partial coordinates: `h`, `c`, `t` in HCT units and `a`
	 * as normalized opacity. Omitted fields keep their current value.
	 * @returns A new color; the receiver is unchanged.
	 */
	with(overrides: { h?: number; c?: number; t?: number; a?: number }): Hct {
		return Hct.from(
			overrides.h ?? this.hue,
			overrides.c ?? this.chroma,
			overrides.t ?? this.tone,
			overrides.a ?? this.alpha,
		);
	}

	/** Alpha and RGB channels, with alpha encoded from 0 to 255. */
	get argb(): ArgbChannels {
		return unpackArgb(this.packedArgb & 0xffffff, this.alpha);
	}

	/** Opaque lowercase hex string (`#rrggbb`). */
	get hex(): { hex: string } {
		return { hex: hexFromArgb(this.packedArgb) };
	}

	/** Hex string including the alpha byte (`#rrggbbaa`). */
	get hexa(): { hexa: string } {
		return { hexa: hexaFromArgb(this.packedArgb) };
	}

	/** Opaque sRGB channels as 8-bit integers. */
	get rgb(): RgbChannels {
		return unpackRgb(this.packedArgb);
	}

	/** sRGB channels plus normalized alpha rounded to three decimals. */
	get rgba(): RgbaChannels {
		return unpackRgba(this.packedArgb, this.alpha);
	}

	/** HSL channels as rounded degrees and percentages. */
	get hsl(): HslChannels {
		return unpackHsl(this.packedArgb);
	}

	/** HSL channels plus normalized alpha rounded to three decimals. */
	get hsla(): HslaChannels {
		return { ...this.hsl, a: Number(this.alpha.toFixed(3)) };
	}

	/** HCT coordinates, with chroma already reduced to fit sRGB. */
	get hct(): HctChannels {
		return { h: this.hue, c: this.chroma, t: this.tone };
	}

	/**
	 * Returns the packed ARGB representation directly, without allocating an
	 * intermediate channels object.
	 *
	 * @returns Packed integer in `0xAARRGGBB` form.
	 */
	toArgb(): number {
		return this.packedArgb;
	}

	/** Hex string with alpha only when the color is translucent. */
	toString(): string {
		return this.alpha < 1 ? this.hexa.hexa : this.hex.hex;
	}

	/** Every supported color format in one JSON-serializable object. */
	toJSON(): HctFormatSet {
		return serializeColorFormats(this);
	}
}
