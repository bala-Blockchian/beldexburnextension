import { deriveWalletMaterial } from "./lib/bridge"
import { fetchNetworkBurnAtomic, fetchTransactionBurnedAtomic } from "./lib/explorer"
import { lwsGetAddressTxs, lwsLogin } from "./lib/lws"
import type { BurnSummary, Stage } from "./lib/messages"
import { runBurnTrack, StageError, type RunDeps } from "./lib/run"

const HEX_64 = /^[0-9a-f]{64}$/i
const EXPLORER_TX_URL = "https://explorer.beldex.io/tx/"
const STAGE_LABELS: Record<Stage, string> = {
  DERIVE: "Key derivation failed",
  LWS_LOGIN: "LWS login failed",
  LWS_TXS: "LWS transaction fetch failed",
  EXPLORER_TX: "Explorer lookup failed",
  EMISSION: "Network burn fetch failed",
}

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function formatAtomicToBdx(atomic: string): string {
  const whole = BigInt(atomic) / 1_000_000_000n
  const fraction = BigInt(atomic) % 1_000_000_000n
  if (fraction === 0n) return whole.toLocaleString()
  return `${whole.toLocaleString()}.${fraction.toString().padStart(9, "0").replace(/0+$/, "")}`
}

function boot(): void {
  const $ = <T extends Element>(selector: string): T => document.querySelector<T>(selector)!

  const keyInput = $<HTMLInputElement>("#bbx-key")
  const eyeBtn = $<HTMLButtonElement>("#bbx-eye")
  const submitBtn = $<HTMLButtonElement>("#bbx-submit")
  const status = $<HTMLElement>("#bbx-status")
  const statusText = $<HTMLElement>("#bbx-status-text")
  const progressBar = $<HTMLElement>("#bbx-progress-bar")
  const errorBox = $<HTMLElement>("#bbx-error")
  const results = $<HTMLElement>("#bbx-results")
  const totalEl = $<HTMLElement>("#bbx-total")
  const sendsEl = $<HTMLElement>("#bbx-sends")
  const burnedEl = $<HTMLElement>("#bbx-burned")
  const percentEl = $<HTMLElement>("#bbx-percent")
  const networkEl = $<HTMLElement>("#bbx-network")
  const failuresEl = $<HTMLElement>("#bbx-failures")
  const heightEl = $<HTMLElement>("#bbx-height")
  const hashesEl = $<HTMLElement>("#bbx-hashes")
  const footerEl = $<HTMLElement>("#bbx-footer")

  let abortController: AbortController | null = null

  const clearError = () => {
    errorBox.hidden = true
    errorBox.innerHTML = ""
  }

  const showError = (title: string, message: string) => {
    errorBox.innerHTML = `<strong>${escapeText(title)}</strong>${escapeText(message)}`
    errorBox.hidden = false
  }

  const setBusy = (value: boolean) => {
    submitBtn.disabled = value
    submitBtn.textContent = value ? "Tracking..." : "Track Burn"
  }

  const renderSummary = (summary: BurnSummary) => {
    totalEl.textContent = summary.totalTransactions.toLocaleString()
    sendsEl.textContent = summary.sendsScanned.toLocaleString()
    burnedEl.textContent = summary.burnedBdx
    percentEl.textContent = summary.percent === null ? "N/A" : `${summary.percent}%`
    percentEl.classList.toggle("warn", summary.percent === null)

    if (summary.networkBurnAtomic !== null) {
      networkEl.textContent = `${formatAtomicToBdx(summary.networkBurnAtomic)} BDX`
      networkEl.classList.remove("warn")
    } else {
      networkEl.textContent = "unavailable"
      networkEl.classList.add("warn")
    }

    if (summary.explorerFailures > 0) {
      failuresEl.textContent = `${summary.explorerFailures} failed`
      failuresEl.classList.add("warn")
    } else {
      failuresEl.textContent = "0"
      failuresEl.classList.remove("warn")
    }

    if (summary.scannedHeight !== null) {
      const chain = summary.blockchainHeight === null ? "" : ` / ${summary.blockchainHeight.toLocaleString()}`
      heightEl.textContent = `${summary.scannedHeight.toLocaleString()}${chain}`
    } else {
      heightEl.textContent = "N/A"
    }

    const rows = summary.sendResults.length === 0
      ? `<div class="hash-row"><span>No sent transactions checked</span></div>`
      : summary.sendResults.map((item) => {
        const shortHash = `${item.hash.slice(0, 12)}…${item.hash.slice(-8)}`
        const link = `<a href="${EXPLORER_TX_URL}${item.hash}" target="_blank" rel="noreferrer" title="${item.hash}">${shortHash}</a>`
        const value = item.burnedAtomic === null
          ? `<span class="warn">${escapeText(item.error ?? "failed")}</span>`
          : `${formatAtomicToBdx(item.burnedAtomic)} BDX`
        return `<div class="hash-row">${link}<span class="burn">${value}</span></div>`
      }).join("")
    hashesEl.innerHTML = rows

    if (summary.scannedHeight !== null) {
      const chain = summary.blockchainHeight === null ? "" : ` / ${summary.blockchainHeight.toLocaleString()}`
      footerEl.textContent = `Results reflect only transactions returned by LWS (scanned height ${summary.scannedHeight.toLocaleString()}${chain}), not the full chain history. Private spend key grants spend authority.`
    }
    results.hidden = false
  }

  const deps: RunDeps = {
    derive: deriveWalletMaterial,
    lwsLogin,
    lwsGetAddressTxs,
    fetchTransactionBurnedAtomic,
    fetchNetworkBurnAtomic,
    onProgress: (update) => {
      statusText.textContent = update.message
      if (update.total && update.total > 0) {
        progressBar.style.width = `${Math.round(((update.done ?? 0) / update.total) * 100)}%`
      }
    },
  }

  eyeBtn.addEventListener("click", () => {
    const show = keyInput.type === "password"
    keyInput.type = show ? "text" : "password"
    eyeBtn.textContent = show ? "Hide" : "Show"
  })

  submitBtn.addEventListener("click", () => {
    if (submitBtn.disabled) return
    const key = keyInput.value.trim().replace(/^0x/i, "")

    if (!HEX_64.test(key)) {
      showError("Invalid private spend key", "Enter exactly 64 hexadecimal characters.")
      return
    }

    clearError()
    results.hidden = true
    status.hidden = false
    statusText.textContent = "Starting..."
    progressBar.style.width = "0%"
    setBusy(true)

    abortController?.abort()
    const controller = new AbortController()
    abortController = controller

    void runBurnTrack(key, deps, controller.signal)
      .then((summary) => {
        if (controller.signal.aborted) return
        renderSummary(summary)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const title = error instanceof StageError ? STAGE_LABELS[error.stage] : "Tracking failed"
        showError(title, error instanceof Error ? error.message : String(error))
      })
      .finally(() => {
        if (abortController === controller) abortController = null
        if (!controller.signal.aborted) {
          setBusy(false)
          status.hidden = true
          progressBar.style.width = "0%"
        }
        keyInput.value = ""
      })
  })

  window.addEventListener("beforeunload", () => abortController?.abort())
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true })
} else {
  boot()
}
