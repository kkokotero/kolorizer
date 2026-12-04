import { getContrastRatio } from "@kolorizer/contrast";
import { Hct } from "@kolorizer/hct";
import {
	DarkScheme,
	LightScheme,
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
	Scheme,
	SchemeTonalSpot,
	SchemeVibrant,
	SchemeWarm,
	createTheme,
	createTonalPalette,
} from "@kolorizer/theme";
import type { ThemeSchemeConstructor } from "@kolorizer/theme";
import { describe, expect, it } from "vitest";

const variantFixtures: Array<{
	name: string;
	scheme: ThemeSchemeConstructor;
	lightPrimary: string;
	darkPrimary: string;
	lightOnPrimary: string;
	lightSecondary: string;
	lightTertiary: string;
}> = [
	{
		name: "monochrome",
		scheme: SchemeMonochrome,
		lightPrimary: "#535353",
		darkPrimary: "#a3a3a3",
		lightOnPrimary: "#e3e3e3",
		lightSecondary: "#5f5f5f",
		lightTertiary: "#535353",
	},
	{
		name: "neutral",
		scheme: SchemeNeutral,
		lightPrimary: "#56515a",
		darkPrimary: "#a8a0ab",
		lightOnPrimary: "#eae1ec",
		lightSecondary: "#625e62",
		lightTertiary: "#554f6a",
	},
	{
		name: "tonal-spot",
		scheme: SchemeTonalSpot,
		lightPrimary: "#604978",
		darkPrimary: "#b09ac4",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#665b70",
		lightTertiary: "#72455c",
	},
	{
		name: "vibrant",
		scheme: SchemeVibrant,
		lightPrimary: "#741fc1",
		darkPrimary: "#c388ff",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#8442a1",
		lightTertiary: "#942d40",
	},
	{
		name: "expressive",
		scheme: SchemeExpressive,
		lightPrimary: "#674090",
		darkPrimary: "#b696d3",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#4b6647",
		lightTertiary: "#285e17",
	},
	{
		name: "fidelity",
		scheme: SchemeFidelity,
		lightPrimary: "#674090",
		darkPrimary: "#bc90e7",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#6a587a",
		lightTertiary: "#5d5300",
	},
	{
		name: "content",
		scheme: SchemeContent,
		lightPrimary: "#674090",
		darkPrimary: "#bc90e7",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#6a587a",
		lightTertiary: "#88355b",
	},
	{
		name: "rainbow",
		scheme: SchemeRainbow,
		lightPrimary: "#674090",
		darkPrimary: "#bc90e8",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#665b70",
		lightTertiary: "#72455c",
	},
	{
		name: "fruit-salad",
		scheme: SchemeFruitSalad,
		lightPrimary: "#0b5399",
		darkPrimary: "#70a4f0",
		lightOnPrimary: "#d7e4ff",
		lightSecondary: "#3e6091",
		lightTertiary: "#62477e",
	},
	{
		name: "cmf",
		scheme: SchemeCmf,
		lightPrimary: "#674090",
		darkPrimary: "#b68be2",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#6a587a",
		lightTertiary: "#62477d",
	},
	{
		name: "soft",
		scheme: SchemeSoft,
		lightPrimary: "#5d4c6d",
		darkPrimary: "#ae9dbb",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#655c6b",
		lightTertiary: "#5f4d5f",
	},
	{
		name: "muted",
		scheme: SchemeMuted,
		lightPrimary: "#594f60",
		darkPrimary: "#ab9eb2",
		lightOnPrimary: "#eddff4",
		lightSecondary: "#635d66",
		lightTertiary: "#59505b",
	},
	{
		name: "warm",
		scheme: SchemeWarm,
		lightPrimary: "#5a4982",
		darkPrimary: "#ab9bcd",
		lightOnPrimary: "#eadeff",
		lightSecondary: "#605c75",
		lightTertiary: "#69476a",
	},
	{
		name: "cool",
		scheme: SchemeCool,
		lightPrimary: "#544b80",
		darkPrimary: "#a69dcb",
		lightOnPrimary: "#e7dfff",
		lightSecondary: "#6e5871",
		lightTertiary: "#6b4763",
	},
	{
		name: "high-contrast",
		scheme: SchemeHighContrast,
		lightPrimary: "#7800d0",
		darkPrimary: "#c388ff",
		lightOnPrimary: "#f0dcff",
		lightSecondary: "#6d41cd",
		lightTertiary: "#901691",
	},
];

describe("tonal palettes", () => {
	it("renders on demand, clamps tones, and reuses cached colors", () => {
		const palette = createTonalPalette("#6750a4");

		expect(palette.getTone(40)).toBe(palette.getTone(40));
		expect(palette.getTone(-1)).toBe(palette.getTone(0));
		expect(palette.getTone(101)).toBe(palette.getTone(100));
		expect(palette.getTone(0).hex.hex).toBe("#000000");
		expect(palette.getTone(100).hex.hex).toBe("#ffffff");
	});

	it("rejects non-finite tones instead of caching invalid colors", () => {
		const palette = createTonalPalette("#6750a4");

		expect(() => palette.getTone(Number.NaN)).toThrow(RangeError);
		expect(() => palette.getTone(Number.POSITIVE_INFINITY)).toThrow(RangeError);
	});
});

describe("theme generation", () => {
	it("provides light and dark semantic roles from a single seed", () => {
		const theme = createTheme("#6750a4");
		const { light, dark } = theme.schemes;

		expect(light.mode).toBe("light");
		expect(dark.mode).toBe("dark");
		expect(light).toBeInstanceOf(LightScheme);
		expect(dark).toBeInstanceOf(DarkScheme);
		expect(light.seed.toArgb()).toBe(Hct.hex("#6750a4").toArgb());
		expect(light.primary.tone).toBe(40);
		expect(dark.primary.tone).toBe(80);
		expect(light.surface.tone).toBe(98);
		expect(dark.surface.tone).toBe(6);
		expect(theme.palettes.tertiary.hue).toBe(
			(Hct.hex("#6750a4").hue + 60) % 360,
		);
	});

	it("keeps foreground and container text roles above AA contrast", () => {
		const { light, dark } = createTheme("#6750a4").schemes;
		const pairs = [
			[light.primary, light.onPrimary],
			[light.primaryContainer, light.onPrimaryContainer],
			[light.secondary, light.onSecondary],
			[light.tertiary, light.onTertiary],
			[light.error, light.onError],
			[light.surface, light.onSurface],
			[dark.primary, dark.onPrimary],
			[dark.primaryContainer, dark.onPrimaryContainer],
			[dark.secondary, dark.onSecondary],
			[dark.tertiary, dark.onTertiary],
			[dark.error, dark.onError],
			[dark.surface, dark.onSurface],
		] as const;

		for (const [background, foreground] of pairs) {
			expect(getContrastRatio(foreground, background)).toBeGreaterThanOrEqual(
				4.5,
			);
		}
	});

	it("overrides only the requested palette seeds", () => {
		const theme = createTheme("#6750a4", {
			paletteSeeds: { secondary: "#00a884", error: "#b3261e" },
		});

		expect(theme.palettes.secondary.hue).toBe(Hct.hex("#00a884").hue);
		expect(theme.palettes.error.hue).toBe(Hct.hex("#b3261e").hue);
		expect(theme.palettes.primary.hue).toBe(Hct.hex("#6750a4").hue);
	});

	it("adds named palettes shared by both schemes", () => {
		class BrandScheme extends Scheme {
			override get primary() {
				return this.tone("brand", 35, 85);
			}
		}

		const theme = createTheme("#6750a4", {
			scheme: BrandScheme,
			additionalPaletteSeeds: {
				brand: "#00a884",
				campaign: "#b3261e",
			},
		});
		const brandPalette = theme.palettes["brand"];
		const campaignPalette = theme.palettes["campaign"];
		if (brandPalette === undefined || campaignPalette === undefined) {
			throw new Error("Expected custom palettes to be available.");
		}

		expect(theme.schemes.light.palettes["brand"]).toBe(brandPalette);
		expect(theme.schemes.dark.palettes["brand"]).toBe(brandPalette);
		expect(theme.schemes.light.primary).toBe(brandPalette.getTone(35));
		expect(theme.schemes.dark.primary).toBe(brandPalette.getTone(85));
		expect(campaignPalette.getTone(40).hex.hex).not.toBe(
			brandPalette.getTone(40).hex.hex,
		);
	});

	it("rejects additional palette names that conflict with built-in palettes", () => {
		expect(() =>
			createTheme("#6750a4", {
				additionalPaletteSeeds: { primary: "#00a884" },
			}),
		).toThrow(TypeError);
	});

	it("reports missing custom palette names from scheme getters", () => {
		class InvalidScheme extends Scheme {
			override get primary() {
				return this.tone("missing", 40, 80);
			}
		}
		const theme = createTheme("#6750a4", { scheme: InvalidScheme });

		expect(() => theme.schemes.light.primary).toThrow(RangeError);
	});

	it("accepts an HCT instance as the primary seed", () => {
		const seed = Hct.hex("#6750a4");

		expect(createTheme(seed).palettes.primary.hue).toBe(seed.hue);
	});

	it("customizes selected roles by overriding Scheme getters", () => {
		class BrandScheme extends Scheme {
			override get primary() {
				return this.palettes.primary.getTone(this.mode === "light" ? 35 : 85);
			}
		}

		const theme = createTheme("#6750a4", { scheme: BrandScheme });

		expect(theme.schemes.light).toBeInstanceOf(BrandScheme);
		expect(theme.schemes.dark).toBeInstanceOf(BrandScheme);
		expect(theme.schemes.light.primary.tone).toBe(35);
		expect(theme.schemes.dark.primary.tone).toBe(85);
		expect(theme.schemes.light.secondary.tone).toBe(40);
	});

	it("reuses inherited variant helpers in custom schemes", () => {
		class BrandScheme extends Scheme {
			override get primary() {
				return this.variantTone("primary", this.isDark ? 85 : 35);
			}
		}

		const theme = createTheme("#6750a4", { scheme: BrandScheme });

		expect(theme.schemes.light.primary.tone).toBeCloseTo(35, 0);
		expect(theme.schemes.dark.primary.tone).toBeCloseTo(85, 0);
	});
});

describe("built-in color variants", () => {
	it.each(variantFixtures)(
		"matches reference roles for $name",
		({
			scheme,
			lightPrimary,
			darkPrimary,
			lightOnPrimary,
			lightSecondary,
			lightTertiary,
		}) => {
			const theme = createTheme("#744c9d", { scheme });
			const { light, dark } = theme.schemes;

			expect(light).toBeInstanceOf(Scheme);
			expect(dark).toBeInstanceOf(Scheme);
			expect(light.primary.hex.hex).toBe(lightPrimary);
			expect(dark.primary.hex.hex).toBe(darkPrimary);
			expect(light.onPrimary.hex.hex).toBe(lightOnPrimary);
			expect(light.secondary.hex.hex).toBe(lightSecondary);
			expect(light.tertiary.hex.hex).toBe(lightTertiary);
		},
	);

	it("generates mode-specific palettes and accepts a second CMF source", () => {
		const tonalSpot = createTheme("#744c9d", { scheme: SchemeTonalSpot });
		expect(tonalSpot.schemes.light.palettes.primary.chroma).toBe(32);
		expect(tonalSpot.schemes.dark.palettes.primary.chroma).toBe(26);

		const secondSource = Hct.hex("#00a884");
		const cmf = createTheme("#6750a4", {
			scheme: SchemeCmf,
			sourceColors: [secondSource],
			paletteSeeds: { secondary: "#b3261e" },
		});
		expect(cmf.schemes.light.palettes.tertiary.hue).toBe(secondSource.hue);
		expect(cmf.schemes.dark.palettes.tertiary.chroma).toBe(secondSource.chroma);
		expect(cmf.schemes.light.palettes.secondary.hue).toBe(
			Hct.hex("#b3261e").hue,
		);
	});
});
