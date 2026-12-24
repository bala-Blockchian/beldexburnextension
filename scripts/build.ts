import { copyFile, mkdir } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join, resolve } from "node:path"
import { makeIcon } from "./icons"

const root = resolve(import.meta.dir, "..")
const dist = join(root, "dist")
const require = createRequire(import.meta.url)
const bridgeDir = dirname(require.resolve("@bdxi/beldex-app-bridge/package.json"))

await mkdir(join(dist, "assets"), { recursive: true })
await mkdir(join(dist, "icons"), { recursive: true })

const result = await Bun.build({
  entrypoints: [join(root, "src/content.ts"), join(root, "src/background.ts")],
  outdir: dist,
  target: "browser",
  format: "iife",
  minify: true,
  sourcemap: "external",
})

if (!result.success) {
  for (const log of result.logs) console.error(log)
  throw new Error("Build failed")
}

await copyFile(join(root, "src/manifest.json"), join(dist, "manifest.json"))
await copyFile(
  join(bridgeDir, "BeldexLibAppCpp_WASM.wasm"),
  join(dist, "assets/BeldexLibAppCpp_WASM.wasm"),
)

for (const size of [16, 48, 128]) {
  await Bun.write(join(dist, `icons/icon${size}.png`), makeIcon(size))
}

console.log(`Built extension in ${dist}`)
