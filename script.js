const startForm = document.getElementById('start-form');
const startScreen = document.getElementById('start-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const feedbackEl = document.getElementById('feedback');
const timerBar = document.getElementById('timer');
const scoreText = document.getElementById('score-text');
const feedbackText = document.getElementById('feedback-text');
const restartBtn = document.getElementById('restart-btn');
const quizCategory = document.getElementById('quiz-category');
const themeToggle = document.getElementById('theme-toggle');
const finishBtn = document.getElementById('finish-btn');
const reviewContainer = document.getElementById('review-container');

let questions = [];
let current = 0;
let score = 0;
let timer;
let timeLeft = 15;
let userAnswers = []; 

function applyTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  if(themeToggle) themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
}
const savedTheme = localStorage.getItem('theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(savedTheme);
if(themeToggle){
  themeToggle.addEventListener('click', ()=>{
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('theme', next);
  });
}

startForm.addEventListener('submit', async e => {
  e.preventDefault();
  const cat = document.getElementById('category').value;
  const num = document.getElementById('number').value;
  if (!cat || !num) return;
  await loadQuestions(cat, num);
  startScreen.classList.add('hidden');
  quizScreen.classList.remove('hidden');
  quizCategory.textContent = `Category: ${document.getElementById('category').selectedOptions[0].text}`;
  current = 0;
  score = 0;
  userAnswers = [];
  showQuestion();
});

finishBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to finish the quiz? Unanswered questions will be marked as not attempted.')) {
    clearInterval(timer);
    while (current < questions.length) {
      if (!userAnswers[current]) {
        userAnswers[current] = {
          question: questions[current].question,
          userAnswer: null,
          correctAnswer: questions[current].answer,
          isCorrect: false,
          attempted: false
        };
      }
      current++;
    }
    showResult();
  }
});

async function loadQuestions(category, amount){
  const url = `https://opentdb.com/api.php?amount=${amount}&category=${category}&type=multiple`;
  const res = await fetch(url);
  const data = await res.json();
  questions = data.results.map(q => ({
    question: decodeHTML(q.question),
    options: shuffle([...q.incorrect_answers.map(decodeHTML), decodeHTML(q.correct_answer)]),
    answer: decodeHTML(q.correct_answer)
  }));
}

function decodeHTML(str){const txt=document.createElement("textarea");txt.innerHTML=str;return txt.value;}
function shuffle(arr){for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}

function showQuestion(){
  clearInterval(timer);
  timeLeft=15;
  updateTimer();
  timer=setInterval(()=>{timeLeft--;updateTimer();if(timeLeft<=0){clearInterval(timer);handleTimeout();}},1000);

  const q=questions[current];
  questionText.textContent=`Question ${current+1} of ${questions.length}: ${q.question}`;
  optionsContainer.innerHTML='';
  feedbackEl.textContent='';
  feedbackEl.classList.remove('feedback--success','feedback--error','feedback--warning');
  const previousAnswer = userAnswers[current];
  
  q.options.forEach(opt=>{
    const btn=document.createElement('button');
    btn.textContent=opt;
    btn.onclick=()=>checkAnswer(opt,btn);
    

    if (previousAnswer && previousAnswer.attempted) {
      btn.disabled = true;
      if (opt === previousAnswer.correctAnswer) {
        btn.classList.add('correct');
      }
      if (opt === previousAnswer.userAnswer && !previousAnswer.isCorrect) {
        btn.classList.add('wrong');
      }
    }
    
    optionsContainer.appendChild(btn);
  });
  
  if (previousAnswer && previousAnswer.attempted) {
    if (previousAnswer.isCorrect) {
      feedbackEl.textContent = 'Correct ✅';
      feedbackEl.classList.add('feedback--success');
    } else {
      feedbackEl.textContent = `Incorrect ❌ Correct: ${previousAnswer.correctAnswer}`;
      feedbackEl.classList.add('feedback--error');
    }
  }
}

function updateTimer(){timerBar.style.width=`${(timeLeft/15)*100}%`;}

function checkAnswer(selected,btn){
  clearInterval(timer);
  const correct=questions[current].answer;
  const isCorrect = selected === correct;
  
  userAnswers[current] = {
    question: questions[current].question,
    userAnswer: selected,
    correctAnswer: correct,
    isCorrect: isCorrect,
    attempted: true
  };
  
  if(isCorrect){
    btn.classList.add('correct');
    score++;
    feedbackEl.textContent='Correct ✅';
    feedbackEl.classList.remove('feedback--error','feedback--warning');
    feedbackEl.classList.add('feedback--success');
  }else{
    btn.classList.add('wrong');
    feedbackEl.textContent=`Incorrect ❌  Correct: ${correct}`;
    feedbackEl.classList.remove('feedback--success','feedback--warning');
    feedbackEl.classList.add('feedback--error');
    Array.from(optionsContainer.children).forEach(b=>{if(b.textContent===correct)b.classList.add('correct');});
  }
  Array.from(optionsContainer.children).forEach(b=>b.disabled=true);
  setTimeout(nextQuestion,1500);
}

function handleTimeout(){
  const correct=questions[current].answer;
  
  userAnswers[current] = {
    question: questions[current].question,
    userAnswer: null,
    correctAnswer: correct,
    isCorrect: false,
    attempted: false
  };
  
  feedbackEl.textContent=`Time's up! ⏱️ Correct: ${correct}`;
  feedbackEl.classList.remove('feedback--success','feedback--error');
  feedbackEl.classList.add('feedback--warning');
  Array.from(optionsContainer.children).forEach(b=>{
    b.disabled=true;
    if(b.textContent===correct)b.classList.add('correct');
  });
  setTimeout(nextQuestion,1500);
}

function nextQuestion(){
  current++;
  if(current<questions.length)showQuestion();else showResult();
}

function showResult(){
  quizScreen.classList.add('hidden');
  resultScreen.classList.remove('hidden');
  
  const attempted = userAnswers.filter(a => a.attempted).length;
  const notAttempted = userAnswers.filter(a => !a.attempted).length;
  const correct = userAnswers.filter(a => a.isCorrect).length;
  const wrong = attempted - correct;
  
  document.getElementById('correct-count').textContent = correct;
  document.getElementById('wrong-count').textContent = wrong;
  document.getElementById('attempted-count').textContent = attempted;
  document.getElementById('not-attempted-count').textContent = notAttempted;
  
  scoreText.textContent=`${correct}/${questions.length}`;
  const percent=(correct/questions.length)*100;
  feedbackText.textContent=percent>=80?"Excellent! 💪":percent>=50?"Good work!":"Keep practicing!";
  
  reviewContainer.innerHTML = '';
  userAnswers.forEach((answer, index) => {
    const reviewItem = document.createElement('div');
    reviewItem.className = 'review-item';
    
    const statusClass = answer.isCorrect ? 'correct' : (answer.attempted ? 'wrong' : 'not-attempted');
    
    reviewItem.innerHTML = `
      <div class="review-header ${statusClass}">
        <span class="review-number">Q${index + 1}</span>
        <span class="review-status">${answer.isCorrect ? '✅ Correct' : (answer.attempted ? '❌ Wrong' : '⏭️ Not Attempted')}</span>
      </div>
      <div class="review-question">${answer.question}</div>
      ${answer.attempted ? `<div class="review-answer your-answer">Your answer: ${answer.userAnswer}</div>` : ''}
      <div class="review-answer correct-answer">Correct answer: ${answer.correctAnswer}</div>
    `;
    
    reviewContainer.appendChild(reviewItem);
  });
}

restartBtn.onclick=()=>{
  resultScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  current=0;score=0;userAnswers=[];
};
    