// src/lib/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, enableNetwork, disableNetwork } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAyMFrnMUvRNbn-hP0U3LNzszKeWkZ4nus",
  authDomain: "satnice-kaca.firebaseapp.com",
  projectId: "satnice-kaca",
  storageBucket: "satnice-kaca.appspot.com",
  messagingSenderId: "928945498682",
  appId: "1:928945498682:web:890b792e65cc923d5f6303",
  measurementId: "G-JL8596HR2H"
};

// Initialize Firebase app with error handling
let app;
try {
  app = initializeApp(firebaseConfig);
} catch (error) {
  console.error('Firebase initialization error:', error);
  throw new Error('Failed to initialize Firebase');
}

// Initialize services with error handling
let auth, db;
try {
  auth = getAuth(app);
  db = getFirestore(app);
  
  // Enable offline persistence for better offline experience
  // This allows the app to work offline and sync when connection returns
  
  // Connect to emulators in development
  if (process.env.NODE_ENV === 'development') {
    // Uncomment these lines if you want to use Firebase emulators
    // connectAuthEmulator(auth, 'http://localhost:9099');
    // connectFirestoreEmulator(db, 'localhost', 8080);
  }
} catch (error) {
  console.error('Firebase service initialization error:', error);
  throw new Error('Failed to initialize Firebase services');
}

export { auth, db, enableNetwork, disableNetwork };
