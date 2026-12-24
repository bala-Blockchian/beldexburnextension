import { useState } from "react"
import { downloadExtensionZip } from "./lib/downloadExtension"
import "./App.css"

type Tab = "about" | "install"
type DownloadState = "idle" | "loading" | "done" | "error"

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "about", label: "About the Extension" },
  { id: "install", label: "How to Install" },
]

const FEATURES = [
  { title: "Local key derivation", text: "Address and private view key are derived in your browser with the Beldex WASM bridge." },
  { title: "LWS + Explorer", text: "Fetches your transactions from LWS and reads the exact burned amount per send from the Beldex explorer." },
  { title: "Network share", text: "Shows your total BDX burned and your percentage of overall network burn from /api/emission." },
]

const INSTALL_STEPS = [
  { title: "Download the package", text: "Click Download Extension (.zip) to save beldex-burn-tracker.zip to your device." },
  { title: "Extract the archive", text: "Unzip it into a folder. The manifest.json file must sit at the root of that folder alongside panel.html and background.js." },
  { title: "Open Chrome extensions", text: "In Chrome, go to chrome://extensions in a new tab." },
  { title: "Enable Developer mode", text: "Toggle Developer mode in the top-right corner." },
  { title: "Load unpacked", text: "Click Load unpacked and select the extracted folder (the one containing manifest.json)." },
  { title: "Pin and open", text: "Pin Beldex Burn Tracker to your toolbar, then click its icon to open it." },
  { title: "Track your burn", text: "Paste your 64-character hex private spend key and click Track Burn. Your key is never stored or sent to the extension backend." },
]

export default function App() {
  const [tab, setTab] = useState<Tab>("about")
  const [downloadState, setDownloadState] = useState<DownloadState>("idle")
  const [downloadError, setDownloadError] = useState<string | null>(null)

  const handleDownload = async () => {
    if (downloadState === "loading") return
    setDownloadState("loading")
    setDownloadError(null)
    try {
      await downloadExtensionZip()
      setDownloadState("done")
    } catch (error) {
      setDownloadState("error")
      setDownloadError(error instanceof Error ? error.message : String(error))
    }
  }

  const downloadLabel = downloadState === "loading"
    ? "Preparing zip..."
    : downloadState === "done"
      ? "Download Again"
      : "Download Extension (.zip)"

  return (
    <div className="site">
      <header className="header">
        <div className="brand">
          <div className="brand-mark">B</div>
          <div>
            <div className="brand-title">Beldex Burn Tracker</div>
            <div className="brand-sub">Chrome extension</div>
          </div>
        </div>
        <div className="header-actions">
          <span className="net-label">MAINNET</span>
          <button className="btn-icon" type="button" onClick={handleDownload} disabled={downloadState === "loading"}>
            {downloadState === "loading" ? "Zipping..." : "Download"}
          </button>
        </div>
      </header>

      <section className="card card-frame hero">
        <div className="eyebrow">NON-CUSTODIAL &middot; LOCAL DERIVATION</div>
        <h1>Measure your BDX burn.</h1>
        <p className="tagline">
          A Chrome extension that calculates the BDX burned by your sent transactions and your share of total network burn.
        </p>
        <button className="btn-primary" type="button" onClick={handleDownload} disabled={downloadState === "loading"}>
          {downloadLabel}
        </button>
        {downloadState === "error" && <p className="error">{downloadError}</p>}
        {downloadState === "done" && <p className="ok">beldex-burn-tracker.zip downloaded — unzip and load it in Chrome.</p>}
      </section>

      <div className="tabs" role="tablist" aria-label="Extension information">
        {TABS.map((item) => (
          <button
            key={item.id}
            className={`tab ${tab === item.id ? "active" : ""}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "about" && (
        <div className="tab-panel" role="tabpanel" aria-label="About the Extension">
          <h4>What it does</h4>
          <div className="feature-grid">
            {FEATURES.map((feature) => (
              <div className="card card-frame feature" key={feature.title}>
                <div className="feature-title">{feature.title}</div>
                <p>{feature.text}</p>
              </div>
            ))}
          </div>

          <h4>How the calculation works</h4>
          <div className="card card-frame">
            <ol className="pipeline">
              {PIPELINE.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>

          <div className="card card-frame privacy-note">
            <strong>Privacy</strong>
            <p>
              Key derivation happens locally using the Beldex WASM bridge. Only the derived view key is sent to LWS to scan for your
              transactions; the private spend key is never stored and is cleared after each run.
            </p>
          </div>
        </div>
      )}

      {tab === "install" && (
        <div className="tab-panel" role="tabpanel" aria-label="How to Install">
          <h4>Install in 7 steps</h4>
          <div className="steps">
            {INSTALL_STEPS.map((step, index) => (
              <div className="card card-frame step" key={step.title}>
                <div className="step-num">{String(index + 1).padStart(2, "0")}</div>
                <div className="step-body">
                  <div className="step-title">{step.title}</div>
                  <p>{step.text}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="btn-primary" type="button" onClick={handleDownload} disabled={downloadState === "loading"}>
            {downloadLabel}
          </button>
          {downloadState === "error" && <p className="error">{downloadError}</p>}
          {downloadState === "done" && <p className="ok">beldex-burn-tracker.zip downloaded — unzip and load it in Chrome.</p>}
        </div>
      )}

      <footer className="status-footer">
        Results reflect only transactions returned by LWS for the derived address, not the full chain history. Private spend key grants spend authority.
      </footer>
    </div>
  )
}
