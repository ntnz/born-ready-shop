import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier, // prettier does the formatting, eslint just finds bugs
  {
    rules: {
      // plain <img> on purpose - uploads come straight off disk, no need for next/image
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "data/**", "next-env.d.ts"]),
]);
