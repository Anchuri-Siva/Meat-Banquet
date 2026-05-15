import { initializeApp } from "firebase/app";
import { getMessaging, onMessage } from "firebase/messaging";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCP_u5OX5tNYV8NuMx2LZjak1pAMFWHPeE",
  authDomain: "meatbanquet-a8faa.firebaseapp.com",
  projectId: "meatbanquet-a8faa",
  storageBucket: "meatbanquet-a8faa.firebasestorage.app",
  messagingSenderId: "331512833653",
  appId: "1:331512833653:web:54326afc12cb9cc30c7a3c",
  measurementId: "G-X956FDBSJ5"
};

const app = initializeApp(firebaseConfig);
export const messaging = getMessaging(app);

// 🔥 THIS IS WHAT YOU'RE MISSING
// Handles notifications when the admin tab IS open
onMessage(messaging, (payload) => {
  console.log("🔥 Foreground FCM received:", payload);
  if (Notification.permission === "granted") {
    new Notification(payload.notification.title, {
      body: payload.notification.body,
      icon: "/logo.png",
    });
  }
});

const analytics = getAnalytics(app);