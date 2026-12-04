import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			// Maps `@kolorizer/*` to the `src/*` directory for tests.
			"@kolorizer": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	test: {
		include: ["test/**/*.{test,spec}.ts"],
	},
});
