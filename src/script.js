const levels = {
    easy: { maxErrors: 10, minLength: 4, maxLength: 6 },
    medium: { maxErrors: 7, minLength: 6, maxLength: 8 },
    hard: { maxErrors: 6, minLength: 8, maxLength: 15 }
};

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

let currentWord = "";
let guessedLetters = [];
let errors = 0;
let maxErrors = 0;
let difficulty = "easy";

const menuSection = document.getElementById("menuSection");
const gameSection = document.getElementById('gameSection');
const scoreSection = document.getElementById('scoreSection');
const wordDisplay = document.getElementById('wordDisplay');
const keyboard = document.getElementById('keyboard');
const livesCount = document.getElementById('livesCount');
const currentDifficultyBadge = document.getElementById('currentDifficulty');
const gameOver = document.getElementById('gameOver');
const scoresList = document.getElementById('scoresList');

document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    createKeyboard();
});

function initEventListeners() {
    document.getElementById('playBtn').onclick = startNewGame;
    document.getElementById('scoresBtn').onclick = showScores;
    document.getElementById('replayBtn').onclick = startNewGame;
    document.getElementById('menuBtn').onclick = showMenu;
    document.getElementById('backToMenuBtn').onclick = showMenu;
    document.getElementById('clearHistoryBtn').onclick = clearHistory;
}

function showMenu() {
    menuSection.classList.remove('hidden');
    gameSection.classList.add('hidden');
    scoreSection.classList.add('hidden');
    gameOver.classList.add('hidden');
}

function showGame() {
    menuSection.classList.add('hidden');
    gameSection.classList.remove('hidden');
    scoreSection.classList.add('hidden');
}

function showScores() {
    menuSection.classList.add('hidden');
    gameSection.classList.add('hidden');
    scoreSection.classList.remove('hidden');
    displayScores();
}

function createKeyboard() {
    keyboard.innerHTML = "";
    letters.forEach(letter => {
        const key = document.createElement('button');
        key.textContent = letter;
        key.classList.add('key');
        key.onclick = () => handleGuess(letter, key);
        keyboard.appendChild(key);
    });
}

function resetKeyboard() {
    document.querySelectorAll('.key').forEach(key => {
        key.disabled = false;
        key.classList.remove('correct', 'wrong');
    });
}

async function startNewGame() {
    difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    maxErrors = levels[difficulty].maxErrors;
    errors = 0;
    guessedLetters = [];
    document.getElementById('gameOver').classList.add('hidden');

    currentDifficultyBadge.textContent = difficulty.toUpperCase();
    
    showGame();
    resetKeyboard();
    resetHangman();
    updateLives();

    try {
        wordDisplay.textContent = "Chargement...";
        await fetchWord();
        displayWord();
    } catch (error) {
        alert("Erreur lors de la récupération du mot.");
        showMenu();
    }
}

async function fetchWord() {
    const config = levels[difficulty];
    const response = await fetch(`https://trouve-mot.fr/api/sizemax/${config.maxLength}`);
    const data = await response.json();

    console.log(data);
    
    let word = data[0].name.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    if (word.length < config.minLength || word.length > config.maxLength)
    {
        return fetchWord();
    }

    currentWord = word;
}

function displayWord() {
    wordDisplay.innerHTML = "";
    currentWord.split('').forEach(letter => {
        const letterBox = document.createElement('div');
        letterBox.className = 'letter-box';
        letterBox.textContent = guessedLetters.includes(letter) ? letter : '';
        wordDisplay.appendChild(letterBox);
    });
}

function handleGuess(letter, buttonElement) {
    if (guessedLetters.includes(letter)) return;
    
    guessedLetters.push(letter);
    buttonElement.disabled = true;

    if (currentWord.includes(letter)) {
        buttonElement.classList.add('correct');
        displayWord();
        checkWin();
    } else {
        buttonElement.classList.add('wrong');
        errors++;
        updateLives();
        updateHangman();
        checkLose();
    }
}

function updateLives() {
    livesCount.textContent = maxErrors - errors;
}

function updateHangman() {
    const parts = document.querySelectorAll('.part');
    const partsCount = parts.length;
    const indexToShow = Math.floor((errors / maxErrors) * partsCount) - 1;
    
    for (let i = 0; i <= indexToShow; i++) {
        if (parts[i]) parts[i].classList.add('visible');
    }
}

function resetHangman() {
    document.querySelectorAll('.part').forEach(part => part.classList.remove('visible'));
}

function checkWin() {
    const isWin = currentWord.split('').every(l => guessedLetters.includes(l));
    if (isWin) endGame(true);
}

function checkLose() {
    if (errors >= maxErrors) endGame(false);
}

function endGame(won) {
    gameOver.classList.remove('hidden');
    document.getElementById('gameOverTitle').textContent = won ? "Félicitations !" : "Perdu !";
    document.getElementById('gameOverText').textContent = won 
        ? `Vous avez trouvé le mot : ${currentWord}` 
        : `Le mot était : ${currentWord}`;
    saveScore(won);   
}

function saveScore(won) {
    const scores = getScores();
    const newScore = {
        word: currentWord,
        difficulty: difficulty,
        won: won,
        date: new Date().toLocaleDateString('fr-FR')
    };
    scores.unshift(newScore);
    localStorage.setItem('hangmanScores', JSON.stringify(scores)); 
}

function displayScores() {
    const scores = getScores();
    scoresList.innerHTML = scores.length 
        ? scores.map(s => `
            <div class="score-item">
                <div class="score-info">
                    <strong>${s.word}</strong>
                    <small>${s.date} - ${s.difficulty}</small>
                </div>
                <span class="score-result ${s.won ? 'win' : 'lose'}">${s.won ? 'Gagné' : 'Perdu'}</span>
            </div>
        `).join('')
        : '<p>Aucun score pour le moment.</p>';
}

function getScores() {
    try {
        const scores = localStorage.getItem('hangmanScores');
        return scores ? JSON.parse(scores) : [];
    } catch (e) {
        return [];
    }
}

function clearHistory() {
    if (confirm("Effacer tout l'historique ?")) {
        localStorage.removeItem('hangmanScores');
        displayScores();
    }
}