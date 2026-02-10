import { useState, useEffect } from "react";
import { puzzles } from "./data";

function App() {
  // Daily puzzle selection
  const todayIndex = new Date().getDate() % puzzles.length;
  const puzzle = puzzles[todayIndex];

  // Game states
  const [result, setResult] = useState("");
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameOver, setGameOver] = useState(false);

  // Score & streak (persisted)
  const [score, setScore] = useState(
    Number(localStorage.getItem("score")) || 0
  );
  const [streak, setStreak] = useState(
    Number(localStorage.getItem("streak")) || 0
  );

  // Timer logic
  useEffect(() => {
    if (timeLeft === 0) {
      setGameOver(true);
      setResult("⏰ Time’s up!");
      setStreak(0);
      return;
    }

    if (result !== "") return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, result, streak]);

  // Save score & streak
  useEffect(() => {
    localStorage.setItem("score", score);
    localStorage.setItem("streak", streak);
  }, [score, streak]);

  // Answer check
  const checkAnswer = (option) => {
    if (gameOver || result !== "") return;

    if (option === puzzle.answer) {
      setResult("✅ Correct Answer!");
      setScore(score + 1);
      setStreak(streak + 1);
    } else {
      setResult("❌ Wrong Answer!");
      setStreak(0);
    }
  };

  // Reset game (same day puzzle)
  const resetGame = () => {
    setResult("");
    setTimeLeft(30);
    setGameOver(false);
  };

  return (
    <div className="card">
      <h1>🧩 Daily Puzzle Game</h1>

      <p style={{ marginTop: "8px", opacity: 0.8 }}>
        ⭐ Score: {score} | 🔥 Streak: {streak}
      </p>

      <h2 style={{ marginTop: "15px" }}>{puzzle.question}</h2>

      <h3 style={{ marginTop: "10px" }}>
        ⏳ Time Left: {timeLeft}s
      </h3>

      <div className="options">
        {puzzle.options.map((option, index) => (
          <button
            key={index}
            className="option-btn"
            onClick={() => checkAnswer(option)}
            disabled={gameOver || result !== ""}
          >
            {option}
          </button>
        ))}
      </div>

      <h3 style={{ marginTop: "20px" }}>{result}</h3>

      {(gameOver || result !== "") && (
        <button className="primary-btn" onClick={resetGame}>
          🔁 Try Again
        </button>
      )}

      <p style={{ opacity: 0.6, marginTop: "15px" }}>
        New puzzle every day 🔁
      </p>
    </div>
  );
}

export default App;
