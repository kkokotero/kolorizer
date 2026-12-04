/**
 * Public entry point for the HCT color module.
 *
 * HCT stands for Hue, Chroma, Tone. It is a perceptually motivated color space
 * derived from CAM16 (for hue and chroma) and CIE L* (for tone). Because the
 * coordinates track human perception, hue and chroma stay visually stable when
 * tone changes, which makes the space well suited for building accessible
 * color palettes and tonal scales.
 *
 * Consumers normally create colors through the static factories on
 * {@link Hct} (`from`, `rgb`, `hex`, and `argb`) and then read one of the
 * format getters (`hct`, `rgb`, `rgba`, `argb`, `hex`, `hexa`, `hsl`, `hsla`)
 * to convert the color into another representation.
 *
 * @example
 * ```ts
 * import { Hct } from "kolorizer";
 *
 * const color = Hct.from(240, 48, 50);
 *
 * console.log(color.hct); // { h: 240, c: ..., t: 50 }
 * console.log(color.hex.hex); // opaque hex string
 * ```
 *
 * @packageDocumentation
 */

/** Re-exports the {@link Hct} class as the module's only public API surface. */
export { Hct } from "./hct";
