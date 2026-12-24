import { deriveWalletMaterial } from "./lib/bridge"
import { fetchNetworkBurnAtomic, fetchTransactionBurnedAtomic } from "./lib/explorer"
import { lwsGetAddressTxs, lwsLogin } from "./lib/lws"
import type { BackgroundToPanelMessage, PanelMessage } from "./lib/messages"
import { runBurnTrack, StageError, type RunDeps } from "./lib/run"

const activeRuns = new Map<number, AbortController>()

function postToTab(tabId: number, message: BackgroundToPanelMessage): void {
  void chrome.tabs.sendMessage(tabId, message).catch(() => {})
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError"
}

async function handleRun(request: Extract<PanelMessage, { type: "RUN_BURN_TRACK" }>, tabId: number): Promise<void> {
  activeRuns.get(tabId)?.abort()
  const controller = new AbortController()
  activeRuns.set(tabId, controller)
  const runId = request.runId

  const deps: RunDeps = {
    derive: deriveWalletMaterial,
    lwsLogin,
    lwsGetAddressTxs,
    fetchTransactionBurnedAtomic,
    fetchNetworkBurnAtomic,
    onProgress: (update) => {
      postToTab(tabId, { type: "BURN_PROGRESS", runId, ...update })
    },
  }

  try {
    const summary = await runBurnTrack(request.privateSpendKey, deps, controller.signal)
    postToTab(tabId, { type: "BURN_RESULT", runId, ok: true, summary })
  } catch (error) {
    if (isAbort(error) || controller.signal.aborted) return
    const stage = error instanceof StageError ? error.stage : "DERIVE"
    const message = error instanceof Error ? error.message : String(error)
    postToTab(tabId, { type: "BURN_RESULT", runId, ok: false, error: { stage, message } })
  } finally {
    request.privateSpendKey = ""
    if (activeRuns.get(tabId) === controller) activeRuns.delete(tabId)
  }
}

chrome.runtime.onMessage.addListener((message: PanelMessage, sender, sendResponse) => {
  if (message?.type === "CANCEL_BURN_TRACK" && typeof sender.tab?.id === "number") {
    activeRuns.get(sender.tab.id)?.abort()
    activeRuns.delete(sender.tab.id)
    sendResponse({ ok: true })
    return false
  }

  if (message?.type === "RUN_BURN_TRACK" && typeof sender.tab?.id === "number") {
    void handleRun(message, sender.tab.id)
    sendResponse({ ok: true })
    return false
  }

  return false
})
