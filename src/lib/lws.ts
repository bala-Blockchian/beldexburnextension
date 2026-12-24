const LWS_URL = "https://lwsapi.rpcnode.stream"
const LWS_TIMEOUT_MS = 25_000

export interface LwsSpentOutput {
  amount?: string | number
  key_image?: string
  tx_pub_key?: string
  out_index?: string | number
  mixin?: string | number
  mempool?: boolean
}

export interface LwsAddressTx {
  id?: string | number
  hash?: string
  timestamp?: string
  total_received?: string | number
  total_sent?: string | number
  unlock_time?: string | number
  height?: string | number
  payment_id?: string
  coinbase?: boolean
  mempool?: boolean
  mixin?: string | number
  spent_outputs?: LwsSpentOutput[]
}

export interface LwsAddressTxs {
  total_received?: string | number
  scanned_height?: string | number
  scanned_block_height?: string | number
  start_height?: string | number
  transaction_height?: string | number
  blockchain_height?: string | number
  transactions?: LwsAddressTx[]
  err_msg?: string
}

export interface LwsLoginResponse {
  new_address?: boolean
  generated_locally?: boolean
  err_msg?: string
}

async function postJson<T>(endpoint: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), LWS_TIMEOUT_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener("abort", onAbort, { once: true })

  try {
    const response = await fetch(`${LWS_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    const text = await response.text()
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new Error(`LWS ${endpoint} returned invalid JSON (HTTP ${response.status})`)
    }
    if (!response.ok) {
      const msg = typeof parsed === "object" && parsed !== null && "err_msg" in parsed
        ? String((parsed as { err_msg: unknown }).err_msg)
        : `HTTP ${response.status}`
      throw new Error(`LWS ${endpoint}: ${msg}`)
    }
    if (typeof parsed === "object" && parsed !== null && "err_msg" in parsed) {
      const errMsg = (parsed as { err_msg: unknown }).err_msg
      if (typeof errMsg === "string" && errMsg.trim() !== "") {
        throw new Error(`LWS ${endpoint}: ${errMsg}`)
      }
    }
    return parsed as T
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError" && signal?.aborted) {
      throw new DOMException("Aborted", "AbortError")
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`LWS ${endpoint} timed out after ${LWS_TIMEOUT_MS / 1000}s`)
    }
    throw error
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener("abort", onAbort)
  }
}

export async function lwsLogin(address: string, privateViewKey: string, signal?: AbortSignal): Promise<LwsLoginResponse> {
  return postJson<LwsLoginResponse>("/login", {
    address,
    view_key: privateViewKey,
    create_account: true,
    generated_locally: true,
  }, signal)
}

export async function lwsGetAddressTxs(address: string, privateViewKey: string, signal?: AbortSignal): Promise<LwsAddressTxs> {
  return postJson<LwsAddressTxs>("/get_address_txs", {
    address,
    view_key: privateViewKey,
  }, signal)
}
