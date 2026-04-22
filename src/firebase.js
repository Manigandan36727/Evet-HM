// ─────────────────────────────────────────────────────────────────────────────
// STEP 1: Go to https://console.firebase.google.com
// STEP 2: Create a new project (e.g. "numduel")
// STEP 3: Click "Add app" → Web → register app
// STEP 4: Go to Build → Realtime Database → Create database
//         Choose "Start in test mode" (fine for development)
// STEP 5: Copy your config values below
// ─────────────────────────────────────────────────────────────────────────────

import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

const firebaseConfig = {
  apiKey: "AIzaSyCMUesuWHSvlZx9ehnwt7iicNliSzbcLnY",
  authDomain: "evett-hm.firebaseapp.com",
  databaseURL: "https://evett-hm-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "evett-hm",
  storageBucket: "evett-hm.firebasestorage.app",
  messagingSenderId: "792439264669",
  appId: "1:792439264669:web:fd9f87efcd8c1a064d8b74",
  measurementId: "G-NJK6R2XPHN"
};


const app = initializeApp(firebaseConfig)
export const db = getDatabase(app)
