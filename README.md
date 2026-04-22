# NumDuel — Real-Time Multiplayer Number Game

Two players anywhere in the world can play together using a 5-digit game code.
Powered by **Firebase Realtime Database** for live internet sync.

---

## How It Works

- Player 1 creates a game → Firebase generates a room → gets a 5-digit code
- Player 2 enters the code on their device (any device, any network, anywhere)
- Firebase pushes all game moves in real-time to both devices instantly
- No polling, no delays — true real-time sync over the internet

---

## Step 1 — Firebase Setup (FREE, takes ~5 minutes)

### 1.1 Create a Firebase Project
1. Go to https://console.firebase.google.com
2. Click **Add project** → name it `numduel` → click through the wizard
3. Disable Google Analytics (not needed) → **Create project**

### 1.2 Create a Realtime Database
1. In the left sidebar click **Build → Realtime Database**
2. Click **Create Database**
3. Choose your region (pick closest to you)
4. Select **Start in test mode** → click **Enable**
   > Test mode allows read/write for 30 days — fine for personal use.
   > For production, set proper security rules (see Step 1.4)

### 1.3 Register a Web App & get your config
1. Click the ⚙️ gear icon → **Project settings**
2. Scroll down to **Your apps** → click the **</>** (Web) icon
3. Register the app with nickname `numduel-web` → click **Register app**
4. You'll see a `firebaseConfig` object — copy all the values

### 1.4 Paste config into the project
Open `src/firebase.js` and replace the placeholder values:

```js
const firebaseConfig = {
  apiKey:            "AIzaSy...",           // ← paste yours
  authDomain:        "numduel.firebaseapp.com",
  databaseURL:       "https://numduel-default-rtdb.firebaseio.com",  // ← CRITICAL
  projectId:         "numduel",
  storageBucket:     "numduel.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123:web:abc123",
}
```

> ⚠️ The `databaseURL` field is the most important — it must match the URL shown
> in Firebase Console under Realtime Database.

### 1.5 (Optional) Production security rules
In Firebase Console → Realtime Database → Rules, replace with:

```json
{
  "rules": {
    "games": {
      "$gameId": {
        ".read": true,
        ".write": true,
        ".validate": "newData.hasChildren(['p1Name', 'p1Secret', 'phase'])"
      }
    }
  }
}
```

---

## Step 2 — Run Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open http://localhost:5173 — the game runs in your browser.

To test with two players locally, open two browser tabs.
To test across two devices on the same WiFi:

```bash
npm run dev -- --host
# then open http://YOUR_LOCAL_IP:5173 on both devices
```

---

## Step 3 — Host on the Internet (FREE)

Once hosted, anyone in the world can play using just a browser URL.

### Option A — Netlify (easiest, recommended)

1. Install Netlify CLI:
   ```bash
   npm install -g netlify-cli
   ```
2. Build the project:
   ```bash
   npm run build
   ```
3. Deploy:
   ```bash
   netlify deploy --prod --dir=dist
   ```
4. Netlify gives you a URL like `https://numduel-abc123.netlify.app`

Or use the **drag-and-drop** method:
1. Run `npm run build`
2. Go to https://app.netlify.com
3. Drag the `dist/` folder onto the page
4. Done — your URL is ready instantly!

### Option B — Vercel

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```
2. Deploy:
   ```bash
   vercel --prod
   ```
3. Vercel gives you a URL like `https://numduel.vercel.app`

### Option C — Firebase Hosting (keeps everything in one place)

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init hosting
   ```
2. When asked about public directory, enter: `dist`
3. Build and deploy:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```
4. Your URL: `https://numduel.web.app`

---

## Project File Structure

```
numduel/
├── index.html          ← entry point + all CSS keyframe animations
├── vite.config.js      ← Vite config
├── package.json        ← dependencies
└── src/
    ├── main.jsx        ← React entry point
    ├── firebase.js     ← Firebase config (YOU FILL THIS IN)
    └── App.jsx         ← entire game — UI + Firebase sync logic
```

---

## How the Real-Time Sync Works

```
Player 1 (Device A)                Firebase RTDB               Player 2 (Device B)
       |                                  |                             |
  Creates game ──────── writes room ────► |                             |
  Shows code            /games/12345      |                             |
       |                                  |                             |
       |                          ◄─── onValue() ────── enters code ───|
       |                                  |              joins room      |
       |  ◄──── onValue() fires ──────────|                             |
  Game starts!                            |                        Game starts!
       |                                  |                             |
  Guess 50 ────────── update() ─────────► |                             |
       |              history[]           | ◄── onValue() fires ────────|
       |                                  |   sees guess 50             |
       |                                  |                   "Above ↑"─|──► update()
       |  ◄──── onValue() fires ──────────|                             |
  Sees ↑ clue                             |                             |
```

Every `update()` call triggers `onValue()` on all connected clients instantly — that's how both devices stay in sync across the internet.

---

## Game Rules

1. Player 1 creates a game and gets a 5-digit code
2. Player 2 enters the code anywhere in the world
3. Both secretly pick a number between 1 and 99
4. Player 1 guesses Player 2's number
5. Player 2 gives a clue: **↑ above** or **↓ below**
6. Player 2 then guesses Player 1's number
7. Player 1 gives a clue in return
8. Alternate until someone guesses exactly — they win!

---

## Tech Stack

| Layer        | Technology                          |
|--------------|-------------------------------------|
| UI Framework | React 18                            |
| Build Tool   | Vite 5                              |
| Database     | Firebase Realtime Database v10      |
| Sync Method  | `onValue()` WebSocket listener      |
| Hosting      | Netlify / Vercel / Firebase Hosting |
| Styling      | Pure inline CSS + CSS keyframes     |
| Fonts        | Space Mono + Syne (Google Fonts)    |
