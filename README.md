<img src="./misc/banner.svg" alt="Kolorizer" />

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license" /></a>
  <a href="https://www.npmjs.com/package/kolorizer"><img src="https://img.shields.io/npm/v/kolorizer.svg" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/kolorizer"><img src="https://img.shields.io/npm/dm/kolorizer.svg" alt="monthly downloads" /></a>
</p>

# Kolorizer

Kolorizer is a small color library built around one idea: you should be able to
make a color lighter or darker without it turning into a different color. The
main type, `Hct`, keeps hue and chroma visually steady as tone changes, which is
exactly what you want for tonal scales and UI states.

Around that, it handles the unglamorous parts: WCAG contrast checks, contrast
repair, alternative suggestions, and light/dark themes. It is ESM, synchronous,
and has no runtime dependencies. Import a subpath and leave the rest out of your
bundle.

## Install

```sh
npm install kolorizer
```

Node 18 or newer. The package is an ES module.

## Colors

`Hct` stores three coordinates: hue in degrees, chroma, and tone on the CIE L*
scale from 0 (black) to 100 (white). Instances are immutable, so changing a
coordinate gives you a new color.

```ts
import { Hct } from "kolorizer/hct";

const brand = Hct.hex("#0be07d");
const darker = brand.with({ t: 40 });

console.log(darker.hex.hex); // a darker green
console.log(brand.hex.hex); // #0be07d, unchanged
```

You can also start from coordinates or raw channels:

```ts
Hct.from(210, 40, 50); // hue, chroma, tone
Hct.rgb(17, 83, 219); // 8-bit sRGB channels
Hct.argb(0x80445566); // packed ARGB, alpha in the high byte
```

Read a color back as `hex`, `hexa`, `rgb`, `rgba`, `argb`, `hsl`, `hsla`, or
`hct`. Alpha survives conversions; hex strings include it only when the color is
translucent. `toArgb()` returns the packed integer, and `toJSON()` gives you
every format in one object.

Out-of-gamut chroma is reduced when a color is created, so hue and tone survive
even when the requested chroma does not fit sRGB.

## Contrast

Most of the time you want the report: ratio, AA/AAA checks, and separate checks
for large text and UI components.

```ts
import { getContrastReport, meetsContrast } from "kolorizer/contrast";

const report = getContrastReport("#10261b", "#ffffff");

console.log(report.ratio);
console.log(report.passesAA);
console.log(meetsContrast("#10261b", "#ffffff", 7));
```

If you just need a threshold, the constants are plain numbers that minifiers can
inline:

```ts
import { AA, AAA, LARGE, UI } from "kolorizer/contrast";

console.log(AA); // 4.5
```

Translucent colors are composited in layer order: `upper` over `under`, then
`under` over the backdrop (white by default). Pass `backdrop` when that matters.
Thresholds can be overridden per call with `thresholds`.

## Correction

`correctColorPair` softens both colors and adjusts one layer until the pair hits
a contrast target. Use `role` to pick that layer and `strength` to control how
much chroma and tone are softened.

```ts
import { correctColorPair } from "kolorizer/correction";

const result = correctColorPair("#00ff40", "#ff0000", {
	role: "upper",
	minContrast: 4.5,
	strength: "medium",
});

console.log(result.upper.corrected.hex.hex);
console.log(result.contrast.ratio);
console.log(result.contrast.passesAA);
```

For a single color against a fixed one, use `correctColor`:

```ts
import { correctColor } from "kolorizer/correction";

const result = correctColor("#0be07d", {
	against: "#ffffff",
	minContrast: 4.5,
	strength: "soft",
});

console.log(result.corrected.hex.hex);
console.log(result.contrast?.passesAA);
```

Strengths are `"soft"`, `"medium"`, and `"strong"`. Tune the comfort ranges with
`toneRange` and `chromaRange`, or pick a direction with `prefer`. If you prefer
numeric options, `Layer`, `Preference`, and `Strength` are exported from the
same module as plain `as const` objects.

The contrast solver inverts the WCAG equation directly instead of walking a tone
ladder. Cost does not depend on the requested ratio or a step size.

## Suggestions

`getContrastReport` tells you whether a pair works. `suggestContrastColors`
finds colors that do. Results are sorted by contrast ratio, deduplicated, and
tagged with how each candidate was generated.

```ts
import { suggestContrastColors } from "kolorizer/suggestions";

const alternatives = suggestContrastColors("#0be07d", {
	role: "upper",
	count: 5,
	minRatio: 4.5,
});

for (const suggestion of alternatives) {
	console.log(suggestion.hex, suggestion.ratio, suggestion.source);
}
```

Set `role: "under"` to get colors that sit beneath your input. There are also
`suggestContrastColor` for the single best option, `suggestContrastColorsBothWays`
for both directions at once, and `suggestContrastPair` for the best of each.

## Themes

`createTheme` takes one seed and gives you light and dark schemes plus the
tonal palettes behind them. Override the secondary, tertiary, neutral,
neutral-variant, or error palette without touching the defaults for the rest.

```ts
import { createTheme } from "kolorizer/theme";

const theme = createTheme("#6750a4", {
	paletteSeeds: { secondary: "#00a884" },
});

console.log(theme.schemes.light.primary.hex.hex);
console.log(theme.schemes.dark.surface.hex.hex);
```

Palettes render tones on demand and cache them, so asking for tone 40 twice
returns the same immutable `Hct` instance. `theme.palettes` holds the light-mode
palettes; each scheme also has its own `palettes` property.

To pick a different flavor, pass a scheme class:

```ts
import { createTheme, SchemeTonalSpot } from "kolorizer/theme";

const materialTheme = createTheme("#744c9d", { scheme: SchemeTonalSpot });
```

The built-in variants are `SchemeMonochrome`, `SchemeNeutral`,
`SchemeTonalSpot`, `SchemeVibrant`, `SchemeExpressive`, `SchemeFidelity`,
`SchemeContent`, `SchemeRainbow`, `SchemeFruitSalad`, `SchemeCmf`, `SchemeSoft`,
`SchemeMuted`, `SchemeWarm`, `SchemeCool`, and `SchemeHighContrast`.
`LightScheme` and `DarkScheme` are the plain defaults.

For your own roles, extend `Scheme` and override only what you need. Both
schemes are built with the same class:

```ts
import { createTheme, Scheme } from "kolorizer/theme";

class BrandScheme extends Scheme {
	override get primary() {
		return this.palettes.primary.getTone(this.mode === "light" ? 35 : 85);
	}
}

const brandTheme = createTheme("#6750a4", { scheme: BrandScheme });
```

Need more than the standard palettes? Add named ones; both schemes share them.

```ts
import { createTheme, Scheme } from "kolorizer/theme";

class ExtendedScheme extends Scheme {
	override get primary() {
		return this.tone("brand", 35, 85);
	}
}

const extendedTheme = createTheme("#6750a4", {
	scheme: ExtendedScheme,
	additionalPaletteSeeds: {
		brand: "#00a884",
		campaign: "#b3261e",
	},
});

console.log(
	extendedTheme.schemes.light.palettes["campaign"].getTone(40).hex.hex,
);
```

`SchemeCmf` can use extra source colors for its tertiary and error hues. Pass
them with `sourceColors`; the seed is always the first source.

```ts
import { createTheme, SchemeCmf } from "kolorizer/theme";

const cmfTheme = createTheme("#6750a4", {
	scheme: SchemeCmf,
	sourceColors: ["#00a884"],
});
```

## Color helpers

The math behind the theme variants is public too, so a custom scheme does not
have to reinvent it:

```ts
import {
	colorTemperature,
	fixDislikedColor,
	isDislikedColor,
	normalizeHue,
	rotateHue,
} from "kolorizer/theme";

normalizeHue(-30); // 330
rotateHue(100, [0, 200, 360], [20, -20]); // 120
colorTemperature("#ff0000") > colorTemperature("#0000ff"); // true
isDislikedColor("#9b9166"); // true
fixDislikedColor("#9b9166").tone; // 70
```

Also available: `piecewiseHue`, `piecewiseValue`, `errorPaletteHue`,
`analogousColors`, `complementColor`, and `createColorRelations`. The last one
caches 361 hue samples for one seed; the standalone functions build their own
cache on each call. Hue harmonization for correction is exported as
`harmonizeHue` from `kolorizer/correction`.

## Performance notes

- Public objects are thin wrappers. Numeric work happens in a small scalar core
  under `src/internal/core`, and core functions do not mutate module state.
- Hex parsing happens once at the API boundary; internal contrast math uses
  packed ARGB integers.
- Contrast correction and tone solving are O(1).
- Suggestions look at fourteen fixed candidates instead of a full tonal ladder.

Everything is synchronous. Subpath imports and `sideEffects: false` let bundlers
drop modules you never use.

## Development

```sh
npm test
npm run typecheck
npm run check
```

Benchmarks against other libraries live in [`bench/README.md`](./bench/README.md).

## License

Kolorizer is released under the [MIT License](./LICENSE).
