/**
 * scripts/terra-quality.mjs
 */

/*//////////////////////////////////////////////////
IMPORTS
//////////////////////////////////////////////////*/

// API
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";

const { runQualityFromCfg } = await import(
  pathToFileURL(
    createRequire(new URL("../config/package.json", import.meta.url)).resolve(
      "@terra-symposium/hygiene/cli",
    ),
  )
);
await runQualityFromCfg(
  fileURLToPath(new URL("../config/quality.json", import.meta.url)),
  process.argv.slice(2),
);
