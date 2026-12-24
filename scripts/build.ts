import { copyFile, mkdir, readdir, rm, writeFile } from "node:fs/promises"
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

const web = join(root, "web")
const publicExt = join(web, "public", "extension")
const publicFonts = join(web, "public", "fonts")
await mkdir(publicFonts, { recursive: true })
for (const font of ["michroma-400.woff2", "space-mono-400.woff2", "space-mono-700.woff2"]) {
  await copyFile(join(root, "src", "fonts", font), join(publicFonts, font))
}

async function listFiles(dir: string, base = ""): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const rel = base ? `${base}/${entry.name}` : entry.name
    if (entry.isDirectory()) files.push(...await listFiles(join(dir, entry.name), rel))
    else if (entry.isFile()) files.push(rel)
  }
  return files.sort()
}

const extensionFiles = await listFiles(dist)
await rm(publicExt, { recursive: true, force: true })
await mkdir(publicExt, { recursive: true })
for (const rel of extensionFiles) {
  const target = join(publicExt, rel)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(join(dist, rel), target)
}
await writeFile(join(publicExt, "files.json"), JSON.stringify(extensionFiles, null, 2) + "\n")

console.log(`Built extension in ${dist} (${extensionFiles.length} files synced to web/public/extension)`)
