import { describe, expect, test } from "bun:test"
import { formatAtomicToBdx, parseOptionalHeight, percentOfNetworkBurn, selectSends } from "../src/lib/burn"
import { runBurnTrack, StageError, type RunDeps } from "../src/lib/run"
import type { LwsAddressTx } from "../src/lib/lws"

const HASH_A = "a".repeat(64)
const HASH_B = "b".repeat(64)
const HASH_C = "c".repeat(64)
const KEY_IMAGE = "d".repeat(64)

const tx = (overrides: Partial<LwsAddressTx>): LwsAddressTx => ({ ...overrides })

function makeDeps(overrides: Partial<RunDeps> = {}): RunDeps {
  return {
    derive: async () => ({ address: "bxc-test", privateViewKey: "e".repeat(64) }),
    lwsLogin: async () => ({ new_address: false }),
    lwsGetAddressTxs: async () => ({
      scanned_height: 100,
      blockchain_height: 100,
      transactions: [
        tx({ hash: HASH_A, total_sent: "5000000000", spent_outputs: [{ key_image: KEY_IMAGE }] }),
        tx({ hash: HASH_B, total_received: "10000000000", total_sent: "0" }),
        tx({ hash: HASH_C, total_sent: "1000000000", spent_outputs: [{ key_image: "invalid" }] }),
      ],
    }),
    fetchTransactionBurnedAtomic: async (hash) => (hash === HASH_A ? 2_000_000_000n : 0n),
    fetchNetworkBurnAtomic: async () => 100_000_000_000_000n,
    onProgress: () => {},
    delay: async () => {},
    concurrency: 2,
    ...overrides,
  }
}

describe("selectSends", () => {
  test("requires both total_sent > 0 and spent key images", () => {
    const transactions = [
      tx({ hash: HASH_A, total_sent: "1", spent_outputs: [{ key_image: KEY_IMAGE }] }),
      tx({ hash: HASH_B, total_sent: "1", spent_outputs: [] }),
      tx({ hash: HASH_C, total_sent: "0", spent_outputs: [{ key_image: KEY_IMAGE }] }),
      tx({ hash: "1".repeat(64), total_sent: 0, spent_outputs: [{ key_image: "zz" }] }),
      tx({ hash: "2".repeat(64), total_sent: 42, spent_outputs: [{ key_image: KEY_IMAGE }] }),
      tx({ hash: "2".repeat(64), total_sent: 42, spent_outputs: [{ key_image: KEY_IMAGE }] }),
    ]
    expect(selectSends(transactions)).toEqual([HASH_A, "2".repeat(64)])
  })

  test("ignores malformed hashes and key images", () => {
    expect(selectSends([
      tx({ hash: "short", total_sent: "1", spent_outputs: [{ key_image: KEY_IMAGE }] }),
      tx({ hash: HASH_A, total_sent: "1", spent_outputs: [{ key_image: "short" }] }),
      tx({ hash: HASH_B, total_sent: "unknown", spent_outputs: [{ key_image: KEY_IMAGE }] }),
    ])).toEqual([])
  })
})

describe("formatting and percentages", () => {
  test("formats atomic amounts to BDX", () => {
    expect(formatAtomicToBdx(0n)).toBe("0")
    expect(formatAtomicToBdx(1_000_000_000n)).toBe("1")
    expect(formatAtomicToBdx(1_500_000_000n)).toBe("1.5")
    expect(formatAtomicToBdx(1_000_000_001n)).toBe("1.000000001")
  })

  test("computes percentage with 6 decimal places", () => {
    expect(percentOfNetworkBurn(2_000_000_000n, 100_000_000_000_000n)).toBe("0.002")
    expect(percentOfNetworkBurn(0n, 100_000_000_000_000n)).toBe("0")
    expect(percentOfNetworkBurn(1n, 0n)).toBe("0")
  })

  test("parses heights", () => {
    expect(parseOptionalHeight("6040572")).toBe(6040572)
    expect(parseOptionalHeight(undefined)).toBeNull()
    expect(parseOptionalHeight("-1")).toBeNull()
  })
})

describe("runBurnTrack", () => {
  test("sums burned BDX across sends and computes network percentage", async () => {
    const updates: string[] = []
    const summary = await runBurnTrack("11".repeat(32), makeDeps({
      onProgress: (u) => updates.push(u.stage),
    }))
    expect(updates).toContain("EXPLORER_TX")
    expect(updates).toContain("EMISSION")
    expect(summary).toMatchObject({
      totalTransactions: 3,
      sendsScanned: 1,
      sendHashes: [HASH_A],
      burnedAtomic: "2000000000",
      burnedBdx: "2",
      networkBurnAtomic: "100000000000000",
      percent: "0.002",
      explorerFailures: 0,
      scannedHeight: 100,
      blockchainHeight: 100,
    })
  })

  test("tolerates login failure and keeps partial explorer results", async () => {
    const summary = await runBurnTrack("11".repeat(32), makeDeps({
      lwsLogin: async () => { throw new Error("account not exists") },
      fetchTransactionBurnedAtomic: async () => { throw new Error("HTTP 500") },
    }))
    expect(summary.sendsScanned).toBe(1)
    expect(summary.explorerFailures).toBe(1)
    expect(summary.burnedBdx).toBe("0")
  })

  test("returns null percent when emission lookup fails", async () => {
    const summary = await runBurnTrack("11".repeat(32), makeDeps({
      fetchNetworkBurnAtomic: async () => { throw new Error("offline") },
    }))
    expect(summary.burnedBdx).toBe("2")
    expect(summary.percent).toBeNull()
    expect(summary.networkBurnAtomic).toBeNull()
  })

  test("reports the failing stage on derivation or LWS errors", async () => {
    await expect(runBurnTrack("bad", makeDeps({
      derive: async () => { throw new Error("bad key") },
    }))).rejects.toMatchObject({ stage: "DERIVE", message: "bad key" })

    await expect(runBurnTrack("11".repeat(32), makeDeps({
      lwsGetAddressTxs: async () => { throw new Error("LWS down") },
    }))).rejects.toBeInstanceOf(StageError)
    await expect(runBurnTrack("11".repeat(32), makeDeps({
      lwsGetAddressTxs: async () => { throw new Error("LWS down") },
    }))).rejects.toMatchObject({ stage: "LWS_TXS" })
  })

  test("waits for LWS scan to catch up", async () => {
    let calls = 0
    const summary = await runBurnTrack("11".repeat(32), makeDeps({
      lwsGetAddressTxs: async () => {
        calls++
        return {
          scanned_height: calls < 2 ? 90 : 100,
          blockchain_height: 100,
          transactions: [],
        }
      },
    }))
    expect(calls).toBe(2)
    expect(summary.totalTransactions).toBe(0)
    expect(summary.burnedBdx).toBe("0")
  })

  test("reports zero burn for a single receive with no spent key images", async () => {
    const queried: string[] = []
    const summary = await runBurnTrack("11".repeat(32), makeDeps({
      lwsGetAddressTxs: async () => ({
        scanned_height: 100,
        blockchain_height: 100,
        transactions: [
          tx({ hash: HASH_A, total_received: "5000000000", total_sent: "0" }),
          tx({ hash: HASH_A, total_received: "5000000000", total_sent: "0" }),
          tx({ hash: HASH_A, total_received: "5000000000", total_sent: "0" }),
        ],
      }),
      fetchTransactionBurnedAtomic: async (hash) => {
        queried.push(hash)
        return 0n
      },
    }))
    expect(summary.totalTransactions).toBe(1)
    expect(summary.sendsScanned).toBe(0)
    expect(summary.sendHashes).toEqual([])
    expect(summary.burnedBdx).toBe("0")
    expect(summary.percent).toBe("0")
    expect(queried).toEqual([])
  })

  test("reports zero burn when the selected send has burned 0 on the explorer", async () => {
    const RECEIVE_HASH = "c6df8ef4772710d87db8710d3dda1c12074a9403f7ab284353f3bc042f40756c"
    const queried: string[] = []
    const summary = await runBurnTrack("11".repeat(32), makeDeps({
      lwsGetAddressTxs: async () => ({
        scanned_height: 100,
        blockchain_height: 100,
        transactions: [tx({ hash: RECEIVE_HASH, total_sent: "1", spent_outputs: [{ key_image: KEY_IMAGE }] })],
      }),
      fetchTransactionBurnedAtomic: async (hash) => {
        queried.push(hash)
        return 0n
      },
    }))
    expect(summary.sendHashes).toEqual([RECEIVE_HASH])
    expect(queried).toEqual([RECEIVE_HASH])
    expect(summary.burnedBdx).toBe("0")
    expect(summary.percent).toBe("0")
  })
})
