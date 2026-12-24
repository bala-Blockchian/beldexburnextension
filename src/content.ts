import type { BackgroundToPanelMessage, BurnSummary, Stage } from "./lib/messages"
import { panelStyles } from "./panelStyles"

const HEX_64 = /^[0-9a-f]{64}$/i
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
  if (document.getElementById("bbx-root")) return

  const host = document.createElement("div")
  host.id = "bbx-root"
  const shadow = host.attachShadow({ mode: "open" })

  const style = document.createElement("style")
  style.textContent = panelStyles
  shadow.appendChild(style)

  const wrapper = document.createElement("div")
  wrapper.innerHTML = `
    <div class="bbx-toggle" role="button" tabindex="0" aria-label="Open Beldex Burn Tracker" title="Beldex Burn Tracker">
      <span class="bbx-toggle-icon">B</span>
      <span class="bbx-toggle-label">Burn Tracker</span>
    </div>
    <div class="bbx-drawer" role="dialog" aria-label="Beldex Burn Tracker">
      <div class="bbx-header">
        <div class="bbx-brand">
          <div class="bbx-logo">B</div>
          <div>
            <h1 class="bbx-title">Beldex Burn Tracker</h1>
            <p class="bbx-subtitle">BDX burned by your sent transactions</p>
          </div>
        </div>
        <button class="bbx-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="bbx-body">
        <section class="bbx-card">
          <label class="bbx-label" for="bbx-key">Private spend key</label>
          <div class="bbx-input-row">
            <input class="bbx-input" id="bbx-key" type="password" autocomplete="off" spellcheck="false" placeholder="64-character hex private spend key" />
            <button class="bbx-eye" type="button" aria-label="Toggle key visibility">Show</button>
          </div>
          <p class="bbx-hint">Derives your address and private view key locally. Key is never stored.</p>
          <button class="bbx-primary" id="bbx-submit" type="button">Track Burn</button>
        </section>
        <div class="bbx-status" id="bbx-status" hidden>
          <div class="bbx-spinner"></div>
          <div class="bbx-status-text" id="bbx-status-text"></div>
          <div class="bbx-progress"><div class="bbx-progress-bar" id="bbx-progress-bar"></div></div>
        </div>
        <div class="bbx-error" id="bbx-error" hidden></div>
        <section class="bbx-results" id="bbx-results" hidden>
          <div class="bbx-metric bbx-metric-wide">
            <span class="bbx-metric-label">Total transactions (sent &amp; received)</span>
            <strong class="bbx-metric-value" id="bbx-total"></strong>
          </div>
          <div class="bbx-metrics-row">
            <div class="bbx-metric">
              <span class="bbx-metric-label">Total BDX burned</span>
              <strong class="bbx-metric-value bbx-accent" id="bbx-burned"></strong>
            </div>
            <div class="bbx-metric">
              <span class="bbx-metric-label">% of overall network burn</span>
              <strong class="bbx-metric-value bbx-accent" id="bbx-percent"></strong>
            </div>
          </div>
          <div class="bbx-detail" id="bbx-detail"></div>
        </section>
      </div>
      <footer class="bbx-footer" id="bbx-footer">
        Results reflect only transactions returned by LWS for the derived address, not the full chain history. Private spend key grants spend authority.
      </footer>
    </div>
  `
  shadow.appendChild(wrapper)
  ;(document.documentElement ?? document.body).appendChild(host)

  const $ = <T extends Element>(selector: string): T => wrapper.querySelector<T>(selector)!
  const toggle = $<HTMLElement>(".bbx-toggle")
  const closeBtn = $<HTMLButtonElement>(".bbx-close")
  const eyeBtn = $<HTMLButtonElement>(".bbx-eye")
  const keyInput = $<HTMLInputElement>("#bbx-key")
  const submitBtn = $<HTMLButtonElement>("#bbx-submit")
  const status = $<HTMLElement>("#bbx-status")
  const statusText = $<HTMLElement>("#bbx-status-text")
  const progressBar = $<HTMLElement>("#bbx-progress-bar")
  const errorBox = $<HTMLElement>("#bbx-error")
  const results = $<HTMLElement>("#bbx-results")
  const totalEl = $<HTMLElement>("#bbx-total")
  const burnedEl = $<HTMLElement>("#bbx-burned")
  const percentEl = $<HTMLElement>("#bbx-percent")
  const detailEl = $<HTMLElement>("#bbx-detail")
  const footerEl = $<HTMLElement>("#bbx-footer")

  let activeRunId: string | null = null
  let busy = false

  const cancelRun = () => {
    if (activeRunId) {
      activeRunId = null
      void chrome.runtime.sendMessage({ type: "CANCEL_BURN_TRACK" }).catch(() => {})
    }
  }

  const setOpen = (open: boolean) => {
    if (!open) cancelRun()
    host.classList.toggle("is-open", open)
    toggle.setAttribute("aria-expanded", String(open))
  }

  const clearStatus = () => {
    status.hidden = true
    progressBar.style.width = "0%"
    errorBox.hidden = true
    errorBox.innerHTML = ""
  }

  const setBusy = (value: boolean) => {
    busy = value
    submitBtn.disabled = value
    submitBtn.textContent = value ? "Tracking..." : "Track Burn"
  }

  const renderSummary = (summary: BurnSummary) => {
    totalEl.textContent = summary.totalTransactions.toLocaleString()
    burnedEl.textContent = `${summary.burnedBdx} BDX`
    percentEl.textContent = summary.percent === null ? "N/A" : `${summary.percent}%`
    percentEl.classList.toggle("bbx-warn", summary.percent === null)

    const parts = [`${summary.sendsScanned.toLocaleString()} sends checked`]
    if (summary.explorerFailures > 0) {
      parts.push(`<span class="bbx-warn">${summary.explorerFailures} explorer lookup(s) failed</span>`)
    }
    if (summary.networkBurnAtomic !== null) {
      parts.push(`network burn: ${formatAtomicToBdx(summary.networkBurnAtomic)} BDX`)
    } else {
      parts.push(`<span class="bbx-warn">network burn unavailable &mdash; percentage not computed</span>`)
    }
    detailEl.innerHTML = parts.join(" &middot; ")

    if (summary.scannedHeight !== null) {
      const chain = summary.blockchainHeight === null ? "" : ` / ${summary.blockchainHeight.toLocaleString()}`
      footerEl.textContent = `Results reflect only transactions returned by LWS (scanned height ${summary.scannedHeight.toLocaleString()}${chain}), not the full chain history. Private spend key grants spend authority.`
    }
    results.hidden = false
  }

  const showError = (title: string, message: string) => {
    errorBox.innerHTML = `<strong>${escapeText(title)}</strong>${escapeText(message)}`
    errorBox.hidden = false
  }

  toggle.addEventListener("click", () => setOpen(!host.classList.contains("is-open")))
  toggle.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      setOpen(!host.classList.contains("is-open"))
    }
  })
  closeBtn.addEventListener("click", () => setOpen(false))
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && host.classList.contains("is-open")) setOpen(false)
  })

  eyeBtn.addEventListener("click", () => {
    const show = keyInput.type === "password"
    keyInput.type = show ? "text" : "password"
    eyeBtn.textContent = show ? "Hide" : "Show"
  })

  submitBtn.addEventListener("click", () => {
    if (busy) return
    const key = keyInput.value.trim().replace(/^0x/i, "")
    if (!HEX_64.test(key)) {
      showError("Invalid private spend key", "Enter exactly 64 hexadecimal characters.")
      return
    }
    clearStatus()
    results.hidden = true
    setBusy(true)
    status.hidden = false
    statusText.textContent = "Starting..."
    const runId = crypto.randomUUID()
    activeRunId = runId
    void chrome.runtime.sendMessage({ type: "RUN_BURN_TRACK", runId, privateSpendKey: key }).catch((error: unknown) => {
      if (activeRunId !== runId) return
      activeRunId = null
      setBusy(false)
      status.hidden = true
      showError("Extension error", error instanceof Error ? error.message : String(error))
    })
  })

  chrome.runtime.onMessage.addListener((message: BackgroundToPanelMessage) => {
    if (!message || message.runId !== activeRunId) return

    if (message.type === "BURN_PROGRESS") {
      statusText.textContent = message.message
      if (message.total && message.total > 0) {
        progressBar.style.width = `${Math.round(((message.done ?? 0) / message.total) * 100)}%`
      }
      return
    }

    if (message.type === "BURN_RESULT") {
      activeRunId = null
      setBusy(false)
      status.hidden = true
      progressBar.style.width = "0%"
      if (message.ok && message.summary) {
        renderSummary(message.summary)
      } else {
        const title = message.error?.stage ? STAGE_LABELS[message.error.stage] : "Tracking failed"
        showError(title, message.error?.message ?? "Unknown error")
      }
    }
  })
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true })
} else {
  boot()
}
