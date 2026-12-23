let currentIdx = 0;
let userAnswers = new Array(QUESTIONS.length).fill(null);
let markedReview = new Array(QUESTIONS.length).fill(false);
let timerInterval = null;
let secondsLeft = EXAM_CONFIG.durationMinutes * 60;

// Переключение между 3 экранами
function switchScreen(screenName) {
  ['dashboard', 'exam', 'results'].forEach((name) => {
    document.getElementById(`screen-${name}`).classList.add('hidden');
  });
  document.getElementById(`screen-${screenName}`).classList.remove('hidden');

  if (screenName === 'results') {
    calculateResults();
  }
}

// Запуск экзамена
function startExam() {
  currentIdx = 0;
  userAnswers = new Array(QUESTIONS.length).fill(null);
  markedReview = new Array(QUESTIONS.length).fill(false);
  secondsLeft = EXAM_CONFIG.durationMinutes * 60;

  switchScreen('exam');
  renderQuestion();
  startTimer();
}

// Таймер обратного отсчета
function startTimer() {
  clearInterval(timerInterval);
  updateTimerDisplay();

  timerInterval = setInterval(() => {
    secondsLeft--;
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      submitExam();
      return;
    }
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay() {
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const s = String(secondsLeft % 60).padStart(2, '0');
  document.getElementById('exam-timer').textContent = `${m}:${s}`;
}

// Отрисовка текущего вопроса
function renderQuestion() {
  const q = QUESTIONS[currentIdx];
  document.getElementById('q-badge').textContent = `Вопрос ${currentIdx + 1}`;
  document.getElementById('q-text').textContent = q.text;

  // Прогресс-бар
  const pct = Math.round(((currentIdx + 1) / QUESTIONS.length) * 100);
  document.getElementById('exam-progress-text').textContent = `Вопрос ${currentIdx + 1} из ${QUESTIONS.length}`;
  document.getElementById('exam-progress-pct').textContent = `${pct}%`;
  document.getElementById('exam-progress-bar').style.width = `${pct}%`;

  // Варианты ответа
  const optionsContainer = document.getElementById('q-options');
  optionsContainer.innerHTML = '';

  q.options.forEach((opt, idx) => {
    const isSelected = userAnswers[currentIdx] === idx;
    const btn = document.createElement('button');
    btn.className = `option-btn ${isSelected ? 'selected' : ''}`;
    btn.onclick = () => selectOption(idx);
    btn.innerHTML = `
      <span class="option-radio">${isSelected ? '✓' : ''}</span>
      <span>${opt}</span>
    `;
    optionsContainer.appendChild(btn);
  });

  // Кнопка "На проверку"
  const reviewBtn = document.getElementById('btn-review');
  if (markedReview[currentIdx]) {
    reviewBtn.classList.add('btn-review-active');
  } else {
    reviewBtn.classList.remove('btn-review-active');
  }

  // Состояние кнопок Назад / Далее
  const prevBtn = document.getElementById('btn-prev');
  prevBtn.disabled = currentIdx === 0;
  prevBtn.style.opacity = currentIdx === 0 ? '0.45' : '1';

  const nextBtn = document.getElementById('btn-next');
  nextBtn.textContent = currentIdx === QUESTIONS.length - 1
    ? 'Завершить тест ✓'
    : 'Сохранить и далее →';

  renderPalette();
}

// Палитра номеров вопросов справа
function renderPalette() {
  const palette = document.getElementById('question-palette');
  palette.innerHTML = '';

  QUESTIONS.forEach((_, idx) => {
    const btn = document.createElement('button');
    btn.textContent = idx + 1;
    btn.onclick = () => {
      currentIdx = idx;
      renderQuestion();
    };

    let stateClass = '';
    if (idx === currentIdx) {
      stateClass = 'current';
    } else if (markedReview[idx]) {
      stateClass = 'review';
    } else if (userAnswers[idx] !== null) {
      stateClass = 'answered';
    }

    btn.className = `palette-btn ${stateClass}`;
    palette.appendChild(btn);
  });
}

function selectOption(idx) {
  userAnswers[currentIdx] = idx;
  renderQuestion();
}

function clearAnswer() {
  userAnswers[currentIdx] = null;
  renderQuestion();
}

function toggleMarkReview() {
  markedReview[currentIdx] = !markedReview[currentIdx];
  renderQuestion();
}

function prevQuestion() {
  if (currentIdx > 0) {
    currentIdx--;
    renderQuestion();
  }
}

function nextQuestion() {
  if (currentIdx < QUESTIONS.length - 1) {
    currentIdx++;
    renderQuestion();
  } else {
    submitExam();
  }
}

function submitExam() {
  clearInterval(timerInterval);
  switchScreen('results');
}

// Подсчет результатов
function calculateResults() {
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  QUESTIONS.forEach((q, idx) => {
    if (userAnswers[idx] === null) skipped++;
    else if (userAnswers[idx] === q.correct) correct++;
    else wrong++;
  });

  const maxScore = QUESTIONS.length * EXAM_CONFIG.pointsCorrect;
  const rawScore = (correct * EXAM_CONFIG.pointsCorrect) - (wrong * EXAM_CONFIG.penaltyWrong);
  const finalScore = Math.max(0, rawScore);
  const accuracy = Math.round((correct / QUESTIONS.length) * 100);

  document.getElementById('res-score').textContent = `${finalScore} / ${maxScore}`;
  document.getElementById('res-accuracy').textContent = `${accuracy}% точности`;
  document.getElementById('res-correct').textContent = `${correct} / ${QUESTIONS.length}`;
  document.getElementById('res-wrong').textContent = `${wrong} / ${QUESTIONS.length}`;
  document.getElementById('res-skipped').textContent = `${skipped} / ${QUESTIONS.length}`;

  const statusBadge = document.getElementById('res-status-badge');
  if (accuracy >= EXAM_CONFIG.passThresholdPct) {
    statusBadge.textContent = 'СДАНО';
    statusBadge.className = 'status-badge';
  } else {
    statusBadge.textContent = 'НЕ СДАНО';
    statusBadge.className = 'status-badge failed';
  }

  renderResultsList('all');
}

// Отрисовка списка разбора ответов с фильтрацией
function renderResultsList(filter) {
  const list = document.getElementById('res-list');
  list.innerHTML = '';

  // Подсветка активной кнопки фильтра
  const filterBtns = document.querySelectorAll('.filter-tabs .btn');
  const map = { all: 0, correct: 1, wrong: 2 };
  filterBtns.forEach((b, i) => {
    b.className = i === map[filter] ? 'btn btn-dark btn-sm' : 'btn btn-outline btn-sm';
  });

  QUESTIONS.forEach((q, idx) => {
    const uAns = userAnswers[idx];
    const isCorrect = uAns === q.correct;
    const isSkipped = uAns === null;

    if (filter === 'correct' && !isCorrect) return;
    if (filter === 'wrong' && (isCorrect || isSkipped)) return;

    let badgeHtml = `<span class="tag">Без ответа (0.0)</span>`;
    if (!isSkipped) {
      badgeHtml = isCorrect
        ? `<span class="status-badge">Верно (+${EXAM_CONFIG.pointsCorrect})</span>`
        : `<span class="status-badge failed">Ошибка (-${EXAM_CONFIG.penaltyWrong})</span>`;
    }

    const userWrongBlock = (!isSkipped && !isCorrect)
      ? `<div class="ans-box wrong">Ваш ответ: <strong>${q.options[uAns]}</strong></div>`
      : '';

    const item = document.createElement('div');
    item.className = 'result-item';
    item.innerHTML = `
      <div class="result-item-top">
        <strong>Вопрос ${idx + 1}</strong>
        ${badgeHtml}
      </div>
      <div>${q.text}</div>
      ${userWrongBlock}
      <div class="ans-box correct">Правильный ответ: <strong>${q.options[q.correct]}</strong></div>
      <div class="explanation-box"><strong>Пояснение:</strong> ${q.explanation}</div>
    `;
    list.appendChild(item);
  });
}
// ==================== МОДАЛЬНЫЕ ОКНА И LOCALSTORAGE ====================
function openModal({ icon, title, desc, statsHtml, confirmText, confirmClass, onConfirm }) {
  document.getElementById('modal-icon').textContent = icon;
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-desc').textContent = desc;

  const statsBox = document.getElementById('modal-stats');
  if (statsHtml) {
    statsBox.innerHTML = statsHtml;
    statsBox.classList.remove('hidden');
  } else {
    statsBox.classList.add('hidden');
  }

  const confirmBtn = document.getElementById('modal-confirm-btn');
  confirmBtn.textContent = confirmText;
  confirmBtn.className = `btn ${confirmClass}`;
  confirmBtn.onclick = () => {
    closeModal();
    onConfirm();
  };

  document.getElementById('confirm-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('confirm-modal').classList.add('hidden');
}

// Подтверждение выхода во время теста
function confirmExitExam() {
  openModal({
    icon: '🚪',
    title: 'Выйти из экзамена?',
    desc: 'Текущий прогресс и выбранные ответы не будут сохранены.',
    confirmText: 'Да, выйти',
    confirmClass: 'btn-dark',
    onConfirm: () => {
      clearInterval(timerInterval);
      switchScreen('dashboard');
    }
  });
}

// Подтверждение сдачи теста со сводкой ответов
function confirmSubmitExam() {
  const answered = userAnswers.filter(a => a !== null).length;
  const skipped = QUESTIONS.length - answered;
  const reviewCount = markedReview.filter(Boolean).length;

  openModal({
    icon: skipped > 0 ? '⚠️' : '✓',
    title: 'Завершить и сдать тест?',
    desc: skipped > 0
      ? 'У вас остались вопросы без ответа. После сдачи изменить их будет нельзя.'
      : 'Все вопросы отвечены. Готовы получить результат?',
    statsHtml: `
      <div>Отвечено: <strong>${answered}</strong></div>
      <div>Без ответа: <strong>${skipped}</strong></div>
      <div>На проверке: <strong>${reviewCount}</strong></div>
    `,
    confirmText: 'Сдать тест',
    confirmClass: 'btn-gold',
    onConfirm: submitExam
  });
}

// Сохранение и загрузка статистики дашборда
function saveAttemptToHistory(accuracy, passed) {
  const history = JSON.parse(localStorage.getItem('aurelia_history') || '[]');
  history.push({ accuracy, passed, date: Date.now() });
  localStorage.setItem('aurelia_history', JSON.stringify(history));
  updateDashboardStats();
}

function updateDashboardStats() {
  const history = JSON.parse(localStorage.getItem('aurelia_history') || '[]');
  if (history.length === 0) return;

  const total = 12 + history.length;
  const passedCount = 8 + history.filter(h => h.passed).length;
  const sumAcc = (85 * 12) + history.reduce((acc, h) => acc + h.accuracy, 0);
  const avg = Math.round(sumAcc / total);

  document.getElementById('dash-total-tests').textContent = total;
  document.getElementById('dash-avg-score').textContent = `${avg}%`;
  document.getElementById('dash-passed-tests').textContent = `${passedCount} / ${total}`;
}

// Перехватываем calculateResults, чтобы писать результат в историю
const _origCalculateResults = calculateResults;
calculateResults = function () {
  _origCalculateResults();
  const correct = QUESTIONS.filter((q, i) => userAnswers[i] === q.correct).length;
  const accuracy = Math.round((correct / QUESTIONS.length) * 100);
  saveAttemptToHistory(accuracy, accuracy >= EXAM_CONFIG.passThresholdPct);
};

// Инициализация статистики при открытии страницы
updateDashboardStats();
