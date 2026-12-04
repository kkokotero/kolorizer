import {
	Contrast as MaterialContrast,
	Hct as MaterialHct,
	argbFromHex,
} from "@material/material-color-utilities";
import { Color as PanmdaaColor, Hct as PanmdaaHct } from "@panmdaa/colors";
import Color from "colorjs.io";
import { getContrastRatio } from "../../src/contrast/index.js";
import { Hct } from "../../src/hct/index.js";

export const kolorizerHctFromHex = (hex: string) => Hct.hex(hex);

export const materialHctFromHex = (hex: string) =>
	MaterialHct.fromInt(argbFromHex(hex));

export const panmdaaHctFromHex = (hex: `#${string}`) =>
	PanmdaaColor.fromHex(hex).toHct();

export const kolorizerArgbFromHct = (
	hue: number,
	chroma: number,
	tone: number,
): number => Hct.from(hue, chroma, tone).toArgb();

export const materialArgbFromHct = (
	hue: number,
	chroma: number,
	tone: number,
): number => MaterialHct.from(hue, chroma, tone).toInt();

export const panmdaaArgbFromHct = (
	hue: number,
	chroma: number,
	tone: number,
): number => PanmdaaHct.from(hue, chroma, tone).toInt();

export const kolorizerContrastRatio = (foreground: string, background: string) =>
	getContrastRatio(foreground, background);

export const materialContrastRatio = (
	foreground: string,
	background: string,
): number => {
	const foregroundTone = MaterialHct.fromInt(argbFromHex(foreground)).tone;
	const backgroundTone = MaterialHct.fromInt(argbFromHex(background)).tone;
	return MaterialContrast.ratioOfTones(foregroundTone, backgroundTone);
};

export const panmdaaContrastRatio = (
	foreground: `#${string}`,
	background: `#${string}`,
): number => PanmdaaColor.fromHex(foreground).contrastWith(background);

export const colorJsContrastRatio = (
	foreground: string,
	background: string,
): number =>
	new Color(foreground).contrast(new Color(background), "WCAG21");
