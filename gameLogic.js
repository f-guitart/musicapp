// Game logic, levels, and adaptive difficulty

import NoteRenderer from './noteRenderer.js';

const GameLogic = {
    // Level configuration
    levels: [
        { level: 1, timeLimitSeconds: 10, questionsPerLevel: 10 },
        { level: 2, timeLimitSeconds: 9, questionsPerLevel: 12 },
        { level: 3, timeLimitSeconds: 8, questionsPerLevel: 14 },
        { level: 4, timeLimitSeconds: 7, questionsPerLevel: 16 },
        { level: 5, timeLimitSeconds: 6, questionsPerLevel: 18 },
        { level: 6, timeLimitSeconds: 5, questionsPerLevel: 20 },
        { level: 7, timeLimitSeconds: 4, questionsPerLevel: 22 },
        { level: 8, timeLimitSeconds: 3.5, questionsPerLevel: 24 },
        { level: 9, timeLimitSeconds: 3, questionsPerLevel: 26 },
        { level: 10, timeLimitSeconds: 3, questionsPerLevel: 28 }
    ],

    // Success threshold (percentage of correct answers needed to pass)
    successThreshold: 0.8, // 80%

    // Difficulty factor for adaptive weighting (increases with level)
    baseDifficultyFactor: 1.0, // Increased from 0.5 to prioritize failed notes more

    // Current game state
    currentLevel: 1,
    currentQuestion: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    currentNoteId: null,
    lastNoteId: null, // Track last question to avoid repetition
    noteStats: {}, // Tracks { correct: number, wrong: number } for each noteId
    questionQueue: [],

    // Initialize game with profile data
    init(level, noteStats) {
        this.currentLevel = level || 1;
        this.currentQuestion = 0;
        this.correctAnswers = 0;
        this.wrongAnswers = 0;
        this.noteStats = noteStats || {};
        this.questionQueue = [];
        this.lastNoteId = null; // Reset last note when starting new game
        
        // Ensure level is within bounds
        if (this.currentLevel < 1) this.currentLevel = 1;
        if (this.currentLevel > this.levels.length) this.currentLevel = this.levels.length;
    },

    // Get current level configuration
    getCurrentLevelConfig() {
        return this.levels[this.currentLevel - 1];
    },

    // Generate next question with adaptive difficulty
    // As levels increase, notes with more errors appear more frequently
    // Prevents the same question from appearing twice in a row
    generateNextQuestion() {
        const allNoteIds = NoteRenderer.getAllNoteIds();
        const levelConfig = this.getCurrentLevelConfig();
        
        // Filter out the last note to avoid repetition
        const availableNoteIds = this.lastNoteId 
            ? allNoteIds.filter(noteId => noteId !== this.lastNoteId)
            : allNoteIds;
        
        // If we filtered out the last note and have no other options, use all notes
        // (shouldn't happen unless there's only one note, but safety check)
        const noteIdsToUse = availableNoteIds.length > 0 ? availableNoteIds : allNoteIds;
        
        // Difficulty factor increases more aggressively with level
        // Level 1: 1.0, Level 5: 2.0, Level 10: 3.0
        const levelMultiplier = 1 + (this.currentLevel - 1) * 0.25;
        const difficultyFactor = this.baseDifficultyFactor * levelMultiplier;
        
        // Calculate weights for each note
        // Notes with errors get exponentially higher weights as level increases
        const weights = noteIdsToUse.map(noteId => {
            const stats = this.noteStats[noteId] || { correct: 0, wrong: 0 };
            const wrongCount = stats.wrong || 0;
            
            // Base weight for all notes
            let weight = 1;
            
            // If note has errors, significantly increase weight
            // The higher the level and more errors, the higher the weight
            if (wrongCount > 0) {
                // Exponential scaling: each error multiplies the weight more at higher levels
                // Formula: baseWeight + (wrongCount^1.5) * difficultyFactor
                // This ensures failed notes appear much more frequently at higher levels
                const errorWeight = Math.pow(wrongCount, 1.5) * difficultyFactor;
                weight = 1 + errorWeight;
                
                // Additional boost: if this note has more errors than correct answers, boost it even more
                const correctCount = stats.correct || 0;
                if (wrongCount > correctCount) {
                    weight *= 1.5; // 50% additional boost for notes with more errors than successes
                }
            }
            
            return { noteId, weight };
        });
        
        // Select note based on weights
        const totalWeight = weights.reduce((sum, w) => sum + w.weight, 0);
        let random = Math.random() * totalWeight;
        
        let selectedNoteId = noteIdsToUse[0]; // fallback
        for (const { noteId, weight } of weights) {
            random -= weight;
            if (random <= 0) {
                selectedNoteId = noteId;
                break;
            }
        }
        
        // Update last note before setting current
        this.lastNoteId = this.currentNoteId;
        this.currentNoteId = selectedNoteId;
        return selectedNoteId;
    },

    // Check if answer is correct
    checkAnswer(selectedNoteName) {
        const correctNoteName = NoteRenderer.getNoteName(this.currentNoteId);
        const isCorrect = selectedNoteName === correctNoteName;
        
        // Update statistics
        if (!this.noteStats[this.currentNoteId]) {
            this.noteStats[this.currentNoteId] = { correct: 0, wrong: 0 };
        }
        
        if (isCorrect) {
            this.correctAnswers++;
            this.noteStats[this.currentNoteId].correct++;
        } else {
            this.wrongAnswers++;
            this.noteStats[this.currentNoteId].wrong++;
        }
        
        return {
            isCorrect,
            correctNoteName,
            selectedNoteName
        };
    },

    // Move to next question
    nextQuestion() {
        this.currentQuestion++;
        const levelConfig = this.getCurrentLevelConfig();
        return this.currentQuestion <= levelConfig.questionsPerLevel;
    },

    // Check if level is complete
    isLevelComplete() {
        const levelConfig = this.getCurrentLevelConfig();
        return this.currentQuestion >= levelConfig.questionsPerLevel;
    },

    // Check if level was passed
    isLevelPassed() {
        const levelConfig = this.getCurrentLevelConfig();
        const totalQuestions = levelConfig.questionsPerLevel;
        const correctPercentage = this.correctAnswers / totalQuestions;
        return correctPercentage >= this.successThreshold;
    },

    // Get level results
    getLevelResults() {
        const levelConfig = this.getCurrentLevelConfig();
        const totalQuestions = levelConfig.questionsPerLevel;
        const correctPercentage = this.correctAnswers / totalQuestions;
        const passed = this.isLevelPassed();
        
        return {
            level: this.currentLevel,
            correct: this.correctAnswers,
            wrong: this.wrongAnswers,
            total: totalQuestions,
            percentage: Math.round(correctPercentage * 100),
            passed: passed
        };
    },

    // Advance to next level
    advanceLevel() {
        if (this.currentLevel < this.levels.length) {
            this.currentLevel++;
            this.currentQuestion = 0;
            this.correctAnswers = 0;
            this.wrongAnswers = 0;
            return true;
        }
        return false; // Already at max level
    },

    // Get available answer options (all note names)
    getAnswerOptions() {
        const allNoteIds = NoteRenderer.getAllNoteIds();
        const uniqueNames = [...new Set(allNoteIds.map(id => NoteRenderer.getNoteName(id)))];
        return uniqueNames.sort(); // Sort alphabetically: A, B, C, D, E, F, G
    },

    // Get current note ID
    getCurrentNoteId() {
        return this.currentNoteId;
    },

    // Get current note name
    getCurrentNoteName() {
        return NoteRenderer.getNoteName(this.currentNoteId);
    }
};

export default GameLogic;

