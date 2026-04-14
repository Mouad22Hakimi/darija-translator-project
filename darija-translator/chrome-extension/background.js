/**
 * background.js — Chrome Extension Service Worker (Manifest V3)
 *
 * CONCEPTS:
 * ─────────────────────────────────────────────────────────────
 * Service Worker: A background script that runs independently of any tab.
 * In MV3, service workers REPLACE persistent background pages.
 * They start on demand and sleep when idle (event-driven).
 *
 * Context Menu: The right-click menu in Chrome. We add a custom item
 * that appears when text is selected on any webpage.
 *
 * chrome.sidePanel API: Allows extensions to display content in a
 * side panel alongside the main web page content.
 * ─────────────────────────────────────────────────────────────
 */

// Create the context menu item when the extension is installed
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: "translate-to-darija",
        title: "Translate to Darija",
        contexts: ["selection"]   // Only show when text is selected
    });
    console.log("Darija Translator installed!");
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === "translate-to-darija") {
        const selectedText = info.selectionText;

        // Store the selected text so the side panel can retrieve it
        await chrome.storage.local.set({
            pendingText: selectedText,
            timestamp: Date.now()
        });

        // Open the side panel in the current window
        await chrome.sidePanel.open({ windowId: tab.windowId });
    }
});

// Allow the side panel to open when the extension icon is clicked
chrome.action.onClicked.addListener(async (tab) => {
    await chrome.sidePanel.open({ windowId: tab.windowId });
});
