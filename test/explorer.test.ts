import { afterEach, describe, expect, test } from "bun:test"
import { fetchNetworkBurnAtomic, fetchTransactionBurnedAtomic } from "../src/lib/explorer"

const HASH = "c6df8ef4772710d87db8710d3dda1c12074a9403f7ab284353f3bc042f40756c"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

function stubFetch(responses: Record<string, unknown>): string[] {
  const requested: string[] = []
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
    requested.push(url)
    const body = Object.entries(responses).find(([path]) => url.endsWith(path))?.[1]
    if (body === undefined) return new Response("not found", { status: 404 })
    return new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  }) as typeof fetch
  return requested
}

describe("fetchTransactionBurnedAtomic", () => {
  test("returns 0n for the zero-burn transaction and never requests the HTML /tx/ fallback", async () => {
    const requested = stubFetch({
      [`/api/transaction/${HASH}`]: {
        status: "OK",
        data: {
          tx_hash: HASH,
          burned: 0,
          fee: 34859710,
          rct_signatures: { txnFee: 34859710 },
          extra: { payment_id: "7985983f7b163ad9" },
        },
      },
      [`/tx/${HASH}`]: "<html>not json</html>",
    })

    expect(await fetchTransactionBurnedAtomic(HASH)).toBe(0n)
    expect(requested).toEqual([`https://explorer.beldex.io/api/transaction/${HASH}`])
  })

  test("reads a non-zero data.burned as atomic bigint", async () => {
    stubFetch({
      [`/api/transaction/${HASH}`]: {
        status: "OK",
        data: { tx_hash: HASH, burned: 680000000, fee: 340000000 },
      },
    })
    expect(await fetchTransactionBurnedAtomic(HASH)).toBe(680_000_000n)
  })

  test("rejects responses with a non-OK status", async () => {
    stubFetch({
      [`/api/transaction/${HASH}`]: { status: "error", data: { burned: 680000000 } },
    })
    await expect(fetchTransactionBurnedAtomic(HASH)).rejects.toThrow("missing burned field")
  })

  test("reads network burn with status success and a 17-digit integer", async () => {
    stubFetch({
      "/api/emission": {
        status: "success",
        data: { blk_no: 6041056, burn: 12791266153514994 },
      },
    })
    expect(await fetchNetworkBurnAtomic()).toBe(12_791_266_153_514_994n)
  })
})
