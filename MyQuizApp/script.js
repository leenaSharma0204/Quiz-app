/* =========================================
   1. DATA STRUCTURES & GLOBAL STATE
   ========================================= */
const quizData = {
    webdev: [
        { question: "What does 'display: flex' do?", a: "Hides an element", b: "Makes a 3D effect", c: "Activates Flexbox layout", d: "Changes font", correct: "c" },
        { question: "Which CSS property changes text color?", a: "text-color", b: "color", c: "font-color", d: "paint", correct: "b" }
    ],
    java: [
        { question: "Which company developed Java?", a: "Sun Microsystems", b: "Microsoft", c: "Google", d: "Apple", correct: "a" },
        { question: "Which keyword is used for inheritance?", a: "extends", b: "implements", c: "inherits", d: "import", correct: "a" }
    ]
};

let currentSubjectData = [];
let currentIdx = 0;
let score = 0;
let timer;
let currentUser = null; // Stores logged-in user details

/* =========================================
   2. DOM SELECTORS
   ========================================= */
const homeScreen = document.getElementById('home-screen');
const loadingScreen = document.getElementById('loading-screen');
const loginScreen = document.getElementById('login-screen');
const quizScreen = document.getElementById('quiz-screen');
const portfolioScreen = document.getElementById('portfolio-screen');
const loginForm = document.getElementById('login-form');

const questionEl = document.getElementById('question');
const answerBtns = document.getElementById('answer-buttons');
const nextBtn = document.getElementById('next-btn');
const welcomeMsg = document.getElementById('welcome-msg');

/* =========================================
   3. NAVIGATION & LOGIN LOGIC
   ========================================= */

// Home -> Loading -> Login
document.getElementById('go-to-login-btn').addEventListener('click', () => {
    homeScreen.classList.add('hide');
    loadingScreen.classList.remove('hide');
    setTimeout(() => {
        loadingScreen.classList.add('hide');
        loginScreen.classList.remove('hide');
    }, 1500);
});

// Login Form Handling
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    currentUser = {
        name: document.getElementById('user-name').value,
        pass: document.getElementById('user-pass').value,
        nickname: document.getElementById('user-nickname').value,
        subject: document.getElementById('user-subject').value,
        level: document.getElementById('user-level').value
    };

    const saved = JSON.parse(localStorage.getItem('userData'));
    if (saved && saved.name === currentUser.name && saved.pass !== currentUser.pass) {
        alert("Wrong password for this username!");
        return;
    }
    localStorage.setItem('userData', JSON.stringify(currentUser));

    currentSubjectData = quizData[currentUser.subject];
    currentIdx = 0;
    score = 0;

    loginScreen.classList.add('hide');
    quizScreen.classList.remove('hide');
    welcomeMsg.innerText = `Good Luck, ${currentUser.nickname}! Subject: ${currentUser.subject}`;
    
    loadQuiz();
});

/* =========================================
   4. QUIZ ENGINE
   ========================================= */

function loadQuiz() {
    resetState();
    startTimer();
    
    const currentQuiz = currentSubjectData[currentIdx];
    questionEl.innerText = currentQuiz.question;

    ['a', 'b', 'c', 'd'].forEach(letter => {
        const button = document.createElement('button');
        button.innerText = currentQuiz[letter];
        button.classList.add('btn');
        button.onclick = () => selectAnswer(button, letter);
        answerBtns.appendChild(button);
    });
}

function resetState() {
    clearInterval(timer);
    nextBtn.classList.add('hide');
    while (answerBtns.firstChild) {
        answerBtns.removeChild(answerBtns.firstChild);
    }
}

function selectAnswer(button, choice) {
    clearInterval(timer);
    const correctLetter = currentSubjectData[currentIdx].correct;

    if (choice === correctLetter) {
        button.classList.add('correct');
        score++;
    } else {
        button.classList.add('wrong');
    }

    disableButtons();
    nextBtn.classList.remove('hide');
}

function disableButtons() {
    Array.from(answerBtns.children).forEach(btn => btn.disabled = true);
}

function startTimer() {
    let time = 15;
    const timerDisplay = document.getElementById('timer-display') || createTimerEl();
    timerDisplay.innerText = `Time Left: ${time}s`;
    
    timer = setInterval(() => {
        time--;
        timerDisplay.innerText = `Time Left: ${time}s`;
        if (time <= 0) {
            clearInterval(timer);
            disableButtons();
            nextBtn.classList.remove('hide');
        }
    }, 1000);
}

function createTimerEl() {
    const el = document.createElement('div');
    el.id = 'timer-display';
    quizScreen.prepend(el);
    return el;
}

nextBtn.addEventListener('click', () => {
    currentIdx++;
    if (currentIdx < currentSubjectData.length) {
        loadQuiz();
    } else {
        showFinalResults();
    }
});

/* =========================================
   5. RESULTS, LEADERBOARD & PORTFOLIO
   ========================================= */

function showFinalResults() {
    clearInterval(timer);

    // 1. Update UI first so elements exist in the DOM
    quizScreen.innerHTML = `
    <div class="full-screen-center">
        <h1>Congratulations!</h1>
        <div class="result-box">
            <h2 id="leaderboard-rank">Calculating Rank...</h2>
            <p style="font-size: 1.5rem;">Final Score: ${score}/${currentSubjectData.length}</p>
        </div>
        <div class="flex-row">
            <button id="view-portfolio-btn" class="btn">View Portfolio</button>
            <button onclick="location.reload()" class="btn">Restart</button>
        </div>
    </div>`;
    quizScreen.classList.remove('quiz-card');

    // 2. Call logic & confetti
    updateLeaderboard(currentUser.nickname, score);
    triggerConfetti();
}

function updateLeaderboard(nickname, score) {
    let allScores = JSON.parse(localStorage.getItem('quizLeaderboard')) || [];
    allScores.push({ name: nickname, score: score, date: new Date().toLocaleDateString() });
    allScores.sort((a, b) => b.score - a.score);
    localStorage.setItem('quizLeaderboard', JSON.stringify(allScores));

    let portfolio = JSON.parse(localStorage.getItem('userPortfolio')) || {};
    const subject = currentUser.subject;

    if (!portfolio[subject]) {
        portfolio[subject] = { highscore: 0, attempts: 0 };
    }
    
    portfolio[subject].attempts += 1;
    if (score > portfolio[subject].highscore) {
        portfolio[subject].highscore = score;
    }
    localStorage.setItem('userPortfolio', JSON.stringify(portfolio));

    const rank = allScores.findIndex(u => u.name === nickname && u.score === score) + 1;
    const rankEl = document.getElementById('leaderboard-rank');
    if(rankEl) rankEl.innerText = `Current Rank: #${rank} / ${allScores.length} Players`;
    
    // Save data to the currentUser object for the certificate later
    currentUser.rank = rank;
    currentUser.totalPlayers = allScores.length;
}

// --- SCREEN SWITCHING & CHART LOGIC ---

function showPortfolioScreen() {
    quizScreen.classList.add('hide');
    const portfolioScreen = document.getElementById('portfolio-screen');
    portfolioScreen.classList.remove('hide');
    renderPortfolio();
}

function renderPortfolio() {
    const portfolio = JSON.parse(localStorage.getItem('userPortfolio')) || {};
    const allAvailableSubjects = Object.keys(quizData);
    
    let attemptedCount = 0;
    let statsHTML = "<h3>Subject Analytics</h3>";

    allAvailableSubjects.forEach(sub => {
        const data = portfolio[sub];
        if (data) {
            attemptedCount++;
            statsHTML += `<p>✅ <b>${sub.toUpperCase()}</b>: Best ${data.highscore} | Attempts: ${data.attempts}</p>`;
        } else {
            statsHTML += `<p>❌ <b>${sub.toUpperCase()}</b>: Not Attempted Yet</p>`;
        }
    });

    document.getElementById('subject-stats-list').innerHTML = statsHTML;

    // PIE CHART
    const ctx = document.getElementById('completionPieChart').getContext('2d');
    if(window.myPieChart instanceof Chart) { window.myPieChart.destroy(); }
    
    window.myPieChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Attempted', 'Remaining'],
            datasets: [{
                data: [attemptedCount, allAvailableSubjects.length - attemptedCount],
                backgroundColor: ['#28a745', '#e74c3c'],
                borderColor: '#ffffff'
            }]
        },
        options: { 
            responsive: true,
            plugins: { legend: { labels: { color: 'white' } } } 
        }
    });
}

// --- EVENT DELEGATION (Fixes non-working buttons) ---

document.addEventListener('click', (e) => {
    // 1. View Portfolio Button
    if (e.target && e.target.id === 'view-portfolio-btn') {
        showPortfolioScreen();
    }

    // 2. Download Certificate Button
    if (e.target && e.target.id === 'download-cert-btn') {
        generateCertificate();
    }
});

function generateCertificate() {
    // Fill the template
    document.getElementById('cert-name').innerText = currentUser.name;
    document.getElementById('cert-rank').innerText = `Global Rank: #${currentUser.rank} / ${currentUser.totalPlayers}`;
    document.getElementById('cert-date').innerText = `Date: ${new Date().toLocaleDateString()}`;

    // Use html2canvas to save
    const certArea = document.getElementById('cert-content');
    html2canvas(certArea).then(canvas => {
        const link = document.createElement('a');
        link.download = `${currentUser.name}_Quiz_Certificate.png`;
        link.href = canvas.toDataURL();
        link.click();
    });
}

function triggerConfetti() {
    var end = Date.now() + (3 * 1000);
    (function frame() {
        confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#ffffff', '#007bff', '#28a745'] });
        confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#ffffff', '#007bff', '#28a745'] });
        if (Date.now() < end) requestAnimationFrame(frame);
    }());
}