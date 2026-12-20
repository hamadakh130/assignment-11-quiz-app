import Quiz from "./quiz.js";
import Question from "./question.js";

// ---------- DOM elements ----------
const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

let currentQuiz = null;

// ---------- Loading / Error ----------
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}

function hideLoading() {
  const overlay = document.querySelector(".loading-overlay");
  if (overlay) overlay.remove();
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message"></p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;
  questionsContainer.querySelector(".error-message").textContent = message;
  questionsContainer
    .querySelector(".retry-btn")
    .addEventListener("click", resetToStart);
}

// ---------- Validation ----------
function validateForm() {
  const value = questionsNumber.value.trim();
  if (value === "") {
    return { isValid: false, error: "Please enter the number of questions." };
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    return { isValid: false, error: "Minimum is 1 question." };
  }
  if (n > 50) {
    return { isValid: false, error: "Maximum is 50 questions." };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  const old = quizOptionsForm.querySelector(".form-error");
  if (old) old.remove();

  const div = document.createElement("div");
  div.className = "form-error";
  div.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> `;
  div.append(message);
  quizOptionsForm.insertBefore(div, startQuizBtn);

  setTimeout(() => {
    div.style.transition = "opacity 0.3s";
    div.style.opacity = "0";
    setTimeout(() => div.remove(), 300);
  }, 3000);
}

// ---------- Reset ----------
function resetToStart() {
  questionsContainer.innerHTML = "";
  playerNameInput.value = "";
  questionsNumber.value = 10;
  quizOptionsForm.classList.remove("hidden");
  currentQuiz = null;
}

// ---------- Start ----------
async function startQuiz() {
  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add("hidden");
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (!currentQuiz.questions.length) {
      throw new Error("No questions found. Please try different options.");
    }

    const question = new Question(currentQuiz, questionsContainer, resetToStart);
    question.displayQuestion();
  } catch (err) {
    hideLoading();
    showError(err.message || "Failed to load questions. Please try again.");
  }
}

// ---------- Events ----------
startQuizBtn.addEventListener("click", startQuiz);
questionsNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    startQuiz();
  }
});