export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((a) =>
      this.decodeHtml(a)
    );
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;
    this.keyHandler = null;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  escapeAttr(text) {
    return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
      .replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  shuffleAnswers() {
    const arr = [...this.wrongAnswers, this.correctAnswer];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  // ---------- Sound effects (Web Audio, no files needed) ----------
  playSound(type) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      Question.audioCtx = Question.audioCtx || new Ctx();
      const ctx = Question.audioCtx;
      const notes =
        type === "correct" ? [[523, 0], [784, 0.12]]
        : type === "wrong" ? [[220, 0], [160, 0.15]]
        : [[300, 0], [200, 0.15], [120, 0.3]];
      notes.forEach(([freq, delay]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === "correct" ? "sine" : "sawtooth";
        osc.frequency.value = freq;
        const t = ctx.currentTime + delay;
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch {}
  }

  displayQuestion() {
    const total = this.quiz.numberOfQuestions;
    const difficulty = this.quiz.difficulty;
    const diffIcon =
      difficulty === "easy" ? "fa-face-smile"
      : difficulty === "medium" ? "fa-face-meh" : "fa-skull";

    const answersHtml = this.allAnswers
      .map(
        (answer, i) => `
        <button class="answer-btn" data-answer="${this.escapeAttr(answer)}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${this.escapeAttr(answer)}</span>
        </button>`
      )
      .join("");

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${total}</span>
          </div>
          <div class="xp-bar"><div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div></div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i><span>${this.escapeAttr(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid ${diffIcon}"></i><span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i><span>${this.index + 1}/${total}</span>
          </div>
        </div>

        <h2 class="question-text">${this.escapeAttr(this.question)}</h2>

        <div class="answers-grid">${answersHtml}</div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.checkAnswer(btn));
    });

    this.keyHandler = (e) => {
      const keys = ["1", "2", "3", "4"];
      if (!keys.includes(e.key)) return;
      const btn = this.container.querySelectorAll(".answer-btn")[Number(e.key) - 1];
      if (btn) this.checkAnswer(btn);
    };
    document.addEventListener("keydown", this.keyHandler);
  }

  removeEventListeners() {
    if (this.keyHandler) {
      document.removeEventListener("keydown", this.keyHandler);
      this.keyHandler = null;
    }
  }

  startTimer() {
    const timerBadge = this.container.querySelector(".stat-badge.timer");
    const timerValue = this.container.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      timerValue.textContent = this.timeRemaining;
      if (this.timeRemaining <= 5) timerBadge.classList.add("warning");
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    this.playSound("timeup");

    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add("correct");
      } else {
        btn.classList.add("disabled");
      }
    });

    const msg = document.createElement("div");
    msg.className = "time-up-message";
    msg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
    this.container.querySelector(".question-card").appendChild(msg);

    this.animateQuestion(500);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selected = choiceElement.dataset.answer;
    const isCorrect = selected.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      this.container.querySelector(".score-item-value").textContent = this.quiz.score;
      this.playSound("correct");
    } else {
      choiceElement.classList.add("wrong");
      this.highlightCorrectAnswer();
      this.playSound("wrong");
    }

    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      if (
        btn !== choiceElement &&
        !btn.classList.contains("correct-reveal")
      ) {
        btn.classList.add("disabled");
      }
    });

    this.animateQuestion(500);
  }

  highlightCorrectAnswer() {
    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const next = new Question(this.quiz, this.container, this.onQuizEnd);
      next.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      const restartBtn = this.container.querySelector(".btn-restart");
      if (restartBtn) restartBtn.addEventListener("click", () => this.onQuizEnd());
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      if (card) card.classList.add("exit");
      setTimeout(() => this.getNextQuestion(), duration);
    }, 1500);
  }
}
