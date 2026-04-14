/**
 * sidepanel.js — Logic for the Chrome Extension side panel
 *
 * CONCEPTS:
 * ─────────────────────────────────────────────────────────────
 * chrome.storage.local: Extension's key-value storage.
 *   Used to pass selected text from background.js to this panel.
 *
 * Fetch API: Modern browser API for making HTTP requests.
 *   We call our REST endpoint using fetch() with Basic Auth header.
 *
 * btoa(): Built-in function that encodes a string to Base64.
 *   Basic Auth requires: "Basic " + base64("username:password")
 * ─────────────────────────────────────────────────────────────
 */

// When the side panel opens, check if there's pending selected text
window.addEventListener("load", async () => {
    const data = await chrome.storage.local.get(["pendingText"]);
    if (data.pendingText) {
        document.getElementById("inputText").value = data.pendingText;
        // Clear it after reading so it doesn't persist
        await chrome.storage.local.remove("pendingText");
        // Auto-translate if text was injected from context menu
        doTranslate();
    }
});

async function doTranslate() {
    const text = document.getElementById("inputText").value.trim();
    const btn = document.getElementById("translateBtn");
    const resultBox = document.getElementById("resultBox");
    const metaText = document.getElementById("metaText");

    if (!text) {
        showError("Please enter text to translate.");
        return;
    }

    // Get credentials from the panel
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const serverUrl = document.getElementById("serverUrl").value;

    // Show loading state
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Translating...';
    resultBox.className = "result-box";
    resultBox.style.display = "none";
    metaText.textContent = "";

    // Build Basic Auth header
    // btoa("translator:pass123") → "dHJhbnNsYXRvcjpwYXNzMTIz"
    const credentials = btoa(`${username}:${password}`);

    const startTime = Date.now();

    try {
        const response = await fetch(serverUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Basic ${credentials}`
            },
            body: JSON.stringify({
                text: text,
                sourceLang: "English"
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Server error ${response.status}: ${errText}`);
        }

        const data = await response.json();
        const elapsed = Date.now() - startTime;

        resultBox.textContent = data.translatedText;
        resultBox.className = "result-box visible";
        metaText.textContent = `Translated in ${elapsed}ms · ${data.targetLang}`;

    } catch (err) {
        showError(err.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = "Translate to Darija 🇲🇦";
    }
}

function showError(msg) {
    const resultBox = document.getElementById("resultBox");
    resultBox.textContent = "Error: " + msg;
    resultBox.className = "result-box visible error";
}
