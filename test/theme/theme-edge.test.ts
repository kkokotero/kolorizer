import { Hct } from "@kolorizer/hct";
import {
	createTheme,
	createTonalPalette,
	Scheme,
	SchemeCmf,
	SchemeContent,
	SchemeCool,
	SchemeExpressive,
	SchemeFidelity,
	SchemeFruitSalad,
	SchemeHighContrast,
	SchemeMonochrome,
	SchemeMuted,
	SchemeNeutral,
	SchemeRainbow,
	SchemeSoft,
	SchemeTonalSpot,
	SchemeVibrant,
	SchemeWarm,
	TonalPalette,
	type ThemePaletteName,
	type ThemePaletteSeeds,
	type ThemeSchemeConstructor,
} from "@kolorizer/theme";
import { describe, expect, it } from "vitest";

const VARIANTS: ReadonlyArray<{
	name: string;
	scheme: ThemeSchemeConstructor;
}> = [
	{ name: "monochrome", scheme: SchemeMonochrome },
	{ name: "neutral", scheme: SchemeNeutral },
	{ name: "tonal-spot", scheme: SchemeTonalSpot },
	{ name: "vibrant", scheme: SchemeVibrant },
	{ name: "expressive", scheme: SchemeExpressive },
	{ name: "fidelity", scheme: SchemeFidelity },
	{ name: "content", scheme: SchemeContent },
	{ name: "rainbow", scheme: SchemeRainbow },
	{ name: "fruit-salad", scheme: SchemeFruitSalad },
	{ name: "cmf", scheme: SchemeCmf },
	{ name: "soft", scheme: SchemeSoft },
	{ name: "muted", scheme: SchemeMuted },
	{ name: "warm", scheme: SchemeWarm },
	{ name: "cool", scheme: SchemeCool },
	{ name: "high-contrast", scheme: SchemeHighContrast },
];

const SEEDS = ["#000000", "#ffffff", "#ff0000", "#00a884", "#6750a4"];

const ROLES = [
	"primary",
	"onPrimary",
	"primaryContainer",
	"onPrimaryContainer",
	"inversePrimary",
	"secondary",
	"onSecondary",
	"secondaryContainer",
	"onSecondaryContainer",
	"tertiary",
	"onTertiary",
	"tertiaryContainer",
	"onTertiaryContainer",
	"error",
	"onError",
	"errorContainer",
	"onErrorContainer",
	"background",
	"onBackground",
	"surface",
	"onSurface",
	"surfaceVariant",
	"onSurfaceVariant",
	"outline",
	"outlineVariant",
	"shadow",
	"scrim",
	"inverseSurface",
	"inverseOnSurface",
	"surfaceTint",
	"surfaceDim",
	"surfaceBright",
	"surfaceContainerLowest",
	"surfaceContainerLow",
	"surfaceContainer",
	"surfaceContainerHigh",
	"surfaceContainerHighest",
] as const;

describe("tonal palette edge cases", () => {
	it("rejects non-finite constructor arguments", () => {
		expect(() => new TonalPalette(Number.NaN, 10)).toThrow(RangeError);
		expect(() => new TonalPalette(10, Number.POSITIVE_INFINITY)).toThrow(
			RangeError,
		);
	});

	it("normalizes hue and chroma at construction", () => {
		const palette = new TonalPalette(-10, -5);

		expect(palette.hue).toBe(350);
		expect(palette.chroma).toBe(0);
		expect(new TonalPalette(370, 20).hue).toBe(10);
	});

	it("reuses the same color for clamped tones", () => {
		const palette = createTonalPalette("#6750a4");

		expect(palette.getTone(-10)).toBe(palette.getTone(0));
		expect(palette.getTone(110)).toBe(palette.getTone(100));
	});

	it("accepts an HCT seed as well as a hexadecimal seed", () => {
		const seed = Hct.hex("#6750a4");
		const fromHct = createTonalPalette(seed);
		const fromHex = createTonalPalette("#6750a4");

		expect(fromHct.hue).toBeCloseTo(seed.hue, 10);
		expect(fromHct.chroma).toBeCloseTo(seed.chroma, 10);
		expect(fromHct.getTone(40).hex.hex).toBe(fromHex.getTone(40).hex.hex);
	});
});

describe("theme generation edge cases", () => {
	it("rejects every reserved additional palette name", () => {
		const reserved: ThemePaletteName[] = [
			"primary",
			"secondary",
			"tertiary",
			"neutral",
			"neutralVariant",
			"error",
		];

		for (const name of reserved) {
			expect(() =>
				createTheme("#6750a4", {
					additionalPaletteSeeds: { [name]: "#00a884" },
				}),
			).toThrow(TypeError);
		}
	});

	it("converts string source colors and keeps the seed first", () => {
		class ExposedScheme extends Scheme {
			get sources(): readonly Hct[] {
				return this.sourceColors;
			}

			get tertiarySourceColor(): Hct {
				return this.tertiarySource;
			}
		}

		const theme = createTheme("#6750a4", {
			scheme: ExposedScheme,
			sourceColors: ["#00a884", Hct.hex("#b3261e")],
		});
		const light = theme.schemes.light as ExposedScheme;

		expect(light.sources).toHaveLength(3);
		expect(light.sources[0]?.hex.hex).toBe("#6750a4");
		expect(light.sources[1]?.hex.hex).toBe("#00a884");
		expect(light.sources[2]?.hex.hex).toBe("#b3261e");
		expect(light.tertiarySourceColor.hex.hex).toBe("#00a884");
	});

	it("falls back to the seed when no second source color exists", () => {
		class ExposedScheme extends Scheme {
			get tertiarySourceColor(): Hct {
				return this.tertiarySource;
			}
		}

		const theme = createTheme("#6750a4", { scheme: ExposedScheme });

		expect(
			(theme.schemes.light as ExposedScheme).tertiarySourceColor.toArgb(),
		).toBe(Hct.hex("#6750a4").toArgb());
	});

	it("caches scaled palettes and rejects unknown names", () => {
		class ExposedScheme extends Scheme {
			paletteFor(name: string, multiplier = 1) {
				return this.palette(name, multiplier);
			}
		}

		const theme = createTheme("#6750a4", { scheme: ExposedScheme });
		const scheme = theme.schemes.light as ExposedScheme;
		const plain = scheme.paletteFor("primary");
		const scaled = scheme.paletteFor("primary", 2);

		expect(scheme.paletteFor("primary")).toBe(plain);
		expect(scheme.paletteFor("primary", 2)).toBe(scaled);
		expect(scaled.chroma).toBeCloseTo(plain.chroma * 2, 10);
		expect(() => scheme.paletteFor("missing")).toThrow(RangeError);
	});

	it("lets non-primary palette seeds override variant definitions", () => {
		class DefinedScheme extends Scheme {
			protected override getSecondaryPaletteDefinition() {
				return [0, 0] as const;
			}
		}

		const theme = createTheme("#6750a4", {
			scheme: DefinedScheme,
			paletteSeeds: { secondary: "#00a884" },
		});

		expect(theme.palettes.secondary.hue).toBeCloseTo(
			Hct.hex("#00a884").hue,
			10,
		);
	});

	it("always derives the primary palette from the theme seed", () => {
		const theme = createTheme("#6750a4", {
			// The public type excludes `primary`; this checks runtime behavior.
			paletteSeeds: { primary: "#ff0000" } as unknown as ThemePaletteSeeds,
		});

		expect(theme.palettes.primary.hue).toBeCloseTo(Hct.hex("#6750a4").hue, 10);
	});
});

describe("scheme robustness across variants and seeds", () => {
	it.each(VARIANTS)(
		"renders finite roles for $name on every seed",
		({ scheme }) => {
			for (const seed of SEEDS) {
				const { light, dark } = createTheme(seed, { scheme }).schemes;

				for (const colorScheme of [light, dark]) {
					const roles = colorScheme as unknown as Record<string, Hct>;

					for (const role of ROLES) {
						const color = roles[role]!;

						expect(/^#[0-9a-f]{6}$/.test(color.hex.hex)).toBe(true);
						expect(Number.isFinite(color.hue)).toBe(true);
						expect(Number.isFinite(color.chroma)).toBe(true);
						expect(color.tone).toBeGreaterThanOrEqual(0);
						expect(color.tone).toBeLessThanOrEqual(100);
					}
				}

				expect(light.surface.tone).toBeGreaterThan(dark.surface.tone);
			}
		},
	);

	it("provides every base role without a variant", () => {
		const { light, dark } = createTheme("#6750a4", { scheme: Scheme }).schemes;

		for (const scheme of [light, dark]) {
			expect(scheme.primary.hex.hex).toMatch(/^#[0-9a-f]{6}$/);
			expect(scheme.onPrimary.hex.hex).toMatch(/^#[0-9a-f]{6}$/);
			expect(scheme.surface.hex.hex).toMatch(/^#[0-9a-f]{6}$/);
			expect(scheme.onSurface.hex.hex).toMatch(/^#[0-9a-f]{6}$/);
			expect(scheme.surfaceTint.toArgb()).toBe(scheme.primary.toArgb());
		}
	});
});
