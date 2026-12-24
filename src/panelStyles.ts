export const panelStyles = `
:host {
  --bbx-bg: #080b0a;
  --bbx-panel: #0f1512;
  --bbx-panel-2: #121b16;
  --bbx-border: #21302a;
  --bbx-border-strong: #2e463b;
  --bbx-text: #e9f2ec;
  --bbx-muted: #8fa398;
  --bbx-accent: #3ec745;
  --bbx-accent-strong: #2fb63a;
  --bbx-blue: #1574ad;
  --bbx-warn: #f0b429;
  --bbx-error: #ff6b6b;
  --bbx-radius: 14px;
}

:host {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: var(--bbx-text);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

* { box-sizing: border-box; }
button, input { font: inherit; }

.bbx-toggle {
  position: fixed;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px 10px 14px;
  background: linear-gradient(180deg, var(--bbx-accent), var(--bbx-accent-strong));
  color: #04140a;
  border: 1px solid rgba(62, 199, 69, 0.5);
  border-right: none;
  border-radius: 12px 0 0 12px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45), 0 0 24px rgba(62, 199, 69, 0.2);
  cursor: pointer;
  transition: right 0.32s cubic-bezier(0.22, 1, 0.36, 1);
  user-select: none;
}
:host(.is-open) .bbx-toggle { right: 400px; }
.bbx-toggle:hover { filter: brightness(1.08); }
.bbx-toggle-icon {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: #04140a;
  color: var(--bbx-accent);
  font-weight: 800;
  font-size: 13px;
}
.bbx-toggle-label { font-size: 12px; font-weight: 700; letter-spacing: 0.02em; }

.bbx-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 400px;
  max-width: 100vw;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, var(--bbx-panel), var(--bbx-bg));
  border-left: 1px solid var(--bbx-border-strong);
  box-shadow: -20px 0 60px rgba(0, 0, 0, 0.6);
  transform: translateX(100%);
  transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
:host(.is-open) .bbx-drawer { transform: translateX(0); }

.bbx-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--bbx-border);
  background: rgba(15, 21, 18, 0.9);
}
.bbx-brand { display: flex; align-items: center; gap: 12px; }
.bbx-logo {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(145deg, var(--bbx-accent), #1d7a25);
  color: #04140a;
  font-weight: 800;
  font-size: 20px;
  box-shadow: 0 6px 20px rgba(62, 199, 69, 0.25);
}
.bbx-title { margin: 0; font-size: 15px; font-weight: 700; letter-spacing: 0.01em; }
.bbx-subtitle { margin: 0; font-size: 11px; color: var(--bbx-muted); }
.bbx-close {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  background: transparent;
  border: 1px solid var(--bbx-border);
  border-radius: 8px;
  color: var(--bbx-muted);
  font-size: 18px;
  cursor: pointer;
}
.bbx-close:hover { color: var(--bbx-text); border-color: var(--bbx-border-strong); background: var(--bbx-panel-2); }

.bbx-body { flex: 1; overflow-y: auto; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
.bbx-body::-webkit-scrollbar { width: 5px; }
.bbx-body::-webkit-scrollbar-thumb { background: #2a3a32; border-radius: 3px; }

.bbx-card {
  background: var(--bbx-panel-2);
  border: 1px solid var(--bbx-border);
  border-radius: var(--bbx-radius);
  padding: 16px;
}
.bbx-label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 8px; color: var(--bbx-text); }
.bbx-input-row { display: flex; gap: 8px; }
.bbx-input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  background: var(--bbx-bg);
  border: 1px solid var(--bbx-border-strong);
  border-radius: 9px;
  color: var(--bbx-text);
  font-family: "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
  outline: none;
}
.bbx-input:focus { border-color: var(--bbx-accent); box-shadow: 0 0 0 3px rgba(62, 199, 69, 0.12); }
.bbx-input::placeholder { color: #5a6d63; }
.bbx-eye {
  padding: 0 11px;
  background: var(--bbx-bg);
  border: 1px solid var(--bbx-border-strong);
  border-radius: 9px;
  color: var(--bbx-muted);
  font-size: 11px;
  cursor: pointer;
}
.bbx-eye:hover { color: var(--bbx-text); }
.bbx-hint { margin: 8px 0 12px; font-size: 11px; color: var(--bbx-muted); }
.bbx-primary {
  width: 100%;
  padding: 11px 14px;
  background: linear-gradient(180deg, var(--bbx-accent), var(--bbx-accent-strong));
  border: none;
  border-radius: 9px;
  color: #04140a;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(62, 199, 69, 0.18);
}
.bbx-primary:hover:not(:disabled) { filter: brightness(1.08); }
.bbx-primary:disabled { opacity: 0.55; cursor: wait; }

.bbx-status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: var(--bbx-panel-2);
  border: 1px solid var(--bbx-border);
  border-radius: 10px;
  font-size: 12px;
  color: var(--bbx-muted);
  flex-wrap: wrap;
}
.bbx-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--bbx-border-strong);
  border-top-color: var(--bbx-accent);
  border-radius: 50%;
  animation: bbx-spin 0.8s linear infinite;
  flex-shrink: 0;
}
@keyframes bbx-spin { to { transform: rotate(360deg); } }
.bbx-status-text { flex: 1; min-width: 140px; }
.bbx-progress { width: 100%; height: 4px; background: var(--bbx-bg); border-radius: 2px; overflow: hidden; }
.bbx-progress-bar { width: 0; height: 100%; background: var(--bbx-accent); transition: width 0.2s ease; }

.bbx-error {
  padding: 12px 14px;
  background: rgba(255, 107, 107, 0.1);
  border: 1px solid rgba(255, 107, 107, 0.35);
  border-radius: 10px;
  color: var(--bbx-error);
  font-size: 12px;
}
.bbx-error strong { display: block; margin-bottom: 3px; }

.bbx-results { display: flex; flex-direction: column; gap: 10px; }
.bbx-metric {
  background: var(--bbx-panel-2);
  border: 1px solid var(--bbx-border);
  border-radius: var(--bbx-radius);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.bbx-metrics-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.bbx-metric-label { font-size: 11px; color: var(--bbx-muted); }
.bbx-metric-value {
  font-family: "Space Mono", "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
  font-size: 22px;
  font-weight: 700;
  word-break: break-word;
}
.bbx-metric-wide .bbx-metric-value { font-size: 28px; }
.bbx-accent { color: var(--bbx-accent); }
.bbx-detail { font-size: 11px; color: var(--bbx-muted); padding: 2px 2px 0; }
.bbx-warn { color: var(--bbx-warn); }

.bbx-footer {
  padding: 12px 20px 16px;
  border-top: 1px solid var(--bbx-border);
  font-size: 10.5px;
  color: var(--bbx-muted);
  background: rgba(8, 11, 10, 0.6);
}

[hidden] { display: none !important; }
@media (prefers-reduced-motion: reduce) {
  .bbx-drawer, .bbx-toggle, .bbx-progress-bar { transition: none; }
  .bbx-spinner { animation: none; }
}
`
