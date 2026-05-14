// public/firebase-messaging-sw.js
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyCP_u5OX5tNYV8NuMx2LZjak1pAMFWHPeE",
  authDomain: "meatbanquet-a8faa.firebaseapp.com",
  projectId: "meatbanquet-a8faa",
  storageBucket: "meatbanquet-a8faa.firebasestorage.app",
  messagingSenderId: "331512833653",
  appId: "1:331512833653:web:54326afc12cb9cc30c7a3c",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("🔥 Background message:", payload);
  self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body,
    icon: "/logo.png",
  });
});