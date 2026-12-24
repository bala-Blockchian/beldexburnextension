const EXPLORER_BASE_URL = "https://explorer.beldex.io"
const EXPLORER_TIMEOUT_MS = 15_000
const MAX_ATTEMPTS = 3
const HEX_64 = /^[0-9a-f]{64}$/i

export interface ExplorerEmissionResponse {
  status?: string
  data?: {
    burn?: number | string
  }
}

// done great
async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), EXPLORER_TIMEOUT_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener("abort", onAbort, { once: true })

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
    const text = await response.text()
    if (!response.ok) {
      const error = new Error(`Explorer ${url} returned HTTP ${response.status}`) as Error & { retryable?: boolean }
      error.retryable = response.status === 429 || response.status >= 500
      throw error
    }
    try {
      const safeText = text.replace(/("(?:[^"\\]|\\.)*"\s*:\s*)(\d{16,})(?=\s*[,}])/g, '$1"$2"')
      return JSON.parse(safeText)
    } catch {
      throw new Error(`Explorer ${url} returned invalid JSON`)
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError" && signal?.aborted) {
      throw new DOMException("Aborted", "AbortError")
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Explorer request timed out after ${EXPLORER_TIMEOUT_MS / 1000}s`)
    }
    throw error
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener("abort", onAbort)
  }
}

async function getJsonWithRetry(url: string, signal?: AbortSignal): Promise<unknown> {
  let lastError: unknown

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await getJson(url, signal)
    } catch (error) {
      lastError = error
      const retryable = attempt < MAX_ATTEMPTS && (error as { retryable?: boolean })?.retryable === true
      if (!retryable) throw error
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt))
    }
  }
  throw lastError
}

function parseAtomic(value: unknown): bigint | null {
  if (typeof value === "bigint" && value >= 0n) return value
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return BigInt(value)
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return BigInt(value.trim())
  return null
}

// check if the responce from the endpoint is ok
function unwrapData(body: unknown): Record<string, unknown> | null {
  if (typeof body !== "object" || body === null) return null
  const record = body as Record<string, unknown>
  if (typeof record.status === "string" && record.status.toUpperCase() !== "OK" && record.status.toLowerCase() !== "success") {
    return null
  }

  if (typeof record.data === "object" && record.data !== null) {
    return record.data as Record<string, unknown>
  }
  return null
}

// done
export async function fetchTransactionBurnedAtomic(txHash: string, signal?: AbortSignal): Promise<bigint> {
  if (!HEX_64.test(txHash)) throw new Error(`Invalid transaction hash: ${txHash}`)
  const encoded = encodeURIComponent(txHash)
  const errors: string[] = []

  const path = `/api/transaction/${encoded}`
  try {
    const body = await getJsonWithRetry(`${EXPLORER_BASE_URL}${path}`, signal)
    const data = unwrapData(body)
    const burned = parseAtomic(data?.burned)
    if (burned !== null) return burned

    errors.push(`${path}: missing burned field`)
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
  }

  throw new Error(`Explorer burn lookup failed for ${txHash}: ${errors.join("; ")}`)
}

// done
export async function fetchNetworkBurnAtomic(signal?: AbortSignal): Promise<bigint> {
  const body = await getJsonWithRetry(`${EXPLORER_BASE_URL}/api/emission`, signal)
  const data = unwrapData(body) as ExplorerEmissionResponse["data"] | null
  const burn = parseAtomic(data?.burn)
  if (burn === null) throw new Error("Explorer /api/emission returned no burn figure")
  return burn
}
