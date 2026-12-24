function wireSidePanel(): void {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {})
}

chrome.runtime.onInstalled.addListener(wireSidePanel)
chrome.runtime.onStartup.addListener(wireSidePanel)
wireSidePanel()
