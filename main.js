// Main game controller and UI coordination

import Storage from './storage.js';
import Profiles from './profiles.js';
import GameLogic from './gameLogic.js';
import NoteRenderer from './noteRenderer.js';

const App = {
    // Screen elements
    screens: {},
    currentScreen: 'menu',
    
    // Game state
    timerInterval: null,
    timeRemaining: 0,
    isAnswering: false,

    // Initialize the app
    init() {
        try {
            console.log('Initializing app...');
            this.setupElements();
            console.log('Elements setup complete');
            this.setupEventListeners();
            console.log('Event listeners setup complete');
            
            // Initialize note renderer
            const staffSvg = document.getElementById('staff-svg');
            if (staffSvg) {
                NoteRenderer.init(staffSvg);
            }
            
            // Show profile screen after a small delay to ensure everything is ready
            setTimeout(() => {
                this.showProfileScreen(); // Go directly to profile selection
            }, 100);
        } catch (error) {
            console.error('Error initializing app:', error);
            alert('Error loading game. Please check the browser console for details. Error: ' + error.message);
        }
    },

    // Setup DOM element references
    setupElements() {
        this.screens = {
            profile: document.getElementById('profile-screen'),
            game: document.getElementById('game-screen'),
            levelComplete: document.getElementById('level-complete-screen')
        };
    },

    // Setup event listeners
    setupEventListeners() {
        // Profile screen
        const createBtn = document.getElementById('create-profile-btn');
        if (!createBtn) {
            console.error('Create profile button not found!');
            return;
        }
        
        console.log('Attaching create profile button listener');
        createBtn.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('Create profile button clicked');
            
            const input = document.getElementById('new-profile-name');
            if (!input) {
                console.error('Profile name input not found');
                alert('Error: Input field not found');
                return;
            }
            
            const profileName = input.value;
            console.log('Creating profile:', profileName);
            
            try {
                const result = Profiles.createProfile(profileName);
                console.log('Profile creation result:', result);
                
                if (result.success) {
                    input.value = '';
                    this.startGame();
                } else {
                    alert(result.message);
                }
            } catch (error) {
                console.error('Error creating profile:', error);
                alert('Error creating profile: ' + error.message);
            }
        });

        const nameInput = document.getElementById('new-profile-name');
        if (nameInput) {
            nameInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    createBtn.click();
                }
            });
        }

        // Game screen - answer buttons are created dynamically
        // Level complete screen
        document.getElementById('next-level-btn').addEventListener('click', () => {
            this.startNextLevel();
        });

        document.getElementById('retry-level-btn').addEventListener('click', () => {
            this.startGame();
        });

        document.getElementById('back-to-menu-from-game-btn').addEventListener('click', () => {
            // Go back to profile selection
            this.showProfileScreen();
        });
    },

    // Show a specific screen
    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
            this.currentScreen = screenName;
        }
    },

    // Show profile selection screen
    showProfileScreen() {
        const profileList = document.getElementById('profile-list');
        if (!profileList) {
            console.error('Profile list container not found');
            return;
        }
        Profiles.init(profileList, (profileName) => {
            this.startGame();
        });
        this.showScreen('profile');
    },

    // Start the game
    startGame() {
        const profileData = Profiles.getCurrentProfileData();
        if (!profileData) {
            alert('Please select or create a profile first');
            this.showProfileScreen();
            return;
        }

        // Initialize game logic
        GameLogic.init(profileData.level, profileData.noteStats || {});
        
        // Reset game state
        this.isAnswering = false;
        this.clearTimer();
        
        // Start the level
        this.startLevel();
    },

    // Start a level
    startLevel() {
        const levelConfig = GameLogic.getCurrentLevelConfig();
        
        // Update UI
        document.getElementById('current-level').textContent = GameLogic.currentLevel;
        document.getElementById('total-questions').textContent = levelConfig.questionsPerLevel;
        
        // Reset question counter
        GameLogic.currentQuestion = 0;
        GameLogic.correctAnswers = 0;
        GameLogic.wrongAnswers = 0;
        
        // Show game screen
        this.showScreen('game');
        
        // Start first question
        this.nextQuestion();
    },

    // Start next question
    nextQuestion() {
        if (!GameLogic.nextQuestion()) {
            this.completeLevel();
            return;
        }

        const levelConfig = GameLogic.getCurrentLevelConfig();
        
        // Update question number
        document.getElementById('question-number').textContent = GameLogic.currentQuestion;
        
        // Generate and render note
        const noteId = GameLogic.generateNextQuestion();
        NoteRenderer.renderNote(noteId);
        
        // Setup answer buttons
        this.setupAnswerButtons();
        
        // Clear feedback
        const feedbackEl = document.getElementById('feedback');
        feedbackEl.textContent = '';
        feedbackEl.className = 'feedback';
        
        // Start timer
        this.startTimer(levelConfig.timeLimitSeconds);
        
        this.isAnswering = true;
    },

    // Setup answer option buttons
    setupAnswerButtons() {
        const container = document.getElementById('answer-options');
        const options = GameLogic.getAnswerOptions();
        
        container.innerHTML = '';
        
        options.forEach(noteName => {
            const btn = document.createElement('button');
            btn.className = 'answer-btn';
            btn.textContent = noteName;
            btn.addEventListener('click', () => {
                if (this.isAnswering) {
                    this.handleAnswer(noteName);
                }
            });
            container.appendChild(btn);
        });
    },

    // Handle answer selection
    handleAnswer(selectedNoteName) {
        if (!this.isAnswering) return;
        
        this.isAnswering = false;
        this.clearTimer();
        
        const result = GameLogic.checkAnswer(selectedNoteName);
        const feedbackEl = document.getElementById('feedback');
        const answerButtons = document.querySelectorAll('.answer-btn');
        
        // Highlight buttons
        answerButtons.forEach(btn => {
            btn.classList.remove('correct', 'wrong');
            if (btn.textContent === result.correctNoteName) {
                btn.classList.add('correct');
            }
            if (btn.textContent === selectedNoteName && !result.isCorrect) {
                btn.classList.add('wrong');
            }
        });
        
        // Show feedback
        if (result.isCorrect) {
            feedbackEl.textContent = '✓ Correct!';
            feedbackEl.className = 'feedback correct';
        } else {
            feedbackEl.textContent = `✗ Wrong! The correct answer is ${result.correctNoteName}`;
            feedbackEl.className = 'feedback wrong';
        }
        
        // Move to next question after a delay
        setTimeout(() => {
            this.nextQuestion();
        }, 1500);
    },

    // Start timer
    startTimer(seconds) {
        this.timeRemaining = seconds;
        this.updateTimerDisplay();
        
        const timerEl = document.getElementById('timer');
        timerEl.classList.remove('warning');
        
        this.timerInterval = setInterval(() => {
            this.timeRemaining -= 0.1;
            this.updateTimerDisplay();
            
            if (this.timeRemaining <= 0) {
                this.handleTimeout();
            } else if (this.timeRemaining <= 3) {
                timerEl.classList.add('warning');
            }
        }, 100);
    },

    // Update timer display
    updateTimerDisplay() {
        const timerEl = document.getElementById('timer');
        timerEl.textContent = Math.max(0, Math.ceil(this.timeRemaining));
    },

    // Clear timer
    clearTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },

    // Handle timeout
    handleTimeout() {
        this.clearTimer();
        if (this.isAnswering) {
            // Timeout counts as wrong answer
            const correctNoteName = GameLogic.getCurrentNoteName();
            const result = GameLogic.checkAnswer(''); // Empty answer is wrong
            this.isAnswering = false;
            
            const feedbackEl = document.getElementById('feedback');
            feedbackEl.textContent = `⏱ Time's up! The correct answer is ${correctNoteName}`;
            feedbackEl.className = 'feedback wrong';
            
            const answerButtons = document.querySelectorAll('.answer-btn');
            answerButtons.forEach(btn => {
                if (btn.textContent === correctNoteName) {
                    btn.classList.add('correct');
                }
            });
            
            // Move to next question after a delay
            setTimeout(() => {
                this.nextQuestion();
            }, 2000);
        }
    },

    // Complete level
    completeLevel() {
        this.clearTimer();
        this.isAnswering = false;
        
        const results = GameLogic.getLevelResults();
        
        // Update UI
        document.getElementById('correct-count').textContent = results.correct;
        document.getElementById('wrong-count').textContent = results.wrong;
        document.getElementById('score-percent').textContent = `${results.percentage}%`;
        
        const messageEl = document.getElementById('level-complete-message');
        const titleEl = document.getElementById('level-complete-title');
        const nextBtn = document.getElementById('next-level-btn');
        const retryBtn = document.getElementById('retry-level-btn');
        
        if (results.passed) {
            titleEl.textContent = '🎉 Level Complete!';
            messageEl.textContent = `Great job! You passed with ${results.percentage}% correct!`;
            messageEl.className = 'message success';
            nextBtn.style.display = 'inline-block';
            retryBtn.style.display = 'none';
            
            // Advance level and save progress
            if (GameLogic.advanceLevel()) {
                // Save progress
                Profiles.updateProfileProgress(
                    GameLogic.currentLevel,
                    GameLogic.noteStats
                );
            } else {
                // Max level reached
                messageEl.textContent = `Congratulations! You've completed all levels! 🎊`;
                nextBtn.style.display = 'none';
            }
        } else {
            titleEl.textContent = 'Level Not Passed';
            messageEl.textContent = `You got ${results.percentage}% correct. You need ${Math.round(GameLogic.successThreshold * 100)}% to pass. Keep practicing!`;
            messageEl.className = 'message failure';
            nextBtn.style.display = 'none';
            retryBtn.style.display = 'inline-block';
            
            // Save progress (even if not passed, save stats)
            Profiles.updateProfileProgress(
                GameLogic.currentLevel,
                GameLogic.noteStats
            );
        }
        
        this.showScreen('levelComplete');
    },

    // Start next level
    startNextLevel() {
        this.startLevel();
    }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}

