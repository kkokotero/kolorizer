import { expect, test } from "vitest";

import { benchmarkOptions } from "./benchmark-options";
import { createBenchmarkComparisons } from "./cases";

const [hexToHct, hctToArgb, contrastRatio] = createBenchmarkComparisons();

test("HEX to HCT conversion", async ({ bench }) => {
	const results = await bench.compare(
		...hexToHct.cases.map(({ name, run }) => bench(name, run)),
		benchmarkOptions,
	);
	expect(results.get("Kolorizer").throughput.mean).toBeGreaterThan(0);
	expect(
		results.get("Material Color Utilities").throughput.mean,
	).toBeGreaterThan(0);
});

test("HCT to ARGB conversion", async ({ bench }) => {
	const results = await bench.compare(
		...hctToArgb.cases.map(({ name, run }) => bench(name, run)),
		benchmarkOptions,
	);
	expect(results.get("Kolorizer").throughput.mean).toBeGreaterThan(0);
	expect(
		results.get("Material Color Utilities").throughput.mean,
	).toBeGreaterThan(0);
});

test("WCAG 2.1 contrast ratio", async ({ bench }) => {
	const results = await bench.compare(
		...contrastRatio.cases.map(({ name, run }) => bench(name, run)),
		benchmarkOptions,
	);
	expect(results.get("Kolorizer").throughput.mean).toBeGreaterThan(0);
	expect(
		results.get("Material Color Utilities").throughput.mean,
	).toBeGreaterThan(0);
	expect(results.get("@panmdaa/colors").throughput.mean).toBeGreaterThan(0);
	expect(results.get("Color.js").throughput.mean).toBeGreaterThan(0);
});
