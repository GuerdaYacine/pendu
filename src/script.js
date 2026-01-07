// creation des niveaux de difficulté
const levels = {
    easy: { maxErrors: 10, minLength: 4, maxLength: 6 },
    medium: { maxErrors: 7, minLength: 6, maxLength: 8 },
    hard: { maxErrors: 6, minLength: 8, maxLength: 15 }
};

// creation du clavier
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// initialisation des variables
let currentWord = "";
let guessedLetters = [];
let errors = 0;
let maxErrors = 0;
let difficulty = "easy";

// recuperation du dom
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

// gestion des différents états de l'app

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


// création d'une div pour chaque élément du tableau letters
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
    // remise a zéro du clavier en cas de relance
    document.querySelectorAll('.key').forEach(key => {
        key.disabled = false;
        key.classList.remove('correct', 'wrong');
    });
}

// nouvelle partie
async function startNewGame() {
    //selection difficulté
    difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    maxErrors = levels[difficulty].maxErrors;
    errors = 0;
    guessedLetters = [];
    // retirer l'écran de fin de partie si relance
    document.getElementById('gameOver').classList.add('hidden');

    // affichage de la dificulté en maj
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

// génération du mot via api 
async function fetchWord() {
    const config = levels[difficulty];
    // call api pour recup un mot avec la longueur max adaptée à la difficulté
    const response = await fetch(`https://trouve-mot.fr/api/sizemax/${config.maxLength}`);
    const data = await response.json();
    
    // normalisation du mot pour  retirer les accents et mettre en majuscule (merci claude)
    let word = data[0].name.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    // regénération d'un mot s'il ne correspond pas aux critères de longueurs (pas optimal mais api dégueulasse donc on fait avec)
    if (word.length < config.minLength || word.length > config.maxLength)
    {
        return fetchWord();
    }

    currentWord = word;
}

// affichage du nombre de lettres à deviner
function displayWord() {
    wordDisplay.innerHTML = "";
    currentWord.split('').forEach(letter => {
        const letterBox = document.createElement('div');
        letterBox.className = 'letter-box';
        letterBox.textContent = guessedLetters.includes(letter) ? letter : '';
        wordDisplay.appendChild(letterBox);
    });
}

// gestion des lettres devinées
function handleGuess(letter, buttonElement) {
    // ignorer si lettre déjà devinée
    if (guessedLetters.includes(letter)) return;
    
    // ajouter la lettre au tableau guessedLetters
    guessedLetters.push(letter);
    // desactiver le bouton de la lettre devinée
    buttonElement.disabled = true;

    //  ajoute une class correct ou wrong si le mot contient la lettre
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

// mise a jour du nombre de vies restantes
function updateLives() {
    livesCount.textContent = maxErrors - errors;
}

// mise a jour du pendu
function updateHangman() {
    const parts = document.querySelectorAll('.part');
    const partsCount = parts.length;
    // ahiiiii merci claude
    const indexToShow = Math.floor((errors / maxErrors) * partsCount) - 1;
    
    for (let i = 0; i <= indexToShow; i++) {
        if (parts[i]) parts[i].classList.add('visible');
    }
}

// reinitialisation du pendu
function resetHangman() {
    document.querySelectorAll('.part').forEach(part => part.classList.remove('visible'));
}

function checkWin() {
    // vérifie si toutes les lettres ont été trouvées
    const isWin = currentWord.split('').every(l => guessedLetters.includes(l));
    if (isWin) endGame(true);
}

function checkLose() {
    // vérifie si on a atteint le nombre max d'erreurs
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
    // création du nouveau score
    const newScore = {
        word: currentWord,
        difficulty: difficulty,
        won: won,
        date: new Date().toLocaleDateString('fr-FR')
    };
    // ajout du score en début de tableau
    scores.unshift(newScore);
    // sauvegarde
    localStorage.setItem('hangmanScores', JSON.stringify(scores)); 
}

function displayScores() {
    const scores = getScores();
    // affichage des scores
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
        // recup des scores dans le localstorage
        const scores = localStorage.getItem('hangmanScores');
        return scores ? JSON.parse(scores) : [];
    } catch (e) {
        return [];
    }
}

function clearHistory() {
    // clean localstorage apres confirmation
    if (confirm("Effacer tout l'historique ?")) {
        localStorage.removeItem('hangmanScores');
        displayScores();
    }
}