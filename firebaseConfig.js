"use client"

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { doc, setDoc } from "firebase/firestore"; 
import { collection, addDoc } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBovQotSTEnVH45ios4UNatz_A3fgDAi4k",
  authDomain: "crm1-554c4.firebaseapp.com",
  projectId: "crm1-554c4",
  storageBucket: "crm1-554c4.firebasestorage.app",
  messagingSenderId: "348612969593",
  appId: "1:348612969593:web:77fbd7450022fb578000a8",
  measurementId: "G-NMEQHEXPER"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth, collection, addDoc, getAnalytics, doc, setDoc }; // Exporting them to be used in other components
