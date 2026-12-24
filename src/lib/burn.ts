import type { LwsAddressTx } from "./lws"

const HEX_64 = /^[0-9a-f]{64}$/
const ATOMIC_PER_BDX = 1_000_000_000n
const PERCENT_SCALE = 1_000_000n

// done
export function normalizeHex(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/^0x/i, "").toLowerCase() : ""
}

// done
export function parseAtomicOrZero(value: unknown): bigint {
  if (typeof value === "bigint" && value >= 0n) return value
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return BigInt(value)
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return BigInt(value.trim())
  return 0n
}

// done -> returns the send tx hash
export function selectSends(transactions: LwsAddressTx[]): string[] {
  const hashes: string[] = []
  const seen = new Set<string>()

  for (const tx of transactions) {
    const sent = parseAtomicOrZero(tx.total_sent)
    const spentKeyImages = (tx.spent_outputs ?? []).some(
      (output) => HEX_64.test(normalizeHex(output.key_image)),
    )
    const hash = normalizeHex(tx.hash)
    // checks for the total sent and the spent key image
    if (sent > 0n && spentKeyImages && HEX_64.test(hash) && !seen.has(hash)) {
      seen.add(hash)
      hashes.push(hash)
    }
  }
  return hashes
}

// done
export function formatAtomicToBdx(atomic: bigint): string {
  const whole = atomic / ATOMIC_PER_BDX
  const fraction = atomic % ATOMIC_PER_BDX
  if (fraction === 0n) return whole.toString()
  return `${whole}.${fraction.toString().padStart(9, "0").replace(/0+$/, "")}`
}

// done
export function percentOfNetworkBurn(burnedAtomic: bigint, networkBurnAtomic: bigint): string {
  if (networkBurnAtomic <= 0n) return "0"
  const scaled = (burnedAtomic * PERCENT_SCALE * 100n) / networkBurnAtomic
  const whole = scaled / PERCENT_SCALE

  const fraction = (scaled % PERCENT_SCALE).toString().padStart(6, "0").replace(/0+$/, "")
  return fraction ? `${whole}.${fraction}` : whole.toString()
}

export function parseOptionalHeight(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null
  const parsed = Number(String(value).trim())
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null
}
