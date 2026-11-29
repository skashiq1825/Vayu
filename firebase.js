// Firebase SDK
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

// Firebase Authentication SDK
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyC-tawtxcHavdnbet4El7t6o3XpS5UOTlg",
    authDomain: "vayu-a9ab8.firebaseapp.com",
    projectId: "vayu-a9ab8",
    storageBucket: "vayu-a9ab8.firebasestorage.app",
    messagingSenderId: "505704548021",
    appId: "1:505704548021:web:940c998341dee6db3d20fc"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
const auth = getAuth(app);
const db = getFirestore(app);

// Export
export { app, auth, db };