/* script.js
   JavaScript logic - alfabetik uchun js oxirida */
'use strict';

/* --- CONFIG: savollarni shu yerda tahrirlashingiz mumkin --- */
/* Har bir savol: {q: "savol", choices: ["A","B","C","D"], answer: 1 (index), hint: "izoh (ixtiyoriy)"} */
const QUESTIONS = [
  { q: "2 + 2 = ?", choices: ["3", "4", "5", "22"], answer: 1, hint: "Oddiy qo'shish" },
  { q: "Kvadrat ildiz(25) nechiga teng?", choices: ["4", "5", "6", "7"], answer: 1 },
  { q: "3 * 4 = ?", choices: ["7", "11", "12", "14"], answer: 2 },
  { q: "10 ning 50% i nechchi?", choices: ["2", "5", "10", "15"], answer: 1 },
  { q: "Sinx xususiyatiga kiradi? (Bu misol test maqsadida)", choices: ["Matematika", "Fizika", "Kimyo", "Tarix"], answer: 0 }
];
/* --- END CONFIG --- */

const el = selector => document.querySelector(selector);
const elAll = selector => Array.from(document.querySelectorAll(selector));

let currentIndex = 0;
let selected = Array(QUESTIONS.length).fill(null);
let startTime = null;
let timerInterval = null;

/* DOM */
const totalQ = el('#total-q');
const currentQ = el('#current-q');
const progBar = el('#prog-bar');
const bestScoreEl = el('#best-score');
const qText = el('#q-text');
const optionsWrap = el('#options');
const prevBtn = el('#prev');
const nextBtn = el('#next');
const submitBtn = el('#submit');
const resultBox = el('#result');
const scoreText = el('#score-text');
const detailed = el('#detailed');
const tryAgainBtn = el('#try-again');
const timerEl = el('#timer');
const resetBtn = el('#reset-btn');
const hintEl = el('#hint');

function init(){
  totalQ.textContent = QUESTIONS.length;
  updateBestScoreUI();
  renderQuestion(0);
  attachHandlers();
  startTimer();
}

function attachHandlers(){
  prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) renderQuestion(currentIndex - 1);
  });
  nextBtn.addEventListener('click', () => {
    if (currentIndex < QUESTIONS.length - 1) renderQuestion(currentIndex + 1);
  });
  submitBtn.addEventListener('click', showResults);
  tryAgainBtn.addEventListener('click', resetTest);
  resetBtn.addEventListener('click', clearBestScore);
  // keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') nextBtn.click();
    if (e.key === 'ArrowLeft') prevBtn.click();
    if (e.key.toLowerCase() === 's') submitBtn.click();
  });
}

function renderQuestion(index){
  currentIndex = index;
  currentQ.textContent = index + 1;
  const q = QUESTIONS[index];
  qText.textContent = `${index + 1}. ${q.q}`;
  hintEl.textContent = q.hint ? `Izoh: ${q.hint}` : '';
  optionsWrap.innerHTML = '';
  q.choices.forEach((choice, i) => {
    const div = document.createElement('div');
    div.className = 'option';
    div.setAttribute('role','listitem');
    div.tabIndex = 0;
    div.dataset.idx = i;
    div.innerHTML = `<input type="radio" name="opt" aria-label="Variant ${i+1}"> <div style="flex:1">${choice}</div>`;
    if (selected[index] === i) div.classList.add('selected');
    div.addEventListener('click', () => selectOption(index, i, div));
    div.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); div.click(); }
    });
    optionsWrap.appendChild(div);
  });
  updateProgress();
  // disable prev/next at edges
  prevBtn.disabled = index === 0;
  nextBtn.disabled = index === QUESTIONS.length - 1;
  // hide result if visible
  resultBox.hidden = true;
}

function selectOption(qIndex, choiceIndex, node){
  selected[qIndex] = choiceIndex;
  // clear selected class in siblings
  optionsWrap.querySelectorAll('.option').forEach(opt => opt.classList.remove('selected'));
  node.classList.add('selected');
  // auto move to next if not last
  if (qIndex < QUESTIONS.length -1) {
    setTimeout(() => renderQuestion(qIndex + 1), 220);
  }
}

function updateProgress(){
  const pct = Math.round(((currentIndex + 1) / QUESTIONS.length) * 100);
  progBar.style.width = pct + '%';
}

function calculateScore(){
  let correct = 0;
  QUESTIONS.forEach((q, i) => {
    if (selected[i] === q.answer) correct++;
  });
  return {correct, total: QUESTIONS.length};
}

function showResults(){
  // stop timer
  stopTimer();
  const {correct, total} = calculateScore();
  scoreText.innerHTML = `<b>Sizning natijangiz: ${correct} / ${total}</b>`;
  detailed.innerHTML = buildDetailedReport();
  resultBox.hidden = false;
  // update best score
  saveBestScore(correct, total);
  updateBestScoreUI();
  // visually mark answers in UI (for current question area show current q answers)
  markAnswers();
  // scroll to result
  resultBox.scrollIntoView({behavior:'smooth'});
}

function buildDetailedReport(){
  let html = '<ol>';
  QUESTIONS.forEach((q, i) => {
    const sel = selected[i];
    const isCorrect = sel === q.answer;
    html += `<li style="margin-bottom:8px;">
      <div><strong>${i+1}. ${q.q}</strong></div>
      <div> SIZ: ${sel === null ? '<i>Javob berilmadi</i>' : q.choices[sel]}</div>
      <div> TUG'RI: ${q.choices[q.answer]}</div>
      <div style="color:${isCorrect ? 'green' : 'red'};font-weight:600">${isCorrect ? 'To‘g‘ri' : 'Noto‘g‘ri'}</div>
    </li>`;
  });
  html += '</ol>';
  return html;
}

function markAnswers(){
  // If the user is on a question, re-render to show selection colors; also show correct/wrong for current
  const q = QUESTIONS[currentIndex];
  optionsWrap.querySelectorAll('.option').forEach(opt => {
    opt.classList.remove('correct','wrong','selected');
    const idx = Number(opt.dataset.idx);
    if (selected[currentIndex] === idx) opt.classList.add('selected');
    if (idx === q.answer) opt.classList.add('correct');
    if (selected[currentIndex] !== null && selected[currentIndex] === idx && idx !== q.answer) opt.classList.add('wrong');
  });
}

/* Timer */
function startTimer(){
  startTime = Date.now();
  timerInterval = setInterval(() => {
    const elapsed = Date.now() - startTime;
    timerEl.textContent = formatMS(elapsed);
  }, 500);
}
function stopTimer(){
  clearInterval(timerInterval);
  timerInterval = null;
}
function formatMS(ms){
  const totalSec = Math.floor(ms/1000);
  const m = Math.floor(totalSec/60).toString().padStart(2,'0');
  const s = (totalSec % 60).toString().padStart(2,'0');
  return `${m}:${s}`;
}

/* Best score persistence */
const BEST_KEY = 'wissen_best_score';
function saveBestScore(correct, total){
  const prev = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
  if (!prev || correct > prev.correct || (correct === prev.correct && (prev.total === undefined || total < prev.total))) {
    localStorage.setItem(BEST_KEY, JSON.stringify({correct, total, when: new Date().toISOString()}));
  }
}
function updateBestScoreUI(){
  const prev = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
  if (prev) bestScoreEl.textContent = `${prev.correct} / ${prev.total}`;
  else bestScoreEl.textContent = `0 / ${QUESTIONS.length}`;
}
function clearBestScore(){
  localStorage.removeItem(BEST_KEY);
  updateBestScoreUI();
  alert('Yuqori natija o‘chirildi.');
}

/* Reset */
function resetTest(){
  selected = Array(QUESTIONS.length).fill(null);
  currentIndex = 0;
  renderQuestion(0);
  startTimer();
}

/* init on load */
window.addEventListener('load', init);
