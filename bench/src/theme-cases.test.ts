import { describe, expect, it } from "vitest";

import { commonThemeRoleCount, createThemeBenchmarkCases } from "./theme-cases";

describe("complete theme generation benchmarks", () => {
	it("materializes the same common roles for both modes in both libraries", () => {
		const benchmarkCases = createThemeBenchmarkCases();

		expect(benchmarkCases).toHaveLength(2);
		for (const benchmarkCase of benchmarkCases) {
			const colors = benchmarkCase.run();
			if (!Array.isArray(colors)) {
				throw new TypeError(`Expected colors from "${benchmarkCase.name}".`);
			}
			expect(colors).toHaveLength(commonThemeRoleCount * 2);
			expect(
				colors.every(
					(color) => typeof color === "number" && Number.isFinite(color),
				),
			).toBe(true);
		}
	});
});
