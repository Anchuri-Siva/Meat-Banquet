// Import Firebase core
import { initializeApp } from "firebase/app";

// 🔥 IMPORT THIS
import { getMessaging } from "firebase/messaging";

// (Optional)
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCP_u5OX5tNYV8NuMx2LZjak1pAMFWHPeE",
  authDomain: "meatbanquet-a8faa.firebaseapp.com", // ✅ FIX THIS (remove brackets)
  projectId: "meatbanquet-a8faa",
  storageBucket: "meatbanquet-a8faa.firebasestorage.app",
  messagingSenderId: "331512833653",
  appId: "1:331512833653:web:54326afc12cb9cc30c7a3c",
  measurementId: "G-X956FDBSJ5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// 🔥 ADD THIS (MOST IMPORTANT)
export const messaging = getMessaging(app);

// Optional
const analytics = getAnalytics(app);