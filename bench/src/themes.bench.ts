import { expect, test } from "vitest";

import { benchmarkOptions } from "./benchmark-options";
import { createThemeBenchmarkCases } from "./theme-cases";

test("Complete theme generation", async ({ bench }) => {
	const benchmarks = createThemeBenchmarkCases().map(({ name, run }) =>
		bench(name, run),
	);
	const results = await bench.compare(...benchmarks, benchmarkOptions);
	expect(results.get("Kolorizer").throughput.mean).toBeGreaterThan(0);
	expect(
		results.get("Material Color Utilities").throughput.mean,
	).toBeGreaterThan(0);
	expect(results.get("@panmdaa/colors").throughput.mean).toBeGreaterThan(0);
});
