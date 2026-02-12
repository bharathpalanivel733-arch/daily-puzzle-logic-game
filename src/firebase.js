import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA4ONeobNpEkkfEQNpLCoWhaXBTXXko46w",
  authDomain: "daily-puzzle-game-12eda.firebaseapp.com",
  projectId: "daily-puzzle-game-12eda",
  storageBucket: "daily-puzzle-game-12eda.firebasestorage.app",
  messagingSenderId: "698962446113",
  appId: "1:698962446113:web:92533abfa78374f5ac2060"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);