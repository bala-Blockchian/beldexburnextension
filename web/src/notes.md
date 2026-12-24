remove this session :



How the calculation works
Derive your Beldex address and private view key locally from the 64-hex private spend key.
Log in to the Light Wallet Server (LWS) and fetch get_address_txs, then dedupe by transaction hash.
Select only real sends (non-zero total_sent with a valid spent key image).
Look up each send hash on explorer.beldex.io and sum its burned amount — fees are never counted as burns.
Compare your burned BDX against total network burn from /api/emission.



dont neet to mention the side panel : side-panel extension  

remove this Your private spend key stays on your device. 


remove this point from what id does session

Native side panel
Opens in Chrome's built-in side panel beside your browser — no injected page overlays.