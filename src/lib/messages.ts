export type Stage = "DERIVE" | "LWS_LOGIN" | "LWS_TXS" | "EXPLORER_TX" | "EMISSION"

export interface BurnError {
  stage: Stage
  message: string
}

export interface SendBurnResult {
  hash: string
  burnedAtomic: string | null
  error?: string
}

export interface BurnSummary {
  totalTransactions: number
  sendsScanned: number
  sendHashes: string[]
  sendResults: SendBurnResult[]
  burnedAtomic: string
  burnedBdx: string
  networkBurnAtomic: string | null
  percent: string | null
  explorerFailures: number
  scannedHeight: number | null
  blockchainHeight: number | null
}

export type RunRequest = {
  type: "RUN_BURN_TRACK"
  runId: string
  privateSpendKey: string
}

export type CancelRequest = {
  type: "CANCEL_BURN_TRACK"
}

export type PanelMessage = RunRequest | CancelRequest

export type BurnProgressMessage = {
  type: "BURN_PROGRESS"
  runId: string
  stage: Stage
  message: string
  done?: number
  total?: number
}

export type BurnResultMessage = {
  type: "BURN_RESULT"
  runId: string
  ok: boolean
  summary?: BurnSummary
  error?: BurnError
}

export type BackgroundToPanelMessage = BurnProgressMessage | BurnResultMessage
