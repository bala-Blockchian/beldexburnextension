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
  entrypoints: [join(root, "src/panel.ts"), join(root, "src/background.ts")],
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
await copyFile(join(root, "src/panel.html"), join(dist, "panel.html"))
await mkdir(join(dist, "fonts"), { recursive: true })
for (const font of ["michroma-400.woff2", "space-mono-400.woff2", "space-mono-700.woff2"]) {
  await copyFile(join(root, "src/fonts", font), join(dist, "fonts", font))
}
await copyFile(
  join(bridgeDir, "BeldexLibAppCpp_WASM.wasm"),
  join(dist, "assets/BeldexLibAppCpp_WASM.wasm"),
)

for (const size of [16, 48, 128]) {
  await Bun.write(join(dist, `icons/icon${size}.png`), makeIcon(size))
}

console.log(`Built extension in ${dist}`)
