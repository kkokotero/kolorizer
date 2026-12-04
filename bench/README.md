# Benchmarks

An isolated project for comparing common color operations in Kolorizer with
other color libraries. It is not part of the library's runtime dependencies or
test suite. Requires Node.js 22.12 or later.

## Run

From this directory:

```sh
npm install
npm run test
npm run typecheck
npm run bench
npm run bench:themes
```

Vitest runs the benchmarks directly from TypeScript through Vite. The library
is loaded from `../src`; no library build or benchmark bundle is needed.
Vitest uses Tinybench as its benchmark provider and prints comparison tables
for each operation. Use `BENCH_TIME_MS` and `BENCH_WARMUP_MS` to adjust the
measurement and warmup durations in milliseconds:

```sh
BENCH_TIME_MS=3000 BENCH_WARMUP_MS=500 npm run bench
```

`npm run bench:themes` compares complete theme generation in Kolorizer,
Material Color Utilities, and `@panmdaa/colors`. Each iteration creates light
and dark schemes from the same seed and resolves the 29 common roles to include
color materialization cost. Kolorizer and `@panmdaa/colors` use Tonal Spot;
Material Color Utilities uses its standard `themeFromSourceColor` theme.
`@panmdaa/colors` resolves the same 29 roles rather than materializing its full
53-role public palette, keeping this workload comparable.

## Benchmarked operations

| Operation          | Kolorizer                | Comparators                                 |
| ------------------ | ----------------------- | ------------------------------------------- |
| HEX to HCT         | `Hct.hex`               | Material Color Utilities and `@panmdaa/colors` |
| HCT to ARGB        | `Hct.from(...).toArgb()` | Material Color Utilities and `@panmdaa/colors` |
| WCAG 2.1 contrast  | `getContrastRatio`      | Material Color Utilities, `@panmdaa/colors`, and Color.js |
| Complete theme     | `createTheme`           | Material Color Utilities and `@panmdaa/colors` |

Each benchmark cycles through the same fixed set of inputs for every library
instead of measuring the same value repeatedly. Contrast cases use HEX inputs
for all four libraries, including any conversion required by their APIs.
Material Color Utilities converts each color to its HCT tone before calling
`Contrast.ratioOfTones` because it does not expose a direct contrast-ratio
calculation from colors. `correctColor` and color suggestions are not compared
because the selected libraries do not provide equivalent operations with the
same semantics.

Results are local measurements and vary with the Node.js version, hardware,
and system load. They are not performance guarantees.
