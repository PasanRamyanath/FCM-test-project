# InfantGuardian FCM Web Test

This folder contains a minimal web page that obtains an FCM web registration token, plus a small Node.js sender/server to:
- subscribe that token to an FCM topic (server-side)
- send test notifications to the topic (topic-based)

## 1) Run the web page and get a token

Serve this folder with a local web server (service workers require an origin).

### Option A: VS Code Live Server
- Right-click `inference.html` → **Open with Live Server**

### Option B: Python
```bash
python -m http.server 5500
```
Open:
- `http://127.0.0.1:5500/inference.html`

You should see `FCM Token: ...` in the page and console.

## 2) Send a test notification from your machine

### Prerequisites
- Node.js installed
- A Firebase **Service Account** JSON (Firebase Console → Project settings → Service accounts → Generate new private key)

Save it as `service-account.json` in this folder (it is gitignored).

### Install dependencies
```bash
npm install
```

### Set credentials env var (PowerShell)
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "$PWD\service-account.json"
```

### Send a message
```powershell
node .\send-fcm.js --topic "infantguardian-alerts" --title "Test" --body "Hello from server" --data "event=cry,level=3"
```

### Subscribe a token to a topic (server-side)
```powershell
node .\send-fcm.js --subscribe --topic "infantguardian-alerts" --token "PASTE_TOKEN_HERE"
```

### One-click send from the web page (recommended)

- Start the local send server (in this project folder):
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "$PWD\infantguardian-d495b-2a9ddd348be2.json"
npm run start-server
```
- Serve `inference.html` with Live Server or `python -m http.server 5500` and open the page.
- The page will automatically POST the token to `http://127.0.0.1:3000/subscribe` (topic subscription).
- Click the **Send Test Message (one-click)** button — the page will POST to `http://127.0.0.1:3000/send-topic` and the server will send to the topic.

## Notes / Troubleshooting
- If you don’t receive anything while the page is open: check DevTools console and verify you’re sending to the exact token currently shown.
- Background notifications rely on `firebase-messaging-sw.js`.
- Tokens can change; re-copy the latest token after reloads or permission changes.
