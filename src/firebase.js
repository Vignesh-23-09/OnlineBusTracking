// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDo1I7DXiq89vVi_Qv1ocfPz6H8yU4QxMg",
  authDomain: "bus-tracking-65234.firebaseapp.com",
  projectId: "bus-tracking-65234",
  storageBucket: "bus-tracking-65234.firebasestorage.app",
  messagingSenderId: "41793920426",
  appId: "1:41793920426:web:0163835c677ca3a899dfd3",
  measurementId: "G-EVQJTFT9RW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);