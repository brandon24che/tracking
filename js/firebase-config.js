// ============================================================
// FIREBASE CONFIG
// ------------------------------------------------------------
// Replace the values below with YOUR OWN Firebase project's
// web config. Get this from:
//   Firebase Console -> Project settings -> General
//   -> "Your apps" -> Web app -> SDK setup and configuration
//
// This project uses ONLY free-tier ("Spark plan") Firebase
// services: Firestore Database + Authentication. No billing
// account or credit card is required.
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  getAuth
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";


// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyByLPa7RAF0oo6WarSLd3GKqSHA7ZqMuj0",
  authDomain: "tracking-2ac3a.firebaseapp.com",
  projectId: "tracking-2ac3a",
  storageBucket: "tracking-2ac3a.firebasestorage.app",
  messagingSenderId: "913023679602",
  appId: "1:913023679602:web:b5d3cc3c0e9a67eebe96eb"
};

// Initialize Firebase
// const app = initializeApp(firebaseConfig);

// const firebaseConfig = {
//   apiKey: "YOUR_API_KEY",
//   authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
//   projectId: "YOUR_PROJECT_ID",
//   storageBucket: "YOUR_PROJECT_ID.appspot.com",
//   messagingSenderId: "YOUR_SENDER_ID",
//   appId: "YOUR_APP_ID"
// };

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
