// Analytics tracking for the musical notes game
// Tracks session data, performance metrics, and user behavior per profile

const Analytics = {
    // Current session data
    currentSession: null,
    currentProfileName: null,
    
    // Initialize analytics
    init() {
        // Analytics are now loaded per-profile, no global init needed
    },
    
    // Get analytics data for a specific profile
    getProfileAnalytics(profileName) {
        if (!profileName) return null;
        
        const data = localStorage.getItem(`notesGameAnalytics_${profileName}`);
        if (!data) {
            // Return default structure for new profile
            return {
                sessions: [],
                totalPlayTime: 0,
                totalQuestions: 0,
                totalCorrect: 0,
                totalWrong: 0,
                levelsCompleted: {},
                notesPerformance: {},
                lastSessionDate: null
            };
        }
        return JSON.parse(data);
    },
    
    // Save analytics data for a specific profile
    saveProfileAnalytics(profileName, analytics) {
        if (!profileName) return;
        localStorage.setItem(`notesGameAnalytics_${profileName}`, JSON.stringify(analytics));
    },
    
    // Get current profile analytics (uses Storage to get current profile)
    getCurrentAnalytics() {
        // Try to get current profile from Storage if available
        let profileName = this.currentProfileName;
        if (!profileName && typeof Storage !== 'undefined') {
            profileName = Storage.getCurrentProfile();
        }
        if (!profileName) {
            console.warn('No profile name available for analytics');
            return null;
        }
        return this.getProfileAnalytics(profileName);
    },
    
    // Save current profile analytics
    saveCurrentAnalytics(analytics) {
        let profileName = this.currentProfileName;
        if (!profileName && typeof Storage !== 'undefined') {
            profileName = Storage.getCurrentProfile();
        }
        if (!profileName) {
            console.warn('No profile name available to save analytics');
            return;
        }
        this.saveProfileAnalytics(profileName, analytics);
    },
    
    // Start a new session
    startSession(profileName) {
        this.currentProfileName = profileName;
        this.currentSession = {
            profileName: profileName,
            startTime: new Date().toISOString(),
            endTime: null,
            duration: 0,
            level: null,
            questionsAnswered: 0,
            correctAnswers: 0,
            wrongAnswers: 0,
            notesAttempted: {},
            averageTimePerQuestion: 0,
            questionTimes: []
        };
    },
    
    // End current session
    endSession() {
        if (!this.currentSession) return;
        
        const profileName = this.currentSession.profileName || this.currentProfileName;
        if (!profileName) {
            console.warn('Cannot save session: no profile name');
            this.currentSession = null;
            return;
        }
        
        this.currentSession.endTime = new Date().toISOString();
        const start = new Date(this.currentSession.startTime);
        const end = new Date(this.currentSession.endTime);
        this.currentSession.duration = Math.round((end - start) / 1000); // Duration in seconds
        
        // Calculate average time per question
        if (this.currentSession.questionTimes.length > 0) {
            const totalTime = this.currentSession.questionTimes.reduce((sum, t) => sum + t, 0);
            this.currentSession.averageTimePerQuestion = Math.round(totalTime / this.currentSession.questionTimes.length);
        }
        
        // Get current profile analytics
        const analytics = this.getProfileAnalytics(profileName);
        
        // Update overall analytics
        analytics.sessions.push(this.currentSession);
        analytics.totalPlayTime += this.currentSession.duration;
        analytics.totalQuestions += this.currentSession.questionsAnswered;
        analytics.totalCorrect += this.currentSession.correctAnswers;
        analytics.totalWrong += this.currentSession.wrongAnswers;
        analytics.lastSessionDate = this.currentSession.endTime;
        
        // Update notes performance
        Object.keys(this.currentSession.notesAttempted).forEach(noteId => {
            const noteData = this.currentSession.notesAttempted[noteId];
            if (!analytics.notesPerformance[noteId]) {
                analytics.notesPerformance[noteId] = {
                    totalAttempts: 0,
                    correct: 0,
                    wrong: 0,
                    averageTime: 0
                };
            }
            analytics.notesPerformance[noteId].totalAttempts += noteData.attempts;
            analytics.notesPerformance[noteId].correct += noteData.correct;
            analytics.notesPerformance[noteId].wrong += noteData.wrong;
        });
        
        // Save updated analytics for this profile
        this.saveProfileAnalytics(profileName, analytics);
        this.currentSession = null;
    },
    
    // Track question answered
    trackQuestion(noteId, isCorrect, timeTaken) {
        if (!this.currentSession) return;
        
        this.currentSession.questionsAnswered++;
        this.currentSession.questionTimes.push(timeTaken);
        
        if (isCorrect) {
            this.currentSession.correctAnswers++;
        } else {
            this.currentSession.wrongAnswers++;
        }
        
        // Track per-note performance
        if (!this.currentSession.notesAttempted[noteId]) {
            this.currentSession.notesAttempted[noteId] = {
                attempts: 0,
                correct: 0,
                wrong: 0
            };
        }
        
        this.currentSession.notesAttempted[noteId].attempts++;
        if (isCorrect) {
            this.currentSession.notesAttempted[noteId].correct++;
        } else {
            this.currentSession.notesAttempted[noteId].wrong++;
        }
    },
    
    // Track level started
    trackLevelStart(level) {
        if (this.currentSession) {
            this.currentSession.level = level;
        }
    },
    
    // Track level completed
    trackLevelComplete(level, passed) {
        if (!passed) return;
        
        const profileName = this.currentProfileName;
        if (!profileName && typeof Storage !== 'undefined') {
            profileName = Storage.getCurrentProfile();
        }
        if (!profileName) return;
        
        const analytics = this.getProfileAnalytics(profileName);
        if (!analytics.levelsCompleted[level]) {
            analytics.levelsCompleted[level] = 0;
        }
        analytics.levelsCompleted[level]++;
        this.saveProfileAnalytics(profileName, analytics);
    },
    
    // Get overall statistics for a specific profile (or current if not specified)
    getStats(profileName = null) {
        const analytics = profileName 
            ? this.getProfileAnalytics(profileName)
            : this.getCurrentAnalytics();
        if (!analytics) {
            return {
                totalSessions: 0,
                totalPlayTime: 0,
                totalQuestions: 0,
                totalCorrect: 0,
                totalWrong: 0,
                accuracy: '0%',
                averageSessionTime: 0,
                levelsCompleted: {},
                notesPerformance: {},
                lastSessionDate: null
            };
        }
        
        const accuracy = analytics.totalQuestions > 0 
            ? (analytics.totalCorrect / analytics.totalQuestions * 100).toFixed(1)
            : 0;
        
        const averageSessionTime = analytics.sessions.length > 0
            ? Math.round(analytics.totalPlayTime / analytics.sessions.length)
            : 0;
        
        return {
            totalSessions: analytics.sessions.length,
            totalPlayTime: analytics.totalPlayTime,
            totalQuestions: analytics.totalQuestions,
            totalCorrect: analytics.totalCorrect,
            totalWrong: analytics.totalWrong,
            accuracy: accuracy + '%',
            averageSessionTime: averageSessionTime,
            levelsCompleted: analytics.levelsCompleted,
            notesPerformance: analytics.notesPerformance,
            lastSessionDate: analytics.lastSessionDate
        };
    },
    
    // Get most problematic notes (notes with lowest accuracy) for a specific profile
    getMostProblematicNotes(limit = 5, profileName = null) {
        const analytics = profileName 
            ? this.getProfileAnalytics(profileName)
            : this.getCurrentAnalytics();
        if (!analytics || !analytics.notesPerformance) {
            return [];
        }
        
        const notes = Object.keys(analytics.notesPerformance).map(noteId => {
            const perf = analytics.notesPerformance[noteId];
            const total = perf.correct + perf.wrong;
            const accuracy = total > 0 ? (perf.correct / total) * 100 : 0;
            return {
                noteId: noteId,
                accuracy: accuracy,
                attempts: perf.totalAttempts,
                correct: perf.correct,
                wrong: perf.wrong
            };
        });
        
        // Sort by accuracy (lowest first) and return top N
        return notes.sort((a, b) => a.accuracy - b.accuracy).slice(0, limit);
    },
    
    // Get session history for a specific profile
    getSessionHistory(limit = 10, profileName = null) {
        const analytics = profileName 
            ? this.getProfileAnalytics(profileName)
            : this.getCurrentAnalytics();
        if (!analytics || !analytics.sessions) {
            return [];
        }
        
        return analytics.sessions
            .slice(-limit)
            .reverse()
            .map(session => ({
                date: session.startTime,
                duration: session.duration,
                questions: session.questionsAnswered,
                correct: session.correctAnswers,
                wrong: session.wrongAnswers,
                level: session.level,
                accuracy: session.questionsAnswered > 0 
                    ? ((session.correctAnswers / session.questionsAnswered) * 100).toFixed(1) + '%'
                    : '0%'
            }));
    },
    
    // Clear analytics for current profile only (or specified profile)
    clearAnalytics(profileName = null) {
        let targetProfile = profileName || this.currentProfileName;
        if (!targetProfile && typeof Storage !== 'undefined') {
            targetProfile = Storage.getCurrentProfile();
        }
        if (!targetProfile) {
            console.warn('Cannot clear analytics: no profile name');
            return;
        }
        
        const clearedAnalytics = {
            sessions: [],
            totalPlayTime: 0,
            totalQuestions: 0,
            totalCorrect: 0,
            totalWrong: 0,
            levelsCompleted: {},
            notesPerformance: {},
            lastSessionDate: null
        };
        this.saveProfileAnalytics(targetProfile, clearedAnalytics);
    },
    
    // Clear analytics for a specific profile (admin function)
    clearProfileAnalytics(profileName) {
        if (!profileName) return;
        const clearedAnalytics = {
            sessions: [],
            totalPlayTime: 0,
            totalQuestions: 0,
            totalCorrect: 0,
            totalWrong: 0,
            levelsCompleted: {},
            notesPerformance: {},
            lastSessionDate: null
        };
        this.saveProfileAnalytics(profileName, clearedAnalytics);
    }
};

// Analytics are now per-profile, no global initialization needed

