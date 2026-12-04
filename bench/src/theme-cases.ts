import {
	argbFromHex,
	themeFromSourceColor,
} from "@material/material-color-utilities";
import {
	Color as PanmdaaColor,
	SchemeTonalSpot as PanmdaaSchemeTonalSpot,
} from "@panmdaa/colors";

import { createTheme, SchemeTonalSpot } from "../../src/theme/index.js";
import type { ThemeColorScheme } from "../../src/theme/index.js";
import type { BenchmarkCase } from "./cases";

type PanmdaaScheme = InstanceType<typeof PanmdaaSchemeTonalSpot>;

const roleNames = [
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
] as const satisfies readonly (
	keyof ThemeColorScheme &
		keyof PanmdaaScheme["colors"]
)[];

const seeds = [
	"#6750a4",
	"#006874",
	"#b3261e",
	"#386a20",
	"#8c4a60",
	"#00639b",
	"#745b00",
	"#49454f",
] as const;

function createSeedCycle(): () => (typeof seeds)[number] {
	let index = 0;
	return () => {
		const seed = seeds[index];
		if (seed === undefined)
			throw new RangeError("Theme seeds cannot be empty.");
		index = (index + 1) % seeds.length;
		return seed;
	};
}

function resolveKolorizerRoles(scheme: ThemeColorScheme): number[] {
	return roleNames.map((role) => scheme[role].toArgb());
}

export function createKolorizerTheme(seed: string): number[] {
	const theme = createTheme(seed, { scheme: SchemeTonalSpot });
	return [
		...resolveKolorizerRoles(theme.schemes.light),
		...resolveKolorizerRoles(theme.schemes.dark),
	];
}

export function createMaterialTheme(seed: string): number[] {
	const theme = themeFromSourceColor(argbFromHex(seed));
	return [
		...roleNames.map((role) => theme.schemes.light[role]),
		...roleNames.map((role) => theme.schemes.dark[role]),
	];
}

function resolvePanmdaaRoles(scheme: PanmdaaScheme): number[] {
	return roleNames.map((role) =>
		scheme.colors[role]().getArgb(scheme),
	);
}

export function createPanmdaaTheme(seed: `#${string}`): number[] {
	const source = PanmdaaColor.fromHex(seed).toHct();
	const light = new PanmdaaSchemeTonalSpot(source, false, 0);
	const dark = new PanmdaaSchemeTonalSpot(source, true, 0);
	return [...resolvePanmdaaRoles(light), ...resolvePanmdaaRoles(dark)];
}

export function createThemeBenchmarkCases(): BenchmarkCase[] {
	const nextKolorizerSeed = createSeedCycle();
	const nextMaterialSeed = createSeedCycle();
	const nextPanmdaaSeed = createSeedCycle();

	return [
		{
			name: "Kolorizer",
			run: () => createKolorizerTheme(nextKolorizerSeed()),
		},
		{
			name: "Material Color Utilities",
			run: () => createMaterialTheme(nextMaterialSeed()),
		},
		{
			name: "@panmdaa/colors",
			run: () => createPanmdaaTheme(nextPanmdaaSeed()),
		},
	];
}

export const commonThemeRoleCount = roleNames.length;
