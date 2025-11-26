// firebase-init.js
// TODO: Replace with your actual Firebase config
// Get it from: Firebase Console → Project Settings → General → "Your apps" (Web)
//import { initializeApp } from "firebase/app"

var firebaseConfig = {
  apiKey: "AIzaSyDG2PTGEi9JX7AnGBdRDIchRToR6cgF6M4",
  authDomain: "portal-2ed24.firebaseapp.com",
  projectId: "portal-2ed24",
  storageBucket: "portal-2ed24.firebasestorage.app",
  messagingSenderId: "230899633758",
  appId: "1:230899633758:web:b33564ad5921d60e306ecf"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Firestore
var db = firebase.firestore();

// Storage
var storage = firebase.storage();
