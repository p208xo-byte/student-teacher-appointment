import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCk-UFYRqh9heM236oBGDf8Nmm_YLKz_F0",
  authDomain: "student-teacher-appointm-f1af8.firebaseapp.com",
  projectId: "student-teacher-appointm-f1af8",
  storageBucket: "student-teacher-appointm-f1af8.firebasestorage.app",
  messagingSenderId: "912198189146",
  appId: "1:912198189146:web:9ac5d41a5fd075fd2f5863"
};

// Initialize Firebase
let app;
let auth;
let db;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase initialization error:', error);
}

export { auth, db };
export default app;