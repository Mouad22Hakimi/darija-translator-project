# 🇲🇦 Darija Translator — LLM-powered RESTful Web Service

> Mini Project 2 | Advanced Distributed Programming Paradigms
> Part 2: Service-Oriented Model and Programming

---

## 📚 Table of Contents
1. [Conceptual Foundation](#conceptual-foundation)
2. [Architecture Overview](#architecture-overview)
3. [Prerequisites](#prerequisites)
4. [Step-by-Step Setup in VS Code](#step-by-step-setup-in-vs-code)
5. [Running Every Client](#running-every-client)
6. [Testing with Postman & cURL](#testing-with-postman--curl)
7. [UML Diagrams (for deliverable)](#uml-diagrams)
8. [Project Structure](#project-structure)
9. [Grading Checklist](#grading-checklist)

---

## Conceptual Foundation

### What is Service-Oriented Architecture (SOA)?

SOA is an architectural style where software components (services) communicate with each other over a network using standard protocols. Each service:

- Has a **well-defined interface** (contract)
- Is **loosely coupled** (doesn't depend on internal details of others)
- Is **interoperable** (any language can call it)
- Is **reusable** (multiple clients, one service)

In this project:
```
┌──────────────────────────────────────────────────────────────────┐
│  SERVICE PROVIDER         │  SERVICE CONSUMER                    │
│  ─────────────────────    │  ─────────────────────               │
│  Java REST Service        │  PHP client                          │
│  (TranslatorResource)     │  Python client                       │
│                           │  Chrome Extension                    │
│                           │  React Native app                    │
│                           │  Postman / cURL                      │
└──────────────────────────────────────────────────────────────────┘
```

### REST vs SOAP — Why REST?

| Aspect | REST | SOAP |
|---|---|---|
| Protocol | HTTP | HTTP, SMTP, etc. |
| Format | JSON (or XML) | XML only |
| Contract | OpenAPI / informal | WSDL (strict) |
| Complexity | Low | High |
| Performance | Better | Heavier |
| State | Stateless | Can be stateful |

REST is the dominant style for web services today. Our endpoint is RESTful because:
- Resources are identified by URLs (`/api/translate`)
- Actions use HTTP methods (`POST` for translation)
- It is **stateless** — each request carries all the info needed
- Responses use standard media types (`application/json`)

### Jakarta EE Stack

```
┌─────────────────────────────────────────────┐
│           APPLICATION LAYER                 │
│  TranslatorResource  (JAX-RS / REST)        │
│  GeminiService       (CDI Bean)             │
├─────────────────────────────────────────────┤
│           CONTAINER SERVICES                │
│  Jakarta REST  (JAX-RS)    ← HTTP handling  │
│  Jakarta CDI               ← Dependency Inj.│
│  Jakarta Security          ← Authentication │
├─────────────────────────────────────────────┤
│           APPLICATION SERVER                │
│       WildFly 31 / Payara 6                 │
├─────────────────────────────────────────────┤
│                  JVM                        │
└─────────────────────────────────────────────┘
```

### Basic Authentication Flow

```
Client                          Server
  │                               │
  │  POST /api/translate           │
  │  Authorization: Basic dHJhbn.. │
  │ ─────────────────────────────► │
  │                               │  1. Decode Base64 → "translator:pass123"
  │                               │  2. Verify against user store (file realm)
  │                               │  3. Check role "translator"
  │  200 OK { translatedText: .. }│
  │ ◄───────────────────────────── │
```

---

## Prerequisites

Install these before starting:

| Tool | Version | Download |
|---|---|---|
| Java JDK | 17+ | https://adoptium.net |
| Maven | 3.9+ | https://maven.apache.org |
| WildFly | 31+ | https://www.wildfly.org/downloads/ |
| VS Code | Latest | https://code.visualstudio.com |
| PHP | 8.x | https://www.php.net/downloads |
| Python | 3.10+ | https://python.org |
| Node.js | 18+ | https://nodejs.org (for React Native) |
| Google Chrome | Latest | For extension testing |

### VS Code Extensions to Install

Open VS Code → Extensions (Ctrl+Shift+X) and install:

1. **Extension Pack for Java** (Microsoft) — Java language support
2. **Maven for Java** (Microsoft) — Maven commands in VS Code
3. **Thunder Client** — REST API testing (alternative to Postman)
4. **PHP Intelephense** — PHP language support
5. **Python** (Microsoft) — Python language support

---

## Step-by-Step Setup in VS Code

### Step 1 — Get a Gemini API Key (FREE)

1. Go to https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key (looks like `AIzaSy...`)
5. Open `rest-service/src/main/java/ma/translator/service/GeminiService.java`
6. Replace `YOUR_GEMINI_API_KEY_HERE` with your key

> Alternative: set an environment variable so you don't hardcode the key:
> ```bash
> # Windows (PowerShell)
> $env:GEMINI_API_KEY = "AIzaSy..."
>
> # macOS / Linux
> export GEMINI_API_KEY="AIzaSy..."
> ```

---

### Step 2 — Download & Configure WildFly

WildFly is the Jakarta EE application server that hosts your REST service.

```bash
# 1. Download WildFly 31 from wildfly.org
#    Extract it to a convenient location, e.g.:
#    Windows: C:\wildfly-31.0.0.Final
#    macOS:   ~/wildfly-31.0.0.Final
#    Linux:   /opt/wildfly-31.0.0.Final

# 2. Start WildFly
# Windows:
C:\wildfly-31.0.0.Final\bin\standalone.bat

# macOS / Linux:
~/wildfly-31.0.0.Final/bin/standalone.sh
```

Wait until you see: `WildFly Full ... started in ...ms`

```bash
# 3. Open the admin console:
http://localhost:9990

# First time: create an admin user
C:\wildfly-31.0.0.Final\bin\add-user.bat     # Windows
~/wildfly-31.0.0.Final/bin/add-user.sh        # macOS/Linux
# Type: a (Management User) → username: admin → password: Admin#1234

# 4. Add the "translator" application user (for Basic Auth)
C:\wildfly-31.0.0.Final\bin\add-user.bat     # Windows
~/wildfly-31.0.0.Final/bin/add-user.sh        # macOS/Linux
# Type: b (Application User) → username: translator → password: pass123
# Groups: translator
```

---

### Step 3 — Open the Project in VS Code

```bash
# Clone or copy the project, then open the rest-service folder:
code rest-service/
```

In VS Code:
1. Open the **Command Palette** (Ctrl+Shift+P)
2. Type `Java: Open Java Projects` — this triggers Maven import
3. Wait for VS Code to download dependencies (first time takes a few minutes)

You should see the Maven sidebar with your project.

---

### Step 4 — Build the WAR file

**Option A: Terminal in VS Code**
```bash
# Open terminal: Ctrl+`
cd rest-service
mvn clean package
```

Success output ends with:
```
[INFO] BUILD SUCCESS
[INFO] darija-translator.war
```

**Option B: Maven sidebar**
- Click the Maven icon (M) in the left sidebar
- Expand `darija-translator` → `Lifecycle`
- Click `package`

---

### Step 5 — Deploy to WildFly

```bash
# Copy the WAR to WildFly's deployments folder
# Windows:
copy rest-service\target\darija-translator.war C:\wildfly-31.0.0.Final\standalone\deployments\

# macOS / Linux:
cp rest-service/target/darija-translator.war ~/wildfly-31.0.0.Final/standalone/deployments/
```

WildFly auto-deploys. Watch the WildFly console for:
```
Deployed "darija-translator.war"
```

> **Tip:** You can also deploy via the admin console at http://localhost:9990 → Deployments → Add

---

### Step 6 — Test the Health Endpoint

Open your browser or use cURL:
```bash
curl http://localhost:8080/darija-translator/api/translate/health
```

Expected response:
```json
{"status": "UP", "service": "Darija Translator"}
```

---

## Running Every Client

### PHP Client

```bash
# Install PHP if not already installed
# Then start PHP's built-in server:
cd php-client
php -S localhost:8000

# Open in browser:
http://localhost:8000
```

### Python Client (CLI)

```bash
cd python-client
pip install requests

# Translate a single phrase:
python client.py "Good morning"

# Translate French text:
python client.py "Bonjour tout le monde" --lang French

# Check service health:
python client.py --health

# Start as Flask web server:
pip install flask
python client.py --server
# Then open: http://localhost:5000
```

### Chrome Extension

1. Open Chrome → navigate to `chrome://extensions/`
2. Enable **Developer Mode** (toggle top-right)
3. Click **"Load unpacked"**
4. Select the `chrome-extension/` folder
5. The extension appears in the toolbar
6. Go to any webpage, **select some text**, right-click → **"Translate to Darija"**
7. The side panel opens with the translation

> **Note:** Chrome extensions require actual PNG icon files in `chrome-extension/icons/`.
> Create 3 PNG files: `icon16.png`, `icon48.png`, `icon128.png` (can be simple colored squares).

### React Native App

```bash
cd react-native-client

# Create Expo project first:
npx create-expo-app DarijaTranslator
cd DarijaTranslator

# Replace App.js with our App.js
cp ../App.js ./App.js

# Start the development server:
npx expo start

# Scan QR code with Expo Go app on your phone
# OR press 'a' for Android emulator, 'i' for iOS simulator
```

> **Important for physical device:** Change `SERVER_URL` in `App.js` from
> `http://10.0.2.2:8080/...` to `http://YOUR_PC_IP:8080/...`
> Find your IP: `ipconfig` (Windows) or `ifconfig` (macOS/Linux)

---

## Testing with Postman & cURL

### cURL Examples

```bash
# 1. Health check (no auth required)
curl -v http://localhost:8080/darija-translator/api/translate/health

# 2. Translate with Basic Auth
curl -X POST http://localhost:8080/darija-translator/api/translate \
     -H "Content-Type: application/json" \
     -H "Authorization: Basic dHJhbnNsYXRvcjpwYXNzMTIz" \
     -d '{"text": "Good morning", "sourceLang": "English"}'

# The Base64 value above = base64("translator:pass123")
# Generate it yourself:
echo -n "translator:pass123" | base64

# 3. Translate French
curl -X POST http://localhost:8080/darija-translator/api/translate \
     --user translator:pass123 \
     -H "Content-Type: application/json" \
     -d '{"text": "Comment allez-vous?", "sourceLang": "French"}'

# 4. Test without auth (should return 401 Unauthorized)
curl -v -X POST http://localhost:8080/darija-translator/api/translate \
     -H "Content-Type: application/json" \
     -d '{"text": "Hello"}'
```

### Postman Setup

1. Open Postman → New Request
2. Method: `POST`
3. URL: `http://localhost:8080/darija-translator/api/translate`
4. Tab **Authorization** → Type: `Basic Auth`
   - Username: `translator`
   - Password: `pass123`
5. Tab **Body** → `raw` → `JSON`:
   ```json
   {
     "text": "How are you?",
     "sourceLang": "English"
   }
   ```
6. Click **Send**

Expected response:
```json
{
  "originalText": "How are you?",
  "translatedText": "Kif dayr / Kif dayra?",
  "sourceLang": "English",
  "targetLang": "Moroccan Arabic (Darija)",
  "processingTimeMs": 1234
}
```

---

## UML Diagrams

### Class Diagram (for your deliverable)

```
┌─────────────────────────────────┐
│  <<Application>>                │
│  TranslatorApplication          │
│  @ApplicationPath("/api")       │
└──────────────┬──────────────────┘
               │
               │ registers
               ▼
┌─────────────────────────────────┐      ┌────────────────────────┐
│  <<Resource>>                   │      │  <<Model>>             │
│  TranslatorResource             │      │  TranslationRequest    │
│  @Path("/translate")            │ uses │────────────────────────│
│  ─────────────────────────────  │─────►│ - text: String         │
│  + translate(req): Response     │      │ - sourceLang: String   │
│  + healthCheck(): Response      │      └────────────────────────┘
│  + corsPreFlight(): Response    │
└──────────────┬──────────────────┘      ┌────────────────────────┐
               │                         │  <<Model>>             │
               │ @Inject                 │  TranslationResponse   │
               ▼                         │────────────────────────│
┌─────────────────────────────────┐      │ - originalText         │
│  <<Service>>                    │      │ - translatedText       │
│  GeminiService                  │      │ - sourceLang           │
│  @ApplicationScoped             │      │ - targetLang           │
│  ─────────────────────────────  │      │ - processingTimeMs     │
│  + translate(text, lang): String│      └────────────────────────┘
│  - extractTranslation(): String │
└──────────────┬──────────────────┘
               │ HTTP POST (OkHttp)
               ▼
        [Google Gemini API]
```

### Deployment Diagram (for your deliverable)

```
┌──────────────────────────────────────────────┐
│              CLIENT SIDE                     │
│                                              │
│  ┌──────────────┐   ┌──────────────────────┐ │
│  │ Chrome       │   │  PHP Server          │ │
│  │ Extension    │   │  php -S :8000        │ │
│  └──────┬───────┘   └──────────┬───────────┘ │
│         │                      │             │
│  ┌──────┴───────┐   ┌──────────┴───────────┐ │
│  │ Python CLI   │   │  React Native (Expo) │ │
│  │ / Flask :5000│   │  Android / iOS       │ │
│  └──────┬───────┘   └──────────┬───────────┘ │
└─────────┼──────────────────────┼─────────────┘
          │   HTTP/REST (JSON)   │
          │   Basic Auth         │
          ▼                      ▼
┌──────────────────────────────────────────────┐
│              SERVER SIDE                     │
│  ┌────────────────────────────────────────┐  │
│  │   WildFly 31 Application Server :8080  │  │
│  │  ┌────────────────────────────────┐    │  │
│  │  │  darija-translator.war         │    │  │
│  │  │  TranslatorResource (@Path)    │    │  │
│  │  │  GeminiService (@AppScoped)    │    │  │
│  │  └────────────────────────────────┘    │  │
│  └────────────────────────────────────────┘  │
└─────────────────────┬────────────────────────┘
                      │ HTTPS (OkHttp)
                      ▼
           [Google Gemini Flash API]
           generativelanguage.googleapis.com
```

---

## Project Structure

```
darija-translator/
│
├── rest-service/                    ← Maven WAR project
│   ├── pom.xml                      ← Dependencies & build config
│   └── src/main/
│       ├── java/ma/translator/
│       │   ├── TranslatorApplication.java   ← @ApplicationPath
│       │   ├── resource/
│       │   │   └── TranslatorResource.java  ← REST endpoint
│       │   ├── model/
│       │   │   ├── TranslationRequest.java  ← Request DTO
│       │   │   └── TranslationResponse.java ← Response DTO
│       │   └── service/
│       │       └── GeminiService.java       ← LLM integration
│       └── webapp/WEB-INF/
│           ├── web.xml              ← Security (Basic Auth)
│           ├── glassfish-web.xml    ← Role mapping (Payara)
│           └── beans.xml            ← CDI activation
│
├── chrome-extension/                ← Manifest V3 Extension
│   ├── manifest.json
│   ├── background.js                ← Service worker
│   ├── sidepanel.html               ← Side panel UI
│   ├── sidepanel.js                 ← Side panel logic
│   └── icons/                       ← icon16.png, icon48.png, icon128.png
│
├── php-client/
│   └── index.php                    ← PHP REST client + web UI
│
├── python-client/
│   └── client.py                    ← CLI + Flask web server
│
└── react-native-client/
    └── App.js                       ← React Native mobile app
```

---

## Grading Checklist

### Core Requirements ✅
- [x] **Jakarta RESTful Web Service** — `TranslatorResource` with `translate()` method
- [x] **LLM Integration** — Google Gemini Flash via REST API
- [x] **Basic Authentication** — `web.xml` security constraint + WildFly realm
- [x] **Chrome Extension** — Manifest V3, `chrome.sidePanel` API, context menu
- [x] **PHP Client** — cURL-based REST consumer
- [x] **Python Client** — `requests`-based CLI + Flask web server
- [x] **React Native Mobile** — Cross-platform iOS/Android app
- [x] **Postman/cURL Testing** — See testing section above

### Deliverables ✅
- [x] **Maven Project** — `rest-service/` with `pom.xml`
- [x] **Client Projects** — chrome-extension, php-client, python-client, react-native-client
- [x] **Class Diagram** — Included above
- [x] **Deployment Diagram** — Included above
- [x] **README.md** — This file
- [ ] **Demo Video** — Record a 5-minute walkthrough (use OBS Studio)
- [ ] **GitHub Repository** — Push everything and add a descriptive README

### How to Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Darija Translator REST service and clients"
git remote add origin https://github.com/YOUR_USERNAME/darija-translator.git
git push -u origin main
```

### Extension Ideas (for bonus marks)
- [ ] **Speech-to-text input** — Use Web Speech API in the Chrome extension
- [ ] **Text-to-speech output** — Use `speechSynthesis` API for reading Darija aloud
- [ ] **Translation history** — Store past translations in `chrome.storage` or PHP session
- [ ] **Multiple target languages** — Add French Moroccan (Français marocain) option
- [ ] **Local LLM** — Replace Gemini with Ollama (llama3.2) for offline use

---

## Common Errors & Fixes

| Error | Cause | Fix |
|---|---|---|
| `401 Unauthorized` | Wrong credentials or user not created | Re-run `add-user.sh` for app user |
| `404 Not Found` | WAR not deployed or wrong URL | Check WildFly console, re-copy WAR |
| `503 Service Unavailable` | Gemini API key wrong or quota | Check `GEMINI_API_KEY`, visit aistudio.google.com |
| `Connection refused` | WildFly not running | Start WildFly with `standalone.sh` |
| Maven build fails | Java version mismatch | Check `java -version` → must be 17+ |
| Chrome extension error | `icons/` folder missing | Create placeholder PNG files in icons/ |
| React Native network error | Wrong IP address | Use your machine's LAN IP, not localhost |
