// @ts-ignore - @bdxi/beldex-app-bridge ships no type definitions
import loadWasmModule from "@bdxi/beldex-app-bridge/BeldexLibAppCpp_WASM.js"
// @ts-ignore - @bdxi/beldex-app-bridge ships no type definitions
import MyMoneroLibAppBridgeClass from "@bdxi/beldex-app-bridge/MyMoneroLibAppBridgeClass.js"

const HEX_64 = /^[0-9a-f]{64}$/
const NETTYPE_MAINNET = 0

export interface DerivedWallet {
  address: string
  privateViewKey: string
}

interface DerivedWalletResult {
  address_string?: string
  sec_viewKey_string?: string
  sec_spendKey_string?: string
  pub_spendKey_string?: string
  pub_viewKey_string?: string
}

interface Bridge {
  address_and_keys_from_seed(seed: string, nettype: number): DerivedWalletResult
}

let bridgePromise: Promise<Bridge> | null = null

function getBridge(): Promise<Bridge> {
  if (bridgePromise === null) {
    bridgePromise = (async () => {
      const wasmUrl = chrome.runtime.getURL("assets/BeldexLibAppCpp_WASM.wasm")
      const response = await fetch(wasmUrl)
      if (!response.ok) throw new Error(`Failed to load Beldex WASM bridge (HTTP ${response.status})`)
      const wasmBinary = new Uint8Array(await response.arrayBuffer())
      const module = await loadWasmModule({
        wasmBinary,
        locateFile: () => wasmUrl,
        wasm: true,
        asmjs: false,
      })
      return new MyMoneroLibAppBridgeClass(module) as Bridge
    })().catch((error: unknown) => {
      bridgePromise = null
      throw error
    })
  }
  return bridgePromise
}

export function normalizeSpendKey(value: string): string {
  const normalized = value.trim().replace(/^0x/i, "").toLowerCase()
  if (!HEX_64.test(normalized)) {
    throw new Error("Private spend key must be exactly 64 hexadecimal characters")
  }
  return normalized
}

// returns the address and the private view key
export async function deriveWalletMaterial(privateSpendKey: string): Promise<DerivedWallet> {
  const spendKey = normalizeSpendKey(privateSpendKey)
  const bridge = await getBridge()
  const derived = bridge.address_and_keys_from_seed(spendKey, NETTYPE_MAINNET)
  const address = derived.address_string?.trim() ?? ""
  const privateViewKey = derived.sec_viewKey_string?.trim().replace(/^0x/i, "").toLowerCase() ?? ""

  if (!address || !HEX_64.test(privateViewKey)) {
    throw new Error("Bridge returned incomplete wallet material")
  }

  return { address, privateViewKey }
}
