(()=>{var E=`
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
`;var I=/^[0-9a-f]{64}$/i,A={DERIVE:"Key derivation failed",LWS_LOGIN:"LWS login failed",LWS_TXS:"LWS transaction fetch failed",EXPLORER_TX:"Explorer lookup failed",EMISSION:"Network burn fetch failed"};function L(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function N(r){let b=BigInt(r)/1000000000n,a=BigInt(r)%1000000000n;if(a===0n)return b.toLocaleString();return`${b.toLocaleString()}.${a.toString().padStart(9,"0").replace(/0+$/,"")}`}function T(){if(document.getElementById("bbx-root"))return;let r=document.createElement("div");r.id="bbx-root";let b=r.attachShadow({mode:"open"}),a=document.createElement("style");a.textContent=E,b.appendChild(a);let x=document.createElement("div");x.innerHTML=`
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
  `,b.appendChild(x),(document.documentElement??document.body).appendChild(r);let t=(e)=>x.querySelector(e),c=t(".bbx-toggle"),S=t(".bbx-close"),v=t(".bbx-eye"),p=t("#bbx-key"),u=t("#bbx-submit"),s=t("#bbx-status"),m=t("#bbx-status-text"),g=t("#bbx-progress-bar"),d=t("#bbx-error"),y=t("#bbx-results"),B=t("#bbx-total"),M=t("#bbx-burned"),w=t("#bbx-percent"),H=t("#bbx-detail"),z=t("#bbx-footer"),o=null,k=!1,R=()=>{if(o)o=null,chrome.runtime.sendMessage({type:"CANCEL_BURN_TRACK"}).catch(()=>{})},l=(e)=>{if(!e)R();r.classList.toggle("is-open",e),c.setAttribute("aria-expanded",String(e))},C=()=>{s.hidden=!0,g.style.width="0%",d.hidden=!0,d.innerHTML=""},f=(e)=>{k=e,u.disabled=e,u.textContent=e?"Tracking...":"Track Burn"},_=(e)=>{B.textContent=e.totalTransactions.toLocaleString(),M.textContent=`${e.burnedBdx} BDX`,w.textContent=e.percent===null?"N/A":`${e.percent}%`,w.classList.toggle("bbx-warn",e.percent===null);let n=[`${e.sendsScanned.toLocaleString()} sends checked`];if(e.explorerFailures>0)n.push(`<span class="bbx-warn">${e.explorerFailures} explorer lookup(s) failed</span>`);if(e.networkBurnAtomic!==null)n.push(`network burn: ${N(e.networkBurnAtomic)} BDX`);else n.push('<span class="bbx-warn">network burn unavailable &mdash; percentage not computed</span>');if(H.innerHTML=n.join(" &middot; "),e.scannedHeight!==null){let i=e.blockchainHeight===null?"":` / ${e.blockchainHeight.toLocaleString()}`;z.textContent=`Results reflect only transactions returned by LWS (scanned height ${e.scannedHeight.toLocaleString()}${i}), not the full chain history. Private spend key grants spend authority.`}y.hidden=!1},h=(e,n)=>{d.innerHTML=`<strong>${L(e)}</strong>${L(n)}`,d.hidden=!1};c.addEventListener("click",()=>l(!r.classList.contains("is-open"))),c.addEventListener("keydown",(e)=>{if(e.key==="Enter"||e.key===" ")e.preventDefault(),l(!r.classList.contains("is-open"))}),S.addEventListener("click",()=>l(!1)),document.addEventListener("keydown",(e)=>{if(e.key==="Escape"&&r.classList.contains("is-open"))l(!1)}),v.addEventListener("click",()=>{let e=p.type==="password";p.type=e?"text":"password",v.textContent=e?"Hide":"Show"}),u.addEventListener("click",()=>{if(k)return;let e=p.value.trim().replace(/^0x/i,"");if(!I.test(e)){h("Invalid private spend key","Enter exactly 64 hexadecimal characters.");return}C(),y.hidden=!0,f(!0),s.hidden=!1,m.textContent="Starting...";let n=crypto.randomUUID();o=n,chrome.runtime.sendMessage({type:"RUN_BURN_TRACK",runId:n,privateSpendKey:e}).catch((i)=>{if(o!==n)return;o=null,f(!1),s.hidden=!0,h("Extension error",i instanceof Error?i.message:String(i))})}),chrome.runtime.onMessage.addListener((e)=>{if(!e||e.runId!==o)return;if(e.type==="BURN_PROGRESS"){if(m.textContent=e.message,e.total&&e.total>0)g.style.width=`${Math.round((e.done??0)/e.total*100)}%`;return}if(e.type==="BURN_RESULT")if(o=null,f(!1),s.hidden=!0,g.style.width="0%",e.ok&&e.summary)_(e.summary);else{let n=e.error?.stage?A[e.error.stage]:"Tracking failed";h(n,e.error?.message??"Unknown error")}})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",T,{once:!0});else T();})();

//# debugId=FD3BF89EFF94A70364756E2164756E21
