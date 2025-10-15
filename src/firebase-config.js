// Firebase Configuration
// Replace these values with your actual Firebase project credentials

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
// Import the functions you need from the SDKs you need

import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBiEF5BYT4fVaJl5IqPPSA0Ppj8oAz6mbw",
  authDomain: "requirementconverter.firebaseapp.com",
  projectId: "requirementconverter",
  storageBucket: "requirementconverter.firebasestorage.app",
  messagingSenderId: "365084710487",
  appId: "1:365084710487:web:bca01d6efc09932993f512",
  measurementId: "G-2PV1X8FVYP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;
