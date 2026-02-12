import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { auth, db } from "./firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";
import { puzzles } from "./puzzles";

function App() {

  // ================== STATE ==================
  const [user, setUser] = useState(null);
  const [currentPuzzle, setCurrentPuzzle] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [result, setResult] = useState("");
  const [timer, setTimer] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [hasPlayedToday, setHasPlayedToday] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");
  const [heatmapData, setHeatmapData] = useState({});

  const todayKey = new Date().toISOString().slice(0, 10);
  const provider = new GoogleAuthProvider();

  // ================== AUTH ==================
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        checkIfPlayed(currentUser.uid);
        loadLeaderboard();
        loadHeatmap();
        loadStreak();
      }
    });

    return () => unsubscribe();
  }, []);

  // ================== DAILY PUZZLE ==================
  useEffect(() => {
    const seed = todayKey.replace(/-/g, "");
    const index = parseInt(seed) % puzzles.length;
    setCurrentPuzzle(puzzles[index]);
  }, []);

  // ================== TIMER ==================
  useEffect(() => {
    if (!answered && !hasPlayedToday) {
      const interval = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [answered, hasPlayedToday]);

  // ================== COUNTDOWN ==================
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const tomorrow = new Date();
      tomorrow.setHours(24, 0, 0, 0);

      const diff = tomorrow - now;

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // ================== SCORE LOGIC ==================
  const calculateScore = (timeTaken) => {
    if (timeTaken <= 5) return 100;
    if (timeTaken <= 10) return 70;
    if (timeTaken <= 20) return 50;
    return 30;
  };

  // ================== CHECK PLAYED ==================
  const checkIfPlayed = async (uid) => {
    const docRef = doc(db, "leaderboard", `${uid}-${todayKey}`);
    const snapshot = await getDoc(docRef);
    if (snapshot.exists()) {
      setHasPlayedToday(true);
    }
  };

  // ================== SAVE SCORE ==================
  const saveScore = async (finalScore) => {
    if (!user) return;

    await setDoc(
      doc(db, "leaderboard", `${user.uid}-${todayKey}`),
      {
        name: user.displayName,
        score: finalScore,
        date: todayKey,
      },
      { merge: true }
    );

    setHasPlayedToday(true);
    loadLeaderboard();
  };

  // ================== LEADERBOARD ==================
  const loadLeaderboard = async () => {
    const q = query(
      collection(db, "leaderboard"),
      orderBy("score", "desc"),
      limit(5)
    );
    const snapshot = await getDocs(q);
    const data = snapshot.docs.map((doc) => doc.data());
    setLeaderboard(data);
  };

  // ================== STREAK ==================
  const loadStreak = () => {
    const saved = parseInt(localStorage.getItem("streak")) || 0;
    setStreak(saved);
  };

  const updateStreak = () => {
    const lastPlayed = localStorage.getItem("lastPlayedDate");
    let currentStreak = parseInt(localStorage.getItem("streak")) || 0;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = yesterday.toISOString().slice(0, 10);

    if (lastPlayed === yesterdayKey) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }

    localStorage.setItem("streak", currentStreak);
    localStorage.setItem("lastPlayedDate", todayKey);
    setStreak(currentStreak);
  };

  // ================== HEATMAP ==================
  const loadHeatmap = () => {
    const saved = JSON.parse(localStorage.getItem("heatmap")) || {};
    setHeatmapData(saved);
  };

  const saveHeatmap = (finalScore) => {
    const heatmap = JSON.parse(localStorage.getItem("heatmap")) || {};
    heatmap[todayKey] = finalScore;
    localStorage.setItem("heatmap", JSON.stringify(heatmap));
    setHeatmapData(heatmap);
  };

  // ================== ANSWER ==================
  const checkAnswer = async (option) => {
    if (answered || hasPlayedToday) return;

    const isCorrect = option === currentPuzzle.answer;

    if (!isCorrect) {
      setResult("❌ Wrong Answer!");
      setAnswered(true);
      return;
    }

    const finalScore = calculateScore(timer);

    setScore(finalScore);
    setResult("✅ Correct!");
    setAnswered(true);

    updateStreak();
    saveHeatmap(finalScore);
    await saveScore(finalScore);
  };

  // ================== PRACTICE MODE ==================
  const resetForPractice = () => {
    setAnswered(false);
    setResult("");
    setTimer(0);
  };

  // ================== AUTH ==================
  const handleLogin = async () => {
    await signInWithPopup(auth, provider);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setHasPlayedToday(false);
    setAnswered(false);
    setResult("");
    setTimer(0);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">

      {/* HEADER */}
      <header className="p-4 border-b border-gray-800 flex justify-between items-center">
        <h1 className="text-xl font-bold text-green-400">
          Daily Puzzle Logic Game 🧩
        </h1>

        {user ? (
          <div className="text-right">
            <p>{user.displayName}</p>
            <p className="text-yellow-400 text-xs">🔥 Streak: {streak}</p>
            <p className="text-blue-400 text-xs">⭐ Score: {score}</p>
            <button
              onClick={handleLogout}
              className="bg-red-500 px-4 py-2 rounded-lg mt-1"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogin}
            className="bg-green-500 px-4 py-2 rounded-lg"
          >
            Login
          </button>
        )}
      </header>

      {/* MAIN */}
      <main className="flex-1 flex flex-col items-center justify-center gap-8">

        {user && currentPuzzle && !hasPlayedToday && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-gray-900 p-8 rounded-xl w-[400px] text-center"
          >
            <h2 className="text-xl font-bold mb-3">
              {currentPuzzle.question}
            </h2>

            {!answered && (
              <p className="text-gray-400 mb-2">
                ⏱ Time: {timer}s
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              {currentPuzzle.options.map((option, index) => (
                <button
                  key={index}
                  disabled={answered}
                  onClick={() => checkAnswer(option)}
                  className="bg-gray-800 hover:bg-green-600 p-2 rounded-lg"
                >
                  {option}
                </button>
              ))}
            </div>

            {result && (
              <p className="mt-4 font-bold">{result}</p>
            )}
          </motion.div>
        )}

        {/* DAILY COMPLETED */}
        {hasPlayedToday && (
          <div className="bg-gray-900 p-8 rounded-xl w-[400px] text-center">
            <p className="text-green-400 font-bold">
              ✅ You completed today's puzzle!
            </p>
            <p className="text-yellow-400 mt-2">
              ⏳ Next puzzle in: {timeLeft}
            </p>

            <button
              onClick={resetForPractice}
              className="mt-4 bg-blue-500 px-4 py-2 rounded-lg"
            >
              Practice Mode
            </button>
          </div>
        )}

        {/* LEADERBOARD */}
        <div className="bg-gray-900 p-6 rounded-xl w-[400px]">
          <h3 className="text-yellow-400 font-bold mb-3">
            🏆 Top 5 Leaderboard
          </h3>
          {leaderboard.map((entry, index) => (
            <div
              key={index}
              className="flex justify-between border-b border-gray-700 py-2"
            >
              <span>{entry.name}</span>
              <span>{entry.score}</span>
            </div>
          ))}
        </div>

        {/* HEATMAP */}
        <div className="bg-gray-900 p-6 rounded-xl w-[400px]">
          <h3 className="text-green-400 font-bold mb-4">
            📅 Last 30 Days Activity
          </h3>

          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 30 }).map((_, index) => {
              const date = new Date();
              date.setDate(date.getDate() - (29 - index));
              const key = date.toISOString().slice(0, 10);
              const dayScore = heatmapData[key] || 0;

              let color = "bg-gray-700";
              if (dayScore >= 100) color = "bg-green-500";
              else if (dayScore >= 50) color = "bg-green-400";
              else if (dayScore > 0) color = "bg-green-300";

              return (
                <div
                  key={index}
                  className={`w-6 h-6 rounded ${color}`}
                  title={`${key} - Score: ${dayScore}`}
                />
              );
            })}
          </div>
        </div>

      </main>

      <footer className="p-4 text-center text-gray-500">
        New puzzle every day 🚀
      </footer>

    </div>
  );
}

export default App;
