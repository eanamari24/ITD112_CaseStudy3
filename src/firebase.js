// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyA6P03_pcN3Tf6Oz18518e-Au0pP_eahJs",
  authDomain: "mariquit-51815.firebaseapp.com",
  projectId: "mariquit-51815",
  storageBucket: "mariquit-51815.firebasestorage.app",
  messagingSenderId: "584409657230",
  appId: "1:584409657230:web:fc5e5356c262da11007edf",
  measurementId: "G-S9JCEZMVRY"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
