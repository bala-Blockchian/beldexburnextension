import JSZip from "jszip"

const EXTENSION_BASE = "/extension"
const ZIP_NAME = "beldex-burn-tracker.zip"

export async function downloadExtensionZip(): Promise<void> {
  const listResponse = await fetch(`${EXTENSION_BASE}/files.json`)
  if (!listResponse.ok) {
    throw new Error(`Extension package list unavailable (HTTP ${listResponse.status})`)
  }
  const files: unknown = await listResponse.json()
  if (!Array.isArray(files) || !files.every((file) => typeof file === "string") || files.length === 0) {
    throw new Error("Invalid extension package list")
  }

  const zip = new JSZip()
  await Promise.all((files as string[]).map(async (relativePath) => {
    if (relativePath.includes("..") || relativePath.startsWith("/")) {
      throw new Error(`Invalid extension file path: ${relativePath}`)
    }
    const response = await fetch(`${EXTENSION_BASE}/${relativePath}`)
    if (!response.ok) {
      throw new Error(`Failed to fetch ${relativePath} (HTTP ${response.status})`)
    }
    zip.file(relativePath, await response.arrayBuffer())
  }))

  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = ZIP_NAME
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
