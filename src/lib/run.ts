import { formatAtomicToBdx, normalizeHex, parseOptionalHeight, percentOfNetworkBurn, selectSends } from "./burn"
import type { DerivedWallet } from "./bridge"
import type { LwsAddressTxs, LwsAddressTx } from "./lws"
import type { BurnProgressMessage, BurnSummary, SendBurnResult, Stage } from "./messages"

export type ProgressUpdate = Omit<BurnProgressMessage, "type" | "runId">

export class StageError extends Error {
  constructor(public readonly stage: Stage, message: string) {
    super(message)
    this.name = "StageError"
  }
}

export interface RunDeps {
  derive: (privateSpendKey: string) => Promise<DerivedWallet>
  lwsLogin: (address: string, privateViewKey: string, signal?: AbortSignal) => Promise<unknown>
  lwsGetAddressTxs: (address: string, privateViewKey: string, signal?: AbortSignal) => Promise<LwsAddressTxs>
  fetchTransactionBurnedAtomic: (txHash: string, signal?: AbortSignal) => Promise<bigint>
  fetchNetworkBurnAtomic: (signal?: AbortSignal) => Promise<bigint>
  onProgress: (update: ProgressUpdate) => void
  delay?: (ms: number) => Promise<void>
  concurrency?: number
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError")
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError"
}

function wrapStageError(stage: Stage, error: unknown): StageError {
  if (error instanceof StageError) return error
  const message = error instanceof Error ? error.message : String(error)
  return new StageError(stage, message)
}

// done
function dedupeTransactions(transactions: LwsAddressTx[]): LwsAddressTx[] {
  const seen = new Set<string>() //it is a set
  const result: LwsAddressTx[] = []

  for (const tx of transactions) {
    // key is the hash 
    const key = normalizeHex(tx.hash) || `no-hash-${result.length}`
    if (!seen.has(key)) {
      seen.add(key)
      result.push(tx)
    }
  }
  // make sure there is no duplicates
  return result
}

// concurrently fetch the burned amount
async function fetchWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>, //function that get back the 
  signal?: AbortSignal,
): Promise<Array<{ ok: true; value: R } | { ok: false; error: unknown }>> {

  const results: Array<{ ok: true; value: R } | { ok: false; error: unknown }> = new Array(items.length) //with  the lenght of the no of sent tx 
  let cursor = 0

  async function next(): Promise<void> {
    while (cursor < items.length) {
      throwIfAborted(signal)
      const index = cursor++

      try {
        // item is the tx 
        results[index] = { ok: true, value: await worker(items[index]!) }
      } catch (error) {
        results[index] = { ok: false, error }
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => next()))
  return results
}

// done
export async function runBurnTrack(
  privateSpendKey: string,
  deps: RunDeps,
  signal?: AbortSignal,
  // We pass controller.signal into runBurnTrack(...) so the async function itself knows when to stop work early instead of keeping running in the background after it is no longer needed.
): Promise<BurnSummary> {

  const delay = deps.delay ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)))
  const concurrency = deps.concurrency ?? 5

  deps.onProgress({ stage: "DERIVE", message: "Deriving address and private view key..." })

  let wallet: DerivedWallet
  try {
    wallet = await deps.derive(privateSpendKey)
  } catch (error) {
    if (isAbortError(error)) throw error
    throw wrapStageError("DERIVE", error)
  }
  throwIfAborted(signal)

  deps.onProgress({ stage: "LWS_LOGIN", message: "Logging in to LWS..." })
  try {
    await deps.lwsLogin(wallet.address, wallet.privateViewKey, signal)
  } catch {
    // LWS may reject /login for an already-registered account; /get_address_txs is authoritative.
  }
  throwIfAborted(signal)

  deps.onProgress({ stage: "LWS_TXS", message: "Fetching account transactions from LWS..." })
  let addressTxs: LwsAddressTxs
  try {
    for (let poll = 0; poll < 3; poll++) {
      addressTxs = await deps.lwsGetAddressTxs(wallet.address, wallet.privateViewKey, signal)

      const scanned = parseOptionalHeight(addressTxs.scanned_height)
      const chain = parseOptionalHeight(addressTxs.blockchain_height)
      // make sure the scanned amount is greater than or equal to the blockchain hight
      if (scanned === null || chain === null || scanned >= chain) break

      deps.onProgress({
        stage: "LWS_TXS",
        // send back the scanned blocks and the chain blocks count
        message: `Waiting for LWS to finish scanning (${scanned.toLocaleString()} / ${chain.toLocaleString()})...`,
      })
      await delay(1500)
    }
  } catch (error) {
    if (isAbortError(error)) throw error
    throw wrapStageError("LWS_TXS", error)
  }
  throwIfAborted(signal)

  // removes the duplicates
  const transactions = dedupeTransactions(addressTxs!.transactions ?? [])
  const sendHashes = selectSends(transactions)

  let burnedAtomic = 0n
  let explorerFailures = 0
  let done = 0
  const sendResults: SendBurnResult[] = []

  deps.onProgress({
    stage: "EXPLORER_TX",
    // send back the send tx count
    message: `Checking burn on ${sendHashes.length} sent transaction${sendHashes.length === 1 ? "" : "s"}...`,
    done,
    total: sendHashes.length,
  })
  // todo :
  const results = await fetchWithConcurrency(
    sendHashes,
    concurrency,
    async (hash) => deps.fetchTransactionBurnedAtomic(hash, signal), //retuns the burned amount
    signal,
  )

  for (let index = 0; index < results.length; index++) {
    const result = results[index]!
    const hash = sendHashes[index]!
    done++

    if (result.ok) {
      if (result.value > 0n) burnedAtomic += result.value
      // return the hash, burned amount in atomic
      sendResults.push({ hash, burnedAtomic: result.value.toString() })
    } else {
      explorerFailures++
      sendResults.push({
        hash,
        burnedAtomic: null,
        error: result.error instanceof Error ? result.error.message : String(result.error),
      })
    }

    deps.onProgress({
      stage: "EXPLORER_TX",
      // updates every time if the sent is checked
      message: `Checking burn on sent transactions (${done}/${sendHashes.length})...`,
      done,
      total: sendHashes.length,
    })
  }
  throwIfAborted(signal)

  deps.onProgress({ stage: "EMISSION", message: "Fetching total network burn..." })
  let networkBurnAtomic: bigint | null = null
  try {
    networkBurnAtomic = await deps.fetchNetworkBurnAtomic(signal)
  } catch {
    networkBurnAtomic = null
  }

  return {
    totalTransactions: transactions.length,
    sendsScanned: sendHashes.length,
    sendHashes,
    sendResults,
    burnedAtomic: burnedAtomic.toString(),
    burnedBdx: formatAtomicToBdx(burnedAtomic),
    networkBurnAtomic: networkBurnAtomic?.toString() ?? null,
    percent: networkBurnAtomic !== null ? percentOfNetworkBurn(burnedAtomic, networkBurnAtomic) : null,
    explorerFailures,
    scannedHeight: parseOptionalHeight(addressTxs!.scanned_height),
    blockchainHeight: parseOptionalHeight(addressTxs!.blockchain_height),
  }
}
