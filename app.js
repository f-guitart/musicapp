// Bundled JavaScript for Musical Notes Game - works without modules

// ===== Storage.js =====
const Storage = {
    getProfiles() {
        try {
            const data = localStorage.getItem('notesGameProfiles');
            return data ? JSON.parse(data) : { profiles: {}, currentProfile: null };
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return { profiles: {}, currentProfile: null };
        }
    },

    saveProfiles(data) {
        localStorage.setItem('notesGameProfiles', JSON.stringify(data));
    },

    getCurrentProfile() {
        const data = this.getProfiles();
        return data.currentProfile;
    },

    setCurrentProfile(profileName) {
        const data = this.getProfiles();
        data.currentProfile = profileName;
        this.saveProfiles(data);
    },

    getProfile(profileName) {
        const data = this.getProfiles();
        return data.profiles[profileName] || null;
    },

    saveProfile(profileName, profileData) {
        const data = this.getProfiles();
        data.profiles[profileName] = profileData;
        this.saveProfiles(data);
    },

    createProfile(profileName) {
        try {
            const data = this.getProfiles();
            if (data.profiles[profileName]) {
                return false;
            }
            data.profiles[profileName] = {
                level: 1,
                noteStats: {},
                lastPlayed: new Date().toISOString()
            };
            this.saveProfiles(data);
            return true;
        } catch (error) {
            console.error('Error in Storage.createProfile:', error);
            throw error;
        }
    },

    getAllProfileNames() {
        const data = this.getProfiles();
        return Object.keys(data.profiles);
    },

    deleteProfile(profileName) {
        const data = this.getProfiles();
        if (data.profiles[profileName]) {
            delete data.profiles[profileName];
            if (data.currentProfile === profileName) {
                data.currentProfile = null;
            }
            this.saveProfiles(data);
            return true;
        }
        return false;
    }
};

// ===== NoteRenderer.js =====
const NoteRenderer = {
    noteDefinitions: {
        'C4': { name: 'Do', octave: 4, staffPosition: -7 },
        'D4': { name: 'Re', octave: 4, staffPosition: -6 },
        'E4': { name: 'Mi', octave: 4, staffPosition: -5 },
        'F4': { name: 'Fa', octave: 4, staffPosition: -4 },
        'G4': { name: 'Sol', octave: 4, staffPosition: -3 },
        'A4': { name: 'La', octave: 4, staffPosition: -2 },
        'B4': { name: 'Si', octave: 4, staffPosition: -1 },
        'C5': { name: 'Do', octave: 5, staffPosition: 0 },
        'D5': { name: 'Re', octave: 5, staffPosition: 1 },
        'E5': { name: 'Mi', octave: 5, staffPosition: 2 },
        'F5': { name: 'Fa', octave: 5, staffPosition: 3 },
        'G5': { name: 'Sol', octave: 5, staffPosition: 4 }
    },

    // Bass clef note definitions (F2 to E4 range)
    // In bass clef: F3 is on the 4th line from bottom (staffPosition reference = 2)
    // Line 1 (bottom, y=150): G2 with staffPosition -4
    // Line 2 (y=130): B2 with staffPosition -2
    // Line 3 (middle, y=110): D3 with staffPosition 0
    // Line 4 (y=90): F3 with staffPosition 2 (reference)
    // Line 5 (top, y=70): A3 with staffPosition 4
    bassClefNoteDefinitions: {
        'F2': { name: 'Fa', octave: 2, staffPosition: -6 },
        'G2': { name: 'Sol', octave: 2, staffPosition: -4 },
        'A2': { name: 'La', octave: 2, staffPosition: -3 },
        'B2': { name: 'Si', octave: 2, staffPosition: -2 },
        'C3': { name: 'Do', octave: 3, staffPosition: -1 },
        'D3': { name: 'Re', octave: 3, staffPosition: 0 },
        'E3': { name: 'Mi', octave: 3, staffPosition: 1 },
        'F3': { name: 'Fa', octave: 3, staffPosition: 2 },
        'G3': { name: 'Sol', octave: 3, staffPosition: 3 },
        'A3': { name: 'La', octave: 3, staffPosition: 4 },
        'B3': { name: 'Si', octave: 3, staffPosition: 5 },
        'C4': { name: 'Do', octave: 4, staffPosition: 6 },
        'D4': { name: 'Re', octave: 4, staffPosition: 7 },
        'E4': { name: 'Mi', octave: 4, staffPosition: 8 }
    },

    svgWidth: 400,
    svgHeight: 200,
    staffTop: 50,        // Top line of staff (visually at top, lower y value)
    staffBottom: 150,    // Bottom line of staff (visually at bottom, higher y value)
    staffCenter: 100,
    staffLineSpacing: 20,
    clefX: 0, // Moved to the very left edge
    noteX: 200,
    
    // Staff line positions (from BOTTOM to TOP visually, but y increases downward in SVG)
    // In SVG: y=50 is visually TOP, y=150 is visually BOTTOM
    // Line 1 (bottom, visually) = E4 (Mi) at y = 150 (highest y, visually bottom)
    // Line 2 = G4 (Sol) at y = 130
    // Line 3 (middle) = B4 (Si) at y = 110
    // Line 4 = D5 (Re) at y = 90
    // Line 5 (top, visually) = F5 (Fa) at y = 70 (lowest y, visually top)
    
    // But we want: Line 1 (bottom) at y=150, Line 5 (top) at y=70
    // So: Line 1 = staffBottom, Line 5 = staffTop
    // Formula: y = staffBottom - (lineNumber - 1) * staffLineSpacing

    init(svgElement) {
        this.svg = svgElement;
        this.svg.setAttribute('viewBox', `0 0 ${this.svgWidth} ${this.svgHeight}`);
        this.svg.innerHTML = '';
    },

    renderNote(noteId) {
        if (!this.svg) {
            console.error('SVG not initialized');
            return;
        }

        const noteDef = this.noteDefinitions[noteId];
        if (!noteDef) {
            console.error(`Note ${noteId} not found`);
            return;
        }

        this.svg.innerHTML = '';
        this.drawStaff();
        this.drawTrebleClef();
        this.drawLedgerLines(noteDef.staffPosition);
        this.drawNote(noteDef);
    },

    drawStaff() {
        const staffGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        staffGroup.setAttribute('class', 'staff-lines');
        
        // Draw staff lines from bottom to top (y increases downward in SVG)
        // Line 1 (bottom) at y=150, Line 5 (top) at y=70
        for (let i = 0; i < 5; i++) {
            const y = this.staffBottom - (i * this.staffLineSpacing);
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', '0');
            line.setAttribute('y1', y);
            line.setAttribute('x2', this.svgWidth);
            line.setAttribute('y2', y);
            line.setAttribute('stroke', '#000');
            line.setAttribute('stroke-width', '2');
            staffGroup.appendChild(line);
        }
        
        this.svg.appendChild(staffGroup);
    },

    drawTrebleClef() {
        const clefGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        clefGroup.setAttribute('class', 'treble-clef');
        
        // The SVG clef has viewBox "0 0 95.116 153.12"
        // We need to position it so G4 (Sol) aligns with the second line from bottom
        // Line 1 (bottom) is at staffBottom (y=150)
        // Line 2 is at staffBottom - staffLineSpacing (y=130) - this is where G4 (Sol) should be
        const g4LineY = this.staffBottom - this.staffLineSpacing; // Second line from bottom (y=130)
        
        // The clef SVG is 95.116 wide and 153.12 tall
        // We need to scale it to fit nicely on the staff
        // The clef should span roughly from below the staff to above it
        const clefHeight = this.staffBottom - this.staffTop + (this.staffLineSpacing * 2);
        const scale = clefHeight / 153.12;
        const clefWidth = 95.116 * scale;
        
        // Position the clef so G4 aligns with the second line (G4 line)
        // In the treble clef SVG, the G note indicator is approximately at y=77 in the original SVG
        // We need to align this with Line 2 (G4 line at y=130)
        // The SVG's G indicator is at about 77/153.12 = 50% of the height
        // So we position: clefY = g4LineY - (G_indicator_position_in_SVG * scale)
        // The G indicator in the SVG is around y=77, so we subtract that scaled value
        // If clef is too low (over Mi), we need to move it UP (decrease clefY)
        // To move UP, we need to subtract MORE, so increase the offset
        const gIndicatorYInSvg = 100; // Increased further to move clef UP more (align with Sol on Line 2)
        const clefY = g4LineY - (gIndicatorYInSvg * scale);
        
        // Create a use element or embed the path directly
        // Since we can't use <use> with external file in this context, we'll embed the path
        const clefPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        clefPath.setAttribute('d', 'm51.688 5.25c-5.427-0.1409-11.774 12.818-11.563 24.375 0.049 3.52 1.16 10.659 2.781 19.625-10.223 10.581-22.094 21.44-22.094 35.688-0.163 13.057 7.817 29.692 26.75 29.532 2.906-0.02 5.521-0.38 7.844-1 1.731 9.49 2.882 16.98 2.875 20.44 0.061 13.64-17.86 14.99-18.719 7.15 3.777-0.13 6.782-3.13 6.782-6.84 0-3.79-3.138-6.88-7.032-6.88-2.141 0-4.049 0.94-5.343 2.41-0.03 0.03-0.065 0.06-0.094 0.09-0.292 0.31-0.538 0.68-0.781 1.1-0.798 1.35-1.316 3.29-1.344 6.06 0 11.42 28.875 18.77 28.875-3.75 0.045-3.03-1.258-10.72-3.156-20.41 20.603-7.45 15.427-38.04-3.531-38.184-1.47 0.015-2.887 0.186-4.25 0.532-1.08-5.197-2.122-10.241-3.032-14.876 7.199-7.071 13.485-16.224 13.344-33.093 0.022-12.114-4.014-21.828-8.312-21.969zm1.281 11.719c2.456-0.237 4.406 2.043 4.406 7.062 0.199 8.62-5.84 16.148-13.031 23.719-0.688-4.147-1.139-7.507-1.188-9.5 0.204-13.466 5.719-20.886 9.813-21.281zm-7.719 44.687c0.877 4.515 1.824 9.272 2.781 14.063-12.548 4.464-18.57 21.954-0.781 29.781-10.843-9.231-5.506-20.158 2.312-22.062 1.966 9.816 3.886 19.502 5.438 27.872-2.107 0.74-4.566 1.17-7.438 1.19-7.181 0-21.531-4.57-21.531-21.875 0-14.494 10.047-20.384 19.219-28.969zm6.094 21.469c0.313-0.019 0.652-0.011 0.968 0 13.063 0 17.99 20.745 4.688 27.375-1.655-8.32-3.662-17.86-5.656-27.375z');
        clefPath.setAttribute('stroke', '#000');
        clefPath.setAttribute('fill', '#000');
        clefPath.setAttribute('stroke-width', '2');
        clefPath.setAttribute('transform', `translate(${this.clefX}, ${clefY}) scale(${scale})`);
        
        clefGroup.appendChild(clefPath);
        this.svg.appendChild(clefGroup);
    },

    drawBassClef() {
        const clefGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        clefGroup.setAttribute('class', 'bass-clef');
        
        // Bass clef (F clef) - the two dots are on either side of the F line (4th line from bottom)
        // In bass clef, F3 is on the 4th line from bottom (second line from top)
        // Line 1 (bottom): G2
        // Line 2: B2
        // Line 3 (middle): D3
        // Line 4: F3 (where the clef dots are)
        // Line 5 (top): A3
        
        const f3LineY = this.staffBottom - 3 * this.staffLineSpacing; // 4th line from bottom (y=90)
        
        // Scale the bass clef to fit the staff
        // The SVG viewBox is "0 0 744.09 1052.4", so it's quite large
        // We need to scale it down to fit on our staff
        const clefHeight = this.staffBottom - this.staffTop + (this.staffLineSpacing * 2);
        const svgHeight = 1052.4;
        const scale = clefHeight / svgHeight;
        
        // Position the clef so F3 aligns with the 4th line
        // The bass clef SVG has the F indicator approximately at y=451.25 in the original SVG
        // We need to align this with Line 4 (F3 line at y=90)
        const fIndicatorYInSvg = 451.25;
        const clefY = f3LineY - (fIndicatorYInSvg * scale);
        
        // Extract the path from the bass clef SVG
        // Path: m190.85 451.25c11.661 14.719 32.323 24.491 55.844 24.491...
        const bassClefPath = 'm190.85 451.25c11.661 14.719 32.323 24.491 55.844 24.491 36.401 0 65.889-23.372 65.889-52.214s-29.488-52.214-65.889-52.214c-20.314 4.1522-28.593 9.0007-33.143-2.9091 17.976-54.327 46.918-66.709 96.546-66.709 65.914 0 96.969 59.897 96.969 142.97-18.225 190.63-205.95 286.75-246.57 316.19 5.6938 13.103 5.3954 12.631 5.3954 12.009 189.78-86.203 330.69-204.43 330.69-320.74 0-92.419-58.579-175.59-187.72-172.8-77.575 0-170.32 86.203-118 171.93zm328.1-89.88c0 17.852 14.471 32.323 32.323 32.323s32.323-14.471 32.323-32.323-14.471-32.323-32.323-32.323-32.323 14.471-32.323 32.323zm0 136.75c0 17.852 14.471 32.323 32.323 32.323s32.323-14.471 32.323-32.323-14.471-32.323-32.323-32.323-32.323 14.471-32.323 32.323z';
        
        const clefPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        clefPath.setAttribute('d', bassClefPath);
        clefPath.setAttribute('stroke', '#000');
        clefPath.setAttribute('fill', '#000');
        clefPath.setAttribute('stroke-width', '2');
        clefPath.setAttribute('transform', `translate(${this.clefX - 190.85 * scale}, ${clefY}) scale(${scale})`);
        clefGroup.appendChild(clefPath);
        
        this.svg.appendChild(clefGroup);
    },

    drawLedgerLines(staffPosition, useBassClef = false) {
        const lineSpacing = this.staffLineSpacing;
        let noteY;
        
        if (useBassClef) {
            // For bass clef: F3 is on the 4th line from bottom (staffPosition 2)
            const f3LineY = this.staffBottom - 3 * lineSpacing; // 4th line (y=90)
            noteY = f3LineY - ((staffPosition - 2) / 2) * lineSpacing;
        } else {
            // For treble clef: E4 is on the bottom line (staffPosition -5)
            const e4LineY = this.staffBottom; // Line 1 (bottom, highest y)
            noteY = e4LineY - ((staffPosition - (-5)) / 2) * lineSpacing;
        }
        
        const topStaffLine = this.staffTop; // Visually top (lowest y)
        const bottomStaffLine = this.staffBottom; // Visually bottom (highest y)
        
        const ledgerGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        ledgerGroup.setAttribute('class', 'ledger-lines');
        
        if (noteY < topStaffLine) {
            let currentY = topStaffLine - lineSpacing;
            while (currentY >= noteY - 5) {
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', this.noteX - 15);
                line.setAttribute('y1', currentY);
                line.setAttribute('x2', this.noteX + 15);
                line.setAttribute('y2', currentY);
                line.setAttribute('stroke', '#000');
                line.setAttribute('stroke-width', '2');
                ledgerGroup.appendChild(line);
                currentY -= lineSpacing / 2;
            }
        }
        
        if (noteY > bottomStaffLine) {
            let currentY = bottomStaffLine + lineSpacing;
            while (currentY <= noteY + 5) {
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', this.noteX - 15);
                line.setAttribute('y1', currentY);
                line.setAttribute('x2', this.noteX + 15);
                line.setAttribute('y2', currentY);
                line.setAttribute('stroke', '#000');
                line.setAttribute('stroke-width', '2');
                ledgerGroup.appendChild(line);
                currentY += lineSpacing / 2;
            }
        }
        
        if (ledgerGroup.children.length > 0) {
            this.svg.appendChild(ledgerGroup);
        }
    },

    drawNote(noteDef) {
        const noteGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        noteGroup.setAttribute('class', 'note');
        
        // Calculate note Y position based on staff lines
        // Staff lines are drawn from bottom (y=150) to top (y=70)
        // Line 1 (bottom, y=150): E4 (Mi) with staffPosition -5
        // Line 2 (y=130): G4 (Sol) with staffPosition -3
        // Line 3 (middle, y=110): B4 (Si) with staffPosition -1
        // Line 4 (y=90): D5 (Re) with staffPosition 1
        // Line 5 (top, y=70): F5 (Fa) with staffPosition 3
        
        // Formula: noteY = staffBottom - ((staffPosition - (-5)) / 2) * staffLineSpacing
        // For G4 (staffPosition -3): y = 150 - ((-3 - (-5)) / 2) * 20 = 150 - (2/2) * 20 = 150 - 20 = 130 ✓
        
        const lineSpacing = this.staffLineSpacing;
        const e4LineY = this.staffBottom; // Line 1 (bottom, highest y value)
        const noteY = e4LineY - ((noteDef.staffPosition - (-5)) / 2) * lineSpacing;
        
        const noteHead = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        noteHead.setAttribute('cx', this.noteX);
        noteHead.setAttribute('cy', noteY);
        noteHead.setAttribute('rx', '12');
        noteHead.setAttribute('ry', '8');
        noteHead.setAttribute('fill', '#000');
        noteGroup.appendChild(noteHead);
        
        // Stem goes up for notes on or below middle line (B4), down for notes above
        const middleLineY = this.staffBottom - 2 * this.staffLineSpacing; // Line 3 (B4) at y=110
        const stemDirection = noteY >= middleLineY ? 1 : -1; // Up if at or below middle line
        const stemLength = 60;
        const stemX = this.noteX + 12;
        const stemY = noteY;
        
        const stem = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        stem.setAttribute('x1', stemX);
        stem.setAttribute('y1', stemY);
        stem.setAttribute('x2', stemX);
        stem.setAttribute('y2', stemY - (stemLength * stemDirection));
        stem.setAttribute('stroke', '#000');
        stem.setAttribute('stroke-width', '2');
        noteGroup.appendChild(stem);
        
        this.svg.appendChild(noteGroup);
    },

    getAllNoteIds() {
        return Object.keys(this.noteDefinitions);
    },

    getNoteName(noteId) {
        const noteDef = this.noteDefinitions[noteId];
        return noteDef ? noteDef.name : null;
    }
};

// ===== Profiles.js =====
const Profiles = {
    init(container, onProfileSelected) {
        this.container = container;
        this.onProfileSelected = onProfileSelected;
        this.render();
    },

    render() {
        const profileNames = Storage.getAllProfileNames().filter(name => name.toLowerCase() !== 'admin');
        const currentProfile = Storage.getCurrentProfile();
        
        this.container.innerHTML = '';
        
        if (profileNames.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.textContent = 'No profiles yet. Create one below!';
            emptyMsg.style.color = '#666';
            emptyMsg.style.margin = '20px 0';
            this.container.appendChild(emptyMsg);
        } else {
            profileNames.forEach(name => {
                const profileItem = document.createElement('div');
                profileItem.className = 'profile-item';
                if (name === currentProfile) {
                    profileItem.classList.add('selected');
                }
                
                const profileData = Storage.getProfile(name);
                const level = profileData ? profileData.level : 1;
                
                profileItem.innerHTML = `
                    <div class="profile-name"><strong>${this.escapeHtml(name)}</strong></div>
                    <div class="profile-level-chip">Level ${level}</div>
                `;
                
                profileItem.addEventListener('click', () => {
                    this.selectProfile(name);
                });
                
                this.container.appendChild(profileItem);
            });
        }
    },

    selectProfile(profileName) {
        Storage.setCurrentProfile(profileName);
        this.render();
        if (this.onProfileSelected) {
            this.onProfileSelected(profileName);
        }
    },

    createProfile(name) {
        if (!name || typeof name !== 'string') {
            return { success: false, message: 'Please enter a profile name' };
        }
        
        const trimmedName = name.trim();
        
        if (!trimmedName) {
            return { success: false, message: 'Please enter a profile name' };
        }
        
        // Block admin profile creation
        if (trimmedName.toLowerCase() === 'admin') {
            return { success: false, message: 'Admin profile cannot be created' };
        }
        
        if (trimmedName.length > 20) {
            return { success: false, message: 'Profile name must be 20 characters or less' };
        }
        
        try {
            const created = Storage.createProfile(trimmedName);
            if (created) {
                Storage.setCurrentProfile(trimmedName);
                this.render();
                return { success: true, message: 'Profile created!' };
            } else {
                return { success: false, message: 'Profile name already exists' };
            }
        } catch (error) {
            console.error('Error in createProfile:', error);
            return { success: false, message: 'Error creating profile: ' + error.message };
        }
    },

    getCurrentProfileData() {
        const profileName = Storage.getCurrentProfile();
        if (!profileName) {
            return null;
        }
        return Storage.getProfile(profileName);
    },

    updateProfileProgress(level, noteStats) {
        const profileName = Storage.getCurrentProfile();
        if (!profileName) {
            return;
        }
        
        const profileData = Storage.getProfile(profileName);
        if (profileData) {
            profileData.level = level;
            profileData.noteStats = noteStats;
            profileData.lastPlayed = new Date().toISOString();
            Storage.saveProfile(profileName, profileData);
        }
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// ===== GameLogic.js =====
const GameLogic = {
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

    successThreshold: 0.8,
    baseDifficultyFactor: 1.0, // Increased from 0.5 to prioritize failed notes more

    currentLevel: 1,
    currentQuestion: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    currentNoteId: null,
    lastNoteId: null,
    noteStats: {}, // Tracks { correct: number, wrong: number } for each noteId
    questionQueue: [],

    init(level, noteStats) {
        this.currentLevel = level || 1;
        this.currentQuestion = 0;
        this.correctAnswers = 0;
        this.wrongAnswers = 0;
        this.noteStats = noteStats || {};
        this.questionQueue = [];
        this.lastNoteId = null;
        
        if (this.currentLevel < 1) this.currentLevel = 1;
        if (this.currentLevel > this.levels.length) this.currentLevel = this.levels.length;
    },

    getCurrentLevelConfig() {
        return this.levels[this.currentLevel - 1];
    },

    generateNextQuestion() {
        const allNoteIds = NoteRenderer.getAllNoteIds();
        const levelConfig = this.getCurrentLevelConfig();
        
        // Difficulty factor increases more aggressively with level
        // Level 1: 1.0, Level 5: 2.0, Level 10: 3.0
        const levelMultiplier = 1 + (this.currentLevel - 1) * 0.25;
        const difficultyFactor = this.baseDifficultyFactor * levelMultiplier;
        
        // Filter out the last note to avoid repetition
        const availableNoteIds = this.lastNoteId 
            ? allNoteIds.filter(noteId => noteId !== this.lastNoteId)
            : allNoteIds;
        
        // If we filtered out the last note and have no other options, use all notes
        const noteIdsToUse = availableNoteIds.length > 0 ? availableNoteIds : allNoteIds;
        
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
        
        const totalWeight = weights.reduce((sum, w) => sum + w.weight, 0);
        let random = Math.random() * totalWeight;
        
        let selectedNoteId = noteIdsToUse[0];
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

    checkAnswer(selectedNoteName) {
        const correctNoteName = NoteRenderer.getNoteName(this.currentNoteId);
        const isCorrect = selectedNoteName === correctNoteName;
        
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

    nextQuestion() {
        this.currentQuestion++;
        const levelConfig = this.getCurrentLevelConfig();
        return this.currentQuestion <= levelConfig.questionsPerLevel;
    },

    isLevelComplete() {
        const levelConfig = this.getCurrentLevelConfig();
        return this.currentQuestion >= levelConfig.questionsPerLevel;
    },

    isLevelPassed() {
        const levelConfig = this.getCurrentLevelConfig();
        const totalQuestions = levelConfig.questionsPerLevel;
        const correctPercentage = this.correctAnswers / totalQuestions;
        return correctPercentage >= this.successThreshold;
    },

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

    advanceLevel() {
        if (this.currentLevel < this.levels.length) {
            this.currentLevel++;
            this.currentQuestion = 0;
            this.correctAnswers = 0;
            this.wrongAnswers = 0;
            return true;
        }
        return false;
    },

    getAnswerOptions() {
        // Return in solfège order: Do, Re, Mi, Fa, Sol, La, Si
        return ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
    },

    getCurrentNoteId() {
        return this.currentNoteId;
    },

    getCurrentNoteName() {
        return NoteRenderer.getNoteName(this.currentNoteId);
    }
};

// ===== Main.js =====
const App = {
    screens: {},
    currentScreen: 'menu',
    timerInterval: null,
    timeRemaining: 0,
    isAnswering: false,

    init() {
        try {
            this.setupElements();
            this.setupEventListeners();
            
            const staffSvg = document.getElementById('staff-svg');
            if (staffSvg) {
                NoteRenderer.init(staffSvg);
            }
            
            setTimeout(() => {
                this.showProfileScreen();
            }, 100);
        } catch (error) {
            console.error('Error initializing app:', error);
            alert('Error loading game: ' + error.message);
        }
    },

    setupElements() {
        this.screens = {
            profile: document.getElementById('profile-screen'),
            test: document.getElementById('test-screen'),
            bassTest: document.getElementById('bass-test-screen'),
            analytics: document.getElementById('analytics-screen'),
            originalQuestionTest: document.getElementById('original-question-test-screen'),
            audioQuestionTest: document.getElementById('audio-question-test-screen'),
            keyboardQuestionTest: document.getElementById('keyboard-question-test-screen'),
            bassClefQuestionTest: document.getElementById('bass-clef-question-test-screen'),
            game: document.getElementById('game-screen'),
            levelComplete: document.getElementById('level-complete-screen')
        };
    },

    setupEventListeners() {
        const createBtn = document.getElementById('create-profile-btn');
        if (!createBtn) {
            console.error('Create profile button not found!');
            return;
        }
        
        createBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const input = document.getElementById('new-profile-name');
            if (!input) {
                alert('Error: Input field not found');
                return;
            }
            
            const profileName = input.value.trim();
            
            // Check for admin access
            if (profileName.toLowerCase() === 'admin') {
                input.value = '';
                this.showAnalyticsScreen();
                return;
            }
            
            try {
                const result = Profiles.createProfile(profileName);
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
                    const profileName = nameInput.value.trim();
                    
                    // Check for admin access
                    if (profileName.toLowerCase() === 'admin') {
                        nameInput.value = '';
                        this.showAnalyticsScreen();
                        return;
                    }
                    
                    createBtn.click();
                }
            });
        }

        // Note position test buttons (moved to analytics page)
        const testTrebleNotesBtn = document.getElementById('test-treble-notes-btn');
        if (testTrebleNotesBtn) {
            testTrebleNotesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Treble clef test button clicked');
                this.showTestScreen();
            });
        } else {
            console.warn('test-treble-notes-btn not found during initialization');
        }

        const testBassNotesBtn = document.getElementById('test-bass-notes-btn');
        if (testBassNotesBtn) {
            testBassNotesBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Bass clef test button clicked');
                this.showBassTestScreen();
            });
        } else {
            console.warn('test-bass-notes-btn not found during initialization');
        }

        const closeTestBtn = document.getElementById('close-test-btn');
        if (closeTestBtn) {
            closeTestBtn.addEventListener('click', () => {
                this.showAnalyticsScreen();
            });
        }

        const closeBassTestBtn = document.getElementById('close-bass-test-btn');
        if (closeBassTestBtn) {
            closeBassTestBtn.addEventListener('click', () => {
                this.showAnalyticsScreen();
            });
        }
        
        const closeAnalyticsBtn = document.getElementById('close-analytics-btn');
        if (closeAnalyticsBtn) {
            closeAnalyticsBtn.addEventListener('click', () => {
                this.showProfileScreen();
            });
        }
        
        const clearAnalyticsBtn = document.getElementById('clear-analytics-btn');
        if (clearAnalyticsBtn) {
            // Remove old listener if any and add new one
            const newClearBtn = clearAnalyticsBtn.cloneNode(true);
            clearAnalyticsBtn.parentNode.replaceChild(newClearBtn, clearAnalyticsBtn);
            
            newClearBtn.addEventListener('click', () => {
                // Get the currently selected profile from the dropdown
                const profileSelector = document.getElementById('analytics-profile-selector');
                const selectedProfile = profileSelector ? profileSelector.value : Storage.getCurrentProfile();
                const profileName = selectedProfile || 'this profile';
                
                if (confirm(`Are you sure you want to clear all analytics data for ${this.escapeHtml(profileName)}? This cannot be undone.`)) {
                    if (typeof Analytics !== 'undefined') {
                        Analytics.clearAnalytics(selectedProfile);
                        // Refresh the display with the same profile
                        this.showAnalyticsScreen(selectedProfile);
                    }
                }
            });
        }

        // Question type test buttons
        const testAudioQuestionBtn = document.getElementById('test-audio-question-btn');
        if (testAudioQuestionBtn) {
            testAudioQuestionBtn.addEventListener('click', () => {
                this.showAudioQuestionTest();
            });
        }

        const testKeyboardQuestionBtn = document.getElementById('test-keyboard-question-btn');
        if (testKeyboardQuestionBtn) {
            testKeyboardQuestionBtn.addEventListener('click', () => {
                this.showKeyboardQuestionTest();
            });
        }

        // Audio question test screen buttons
        const closeAudioTestBtn = document.getElementById('close-audio-test-btn');
        if (closeAudioTestBtn) {
            closeAudioTestBtn.addEventListener('click', () => {
                this.showAnalyticsScreen();
            });
        }

        const newAudioQuestionBtn = document.getElementById('new-audio-question-btn');
        if (newAudioQuestionBtn) {
            newAudioQuestionBtn.addEventListener('click', () => {
                this.showAudioQuestionTest();
            });
        }

        // Play note button removed - auto-plays after 1 second

        // Keyboard question test screen buttons
        const closeKeyboardTestBtn = document.getElementById('close-keyboard-test-btn');
        if (closeKeyboardTestBtn) {
            closeKeyboardTestBtn.addEventListener('click', () => {
                this.showAnalyticsScreen();
            });
        }

        const newKeyboardQuestionBtn = document.getElementById('new-keyboard-question-btn');
        if (newKeyboardQuestionBtn) {
            newKeyboardQuestionBtn.addEventListener('click', () => {
                this.showKeyboardQuestionTest();
            });
        }

        // Original question test screen buttons
        const closeOriginalTestBtn = document.getElementById('close-original-test-btn');
        if (closeOriginalTestBtn) {
            closeOriginalTestBtn.addEventListener('click', () => {
                this.showAnalyticsScreen();
            });
        }

        const newOriginalQuestionBtn = document.getElementById('new-original-question-btn');
        if (newOriginalQuestionBtn) {
            newOriginalQuestionBtn.addEventListener('click', () => {
                this.showOriginalQuestionTest();
            });
        }

        // Bass clef question test screen buttons
        const closeBassClefTestBtn = document.getElementById('close-bass-clef-test-btn');
        if (closeBassClefTestBtn) {
            closeBassClefTestBtn.addEventListener('click', () => {
                this.showAnalyticsScreen();
            });
        }

        const newBassClefQuestionBtn = document.getElementById('new-bass-clef-question-btn');
        if (newBassClefQuestionBtn) {
            newBassClefQuestionBtn.addEventListener('click', () => {
                this.showBassClefQuestionTest();
            });
        }
        
        // Track when user closes/leaves (beforeunload)
        window.addEventListener('beforeunload', () => {
            if (typeof Analytics !== 'undefined') {
                Analytics.endSession();
            }
        });

        const nextBtn = document.getElementById('next-level-btn');
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.startNextLevel();
            });
        }

        const retryBtn = document.getElementById('retry-level-btn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                this.startGame();
            });
        }

        const backFromGameBtn = document.getElementById('back-to-menu-from-game-btn');
        if (backFromGameBtn) {
            backFromGameBtn.addEventListener('click', () => {
                // End analytics session when leaving game
                if (typeof Analytics !== 'undefined') {
                    Analytics.endSession();
                }
                this.showProfileScreen();
            });
        }
        
        // Track when user closes/leaves (beforeunload)
        window.addEventListener('beforeunload', () => {
            if (typeof Analytics !== 'undefined') {
                Analytics.endSession();
            }
        });
    },

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
            this.currentScreen = screenName;
        }
    },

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

    showTestScreen() {
        console.log('showTestScreen called');
        const testSvg = document.getElementById('test-staff-svg');
        if (!testSvg) {
            console.error('Test staff SVG not found');
            alert('Test SVG element not found');
            return;
        }

        console.log('Test SVG found, rendering...');

        // Initialize SVG - wider to accommodate more spacing
        testSvg.setAttribute('viewBox', '0 0 800 250');
        testSvg.innerHTML = '';

        const staffTop = 50;
        const staffLineSpacing = 20;
        const staffBottom = 150; // Declare once at the top

        // Draw staff lines from bottom to top (y increases downward in SVG)
        // Line 1 (bottom, visually) at y=150, Line 5 (top, visually) at y=70
        const staffGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        staffGroup.setAttribute('class', 'staff-lines');
        
        for (let i = 0; i < 5; i++) {
            const y = staffBottom - (i * staffLineSpacing);
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', '0');
            line.setAttribute('y1', y);
            line.setAttribute('x2', '800');
            line.setAttribute('y2', y);
            line.setAttribute('stroke', '#000');
            line.setAttribute('stroke-width', '2');
            staffGroup.appendChild(line);
        }
        testSvg.appendChild(staffGroup);

        // Draw treble clef
        const clefGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const g4LineY = staffBottom - staffLineSpacing; // Line 2 (second from bottom) at y=130
        const clefHeight = 100 + 40;
        const scale = clefHeight / 153.12;
        // Position clef so G indicator aligns with Line 2 (G4)
        const gIndicatorYInSvg = 100; // Increased further to move clef UP more (align with Sol on Line 2)
        const clefY = g4LineY - (gIndicatorYInSvg * scale);
        const clefPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        clefPath.setAttribute('d', 'm51.688 5.25c-5.427-0.1409-11.774 12.818-11.563 24.375 0.049 3.52 1.16 10.659 2.781 19.625-10.223 10.581-22.094 21.44-22.094 35.688-0.163 13.057 7.817 29.692 26.75 29.532 2.906-0.02 5.521-0.38 7.844-1 1.731 9.49 2.882 16.98 2.875 20.44 0.061 13.64-17.86 14.99-18.719 7.15 3.777-0.13 6.782-3.13 6.782-6.84 0-3.79-3.138-6.88-7.032-6.88-2.141 0-4.049 0.94-5.343 2.41-0.03 0.03-0.065 0.06-0.094 0.09-0.292 0.31-0.538 0.68-0.781 1.1-0.798 1.35-1.316 3.29-1.344 6.06 0 11.42 28.875 18.77 28.875-3.75 0.045-3.03-1.258-10.72-3.156-20.41 20.603-7.45 15.427-38.04-3.531-38.184-1.47 0.015-2.887 0.186-4.25 0.532-1.08-5.197-2.122-10.241-3.032-14.876 7.199-7.071 13.485-16.224 13.344-33.093 0.022-12.114-4.014-21.828-8.312-21.969zm1.281 11.719c2.456-0.237 4.406 2.043 4.406 7.062 0.199 8.62-5.84 16.148-13.031 23.719-0.688-4.147-1.139-7.507-1.188-9.5 0.204-13.466 5.719-20.886 9.813-21.281zm-7.719 44.687c0.877 4.515 1.824 9.272 2.781 14.063-12.548 4.464-18.57 21.954-0.781 29.781-10.843-9.231-5.506-20.158 2.312-22.062 1.966 9.816 3.886 19.502 5.438 27.872-2.107 0.74-4.566 1.17-7.438 1.19-7.181 0-21.531-4.57-21.531-21.875 0-14.494 10.047-20.384 19.219-28.969zm6.094 21.469c0.313-0.019 0.652-0.011 0.968 0 13.063 0 17.99 20.745 4.688 27.375-1.655-8.32-3.662-17.86-5.656-27.375z');
        clefPath.setAttribute('stroke', '#000');
        clefPath.setAttribute('fill', '#000');
        clefPath.setAttribute('stroke-width', '2');
        clefPath.setAttribute('transform', `translate(0, ${clefY}) scale(${scale})`);
        clefGroup.appendChild(clefPath);
        testSvg.appendChild(clefGroup);

        // Define notes for each line and space (from BOTTOM to TOP visually)
        // Staff lines: Line 1 (bottom) at y=150, Line 5 (top) at y=70
        // Correct treble clef positions:
        // Line 1 (bottom, y=150): E4 (Mi)
        // Space 1 (y=140): F4 (Fa)
        // Line 2 (y=130): G4 (Sol) ← Second line from bottom
        // Space 2 (y=120): A4 (La)
        // Line 3 (middle, y=110): B4 (Si)
        // Space 3 (y=100): C5 (Do)
        // Line 4 (y=90): D5 (Re)
        // Space 4 (y=80): E5 (Mi)
        // Line 5 (top, y=70): F5 (Fa)
        const testNotes = [
            { noteId: 'E4', name: 'Mi', y: staffBottom - 0 * staffLineSpacing, label: 'Line 1 (bottom): Mi (E4)' },
            { noteId: 'F4', name: 'Fa', y: staffBottom - 0.5 * staffLineSpacing, label: 'Space 1: Fa (F4)' },
            { noteId: 'G4', name: 'Sol', y: staffBottom - 1 * staffLineSpacing, label: 'Line 2: Sol (G4) ← Second from bottom' },
            { noteId: 'A4', name: 'La', y: staffBottom - 1.5 * staffLineSpacing, label: 'Space 2: La (A4)' },
            { noteId: 'B4', name: 'Si', y: staffBottom - 2 * staffLineSpacing, label: 'Line 3 (middle): Si (B4)' },
            { noteId: 'C5', name: 'Do', y: staffBottom - 2.5 * staffLineSpacing, label: 'Space 3: Do (C5)' },
            { noteId: 'D5', name: 'Re', y: staffBottom - 3 * staffLineSpacing, label: 'Line 4: Re (D5)' },
            { noteId: 'E5', name: 'Mi', y: staffBottom - 3.5 * staffLineSpacing, label: 'Space 4: Mi (E5)' },
            { noteId: 'F5', name: 'Fa', y: staffBottom - 4 * staffLineSpacing, label: 'Line 5 (top): Fa (F5)' }
        ];

        const notesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        notesGroup.setAttribute('class', 'test-notes');

        testNotes.forEach((testNote, index) => {
            const noteX = 150 + (index * 70); // More horizontal spacing (70 instead of 30)
            const noteY = testNote.y;

            // Draw note head
            const noteHead = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
            noteHead.setAttribute('cx', noteX);
            noteHead.setAttribute('cy', noteY);
            noteHead.setAttribute('rx', '12');
            noteHead.setAttribute('ry', '8');
            noteHead.setAttribute('fill', '#000');
            notesGroup.appendChild(noteHead);

            // Draw stem
            const middleLineY = staffBottom - 2 * staffLineSpacing; // Line 3 at y=110
            const stemDirection = noteY >= middleLineY ? 1 : -1; // Up if at or below middle line
            const stemLength = 60;
            const stemX = noteX + 12;
            const stem = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            stem.setAttribute('x1', stemX);
            stem.setAttribute('y1', noteY);
            stem.setAttribute('x2', stemX);
            stem.setAttribute('y2', noteY - (stemLength * stemDirection));
            stem.setAttribute('stroke', '#000');
            stem.setAttribute('stroke-width', '2');
            notesGroup.appendChild(stem);

            // Draw label above/below note
            const labelY = noteY - (stemLength * stemDirection) - 10;
            const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            label.setAttribute('x', noteX);
            label.setAttribute('y', labelY);
            label.setAttribute('text-anchor', 'middle');
            label.setAttribute('font-size', '16');
            label.setAttribute('font-weight', 'bold');
            label.setAttribute('fill', '#667eea');
            label.setAttribute('font-family', 'Arial, sans-serif');
            label.textContent = testNote.name;
            notesGroup.appendChild(label);

            // Draw full label to the right with more space
            const fullLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            fullLabel.setAttribute('x', noteX + 35);
            fullLabel.setAttribute('y', noteY + 5);
            fullLabel.setAttribute('font-size', '14');
            fullLabel.setAttribute('fill', '#333');
            fullLabel.setAttribute('font-family', 'Arial, sans-serif');
            fullLabel.textContent = testNote.label;
            notesGroup.appendChild(fullLabel);
        });

        testSvg.appendChild(notesGroup);
        
        // Verify rendering
        console.log('Test screen rendered');
        console.log('SVG children count:', testSvg.children.length);
        console.log('Staff group children:', staffGroup.children.length);
        console.log('Notes group children:', notesGroup.children.length);
        
        this.showScreen('test');
    },

    showBassTestScreen() {
        console.log('showBassTestScreen called');
        const testSvg = document.getElementById('bass-test-staff-svg');
        if (!testSvg) {
            console.error('Bass test staff SVG not found');
            alert('Bass test SVG element not found');
            return;
        }

        console.log('Bass test SVG found, rendering...');

        // Initialize SVG - wider to accommodate more spacing
        testSvg.setAttribute('viewBox', '0 0 800 250');
        testSvg.innerHTML = '';

        const staffTop = 50;
        const staffLineSpacing = 20;
        const staffBottom = 150;

        // Draw staff lines from bottom to top (y increases downward in SVG)
        const staffGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        staffGroup.setAttribute('class', 'staff-lines');
        
        for (let i = 0; i < 5; i++) {
            const y = staffBottom - (i * staffLineSpacing);
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', '0');
            line.setAttribute('y1', y);
            line.setAttribute('x2', '800');
            line.setAttribute('y2', y);
            line.setAttribute('stroke', '#000');
            line.setAttribute('stroke-width', '2');
            staffGroup.appendChild(line);
        }
        testSvg.appendChild(staffGroup);

        // Draw bass clef using the SVG path
        const clefGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        clefGroup.setAttribute('class', 'bass-clef');
        
        const f3LineY = staffBottom - 3 * staffLineSpacing; // 4th line from bottom (y=90)
        const clefHeight = staffBottom - staffTop + (staffLineSpacing * 2);
        const svgHeight = 1052.4;
        const scale = clefHeight / svgHeight;
        const fIndicatorYInSvg = 451.25;
        const clefY = f3LineY - (fIndicatorYInSvg * scale);
        const clefX = 10;
        
        const bassClefPath = 'm190.85 451.25c11.661 14.719 32.323 24.491 55.844 24.491 36.401 0 65.889-23.372 65.889-52.214s-29.488-52.214-65.889-52.214c-20.314 4.1522-28.593 9.0007-33.143-2.9091 17.976-54.327 46.918-66.709 96.546-66.709 65.914 0 96.969 59.897 96.969 142.97-18.225 190.63-205.95 286.75-246.57 316.19 5.6938 13.103 5.3954 12.631 5.3954 12.009 189.78-86.203 330.69-204.43 330.69-320.74 0-92.419-58.579-175.59-187.72-172.8-77.575 0-170.32 86.203-118 171.93zm328.1-89.88c0 17.852 14.471 32.323 32.323 32.323s32.323-14.471 32.323-32.323-14.471-32.323-32.323-32.323-32.323 14.471-32.323 32.323zm0 136.75c0 17.852 14.471 32.323 32.323 32.323s32.323-14.471 32.323-32.323-14.471-32.323-32.323-32.323-32.323 14.471-32.323 32.323z';
        
        const clefPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        clefPath.setAttribute('d', bassClefPath);
        clefPath.setAttribute('stroke', '#000');
        clefPath.setAttribute('fill', '#000');
        clefPath.setAttribute('stroke-width', '2');
        clefPath.setAttribute('transform', `translate(${clefX - 190.85 * scale}, ${clefY}) scale(${scale})`);
        clefGroup.appendChild(clefPath);
        testSvg.appendChild(clefGroup);

        // Define notes for each line and space (from BOTTOM to TOP visually) for bass clef
        // Line 1 (bottom, y=150): G2 (Sol)
        // Space 1 (y=140): A2 (La)
        // Line 2 (y=130): B2 (Si)
        // Space 2 (y=120): C3 (Do)
        // Line 3 (middle, y=110): D3 (Re)
        // Space 3 (y=100): E3 (Mi)
        // Line 4 (y=90): F3 (Fa) ← Fourth line from bottom
        // Space 4 (y=80): G3 (Sol)
        // Line 5 (top, y=70): A3 (La)
        const testNotes = [
            { noteId: 'G2', name: 'Sol', y: staffBottom - 0 * staffLineSpacing, label: 'Line 1 (bottom): Sol (G2)' },
            { noteId: 'A2', name: 'La', y: staffBottom - 0.5 * staffLineSpacing, label: 'Space 1: La (A2)' },
            { noteId: 'B2', name: 'Si', y: staffBottom - 1 * staffLineSpacing, label: 'Line 2: Si (B2)' },
            { noteId: 'C3', name: 'Do', y: staffBottom - 1.5 * staffLineSpacing, label: 'Space 2: Do (C3)' },
            { noteId: 'D3', name: 'Re', y: staffBottom - 2 * staffLineSpacing, label: 'Line 3 (middle): Re (D3)' },
            { noteId: 'E3', name: 'Mi', y: staffBottom - 2.5 * staffLineSpacing, label: 'Space 3: Mi (E3)' },
            { noteId: 'F3', name: 'Fa', y: staffBottom - 3 * staffLineSpacing, label: 'Line 4: Fa (F3) ← Fourth from bottom' },
            { noteId: 'G3', name: 'Sol', y: staffBottom - 3.5 * staffLineSpacing, label: 'Space 4: Sol (G3)' },
            { noteId: 'A3', name: 'La', y: staffBottom - 4 * staffLineSpacing, label: 'Line 5 (top): La (A3)' }
        ];

        const notesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        notesGroup.setAttribute('class', 'test-notes');

        testNotes.forEach((testNote, index) => {
            const noteX = 150 + (index * 70); // Spread notes horizontally
            
            // Draw note head
            const noteHead = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
            noteHead.setAttribute('cx', noteX);
            noteHead.setAttribute('cy', testNote.y);
            noteHead.setAttribute('rx', '12');
            noteHead.setAttribute('ry', '8');
            noteHead.setAttribute('fill', '#000');
            notesGroup.appendChild(noteHead);

            // Draw stem
            const middleLineY = staffBottom - 2 * staffLineSpacing; // Line 3 at y=110
            const stemDirection = testNote.y >= middleLineY ? 1 : -1; // Up if at or below middle line
            const stemLength = 60;
            const stemX = noteX + 12;
            const stem = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            stem.setAttribute('x1', stemX);
            stem.setAttribute('y1', testNote.y);
            stem.setAttribute('x2', stemX);
            stem.setAttribute('y2', testNote.y - (stemLength * stemDirection));
            stem.setAttribute('stroke', '#000');
            stem.setAttribute('stroke-width', '2');
            notesGroup.appendChild(stem);

            // Draw label above/below note
            const labelY = testNote.y - (stemLength * stemDirection) - 10;
            const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            label.setAttribute('x', noteX);
            label.setAttribute('y', labelY);
            label.setAttribute('text-anchor', 'middle');
            label.setAttribute('font-size', '16');
            label.setAttribute('font-weight', 'bold');
            label.setAttribute('fill', '#667eea');
            label.setAttribute('font-family', 'Arial, sans-serif');
            label.textContent = testNote.name;
            notesGroup.appendChild(label);

            // Draw full label to the right with more space
            const fullLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            fullLabel.setAttribute('x', noteX + 35);
            fullLabel.setAttribute('y', testNote.y + 5);
            fullLabel.setAttribute('font-size', '14');
            fullLabel.setAttribute('fill', '#333');
            fullLabel.setAttribute('font-family', 'Arial, sans-serif');
            fullLabel.textContent = testNote.label;
            notesGroup.appendChild(fullLabel);
        });

        testSvg.appendChild(notesGroup);
        
        console.log('Bass test screen rendered');
        this.showScreen('bassTest');
    },

    startGame() {
        const profileData = Profiles.getCurrentProfileData();
        if (!profileData) {
            alert('Please select or create a profile first');
            this.showProfileScreen();
            return;
        }

        // Start analytics session
        const profileName = Storage.getCurrentProfile();
        if (profileName && typeof Analytics !== 'undefined') {
            Analytics.startSession(profileName);
        }

        GameLogic.init(profileData.level, profileData.noteStats || {});
        this.isAnswering = false;
        this.clearTimer();
        this.questionStartTime = null;
        this.startLevel();
    },

    startLevel() {
        const levelConfig = GameLogic.getCurrentLevelConfig();
        
        document.getElementById('current-level').textContent = GameLogic.currentLevel;
        document.getElementById('total-questions').textContent = levelConfig.questionsPerLevel;
        
        GameLogic.currentQuestion = 0;
        GameLogic.correctAnswers = 0;
        GameLogic.wrongAnswers = 0;
        
        // Track level start
        if (typeof Analytics !== 'undefined') {
            Analytics.trackLevelStart(GameLogic.currentLevel);
        }
        
        this.showScreen('game');
        this.nextQuestion();
    },

    nextQuestion() {
        if (!GameLogic.nextQuestion()) {
            this.completeLevel();
            return;
        }

        const levelConfig = GameLogic.getCurrentLevelConfig();
        
        document.getElementById('question-number').textContent = GameLogic.currentQuestion;
        
        const noteId = GameLogic.generateNextQuestion();
        NoteRenderer.renderNote(noteId);
        
        this.setupAnswerButtons();
        
        const feedbackEl = document.getElementById('feedback');
        feedbackEl.textContent = '';
        feedbackEl.className = 'feedback';
        
        // Track question start time for analytics
        this.questionStartTime = Date.now();
        
        this.startTimer(levelConfig.timeLimitSeconds);
        this.isAnswering = true;
    },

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

    handleAnswer(selectedNoteName) {
        if (!this.isAnswering) return;
        
        this.isAnswering = false;
        this.clearTimer();
        
        // Calculate time taken for analytics
        const timeTaken = this.questionStartTime ? (Date.now() - this.questionStartTime) / 1000 : 0;
        
        const result = GameLogic.checkAnswer(selectedNoteName);
        
        // Track question in analytics
        if (typeof Analytics !== 'undefined' && GameLogic.currentNoteId) {
            Analytics.trackQuestion(GameLogic.currentNoteId, result.isCorrect, timeTaken);
        }
        
        const feedbackEl = document.getElementById('feedback');
        const answerButtons = document.querySelectorAll('.answer-btn');
        
        answerButtons.forEach(btn => {
            btn.classList.remove('correct', 'wrong');
            if (btn.textContent === result.correctNoteName) {
                btn.classList.add('correct');
            }
            if (btn.textContent === selectedNoteName && !result.isCorrect) {
                btn.classList.add('wrong');
            }
        });
        
        if (result.isCorrect) {
            feedbackEl.textContent = '✓ Correct!';
            feedbackEl.className = 'feedback correct';
        } else {
            feedbackEl.textContent = `✗ Wrong! The correct answer is ${result.correctNoteName}`;
            feedbackEl.className = 'feedback wrong';
        }
        
        setTimeout(() => {
            this.nextQuestion();
        }, 1500);
    },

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

    updateTimerDisplay() {
        const timerEl = document.getElementById('timer');
        timerEl.textContent = Math.max(0, Math.ceil(this.timeRemaining));
    },

    clearTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },

    handleTimeout() {
        this.clearTimer();
        if (this.isAnswering) {
            // Calculate time taken (full time limit)
            const levelConfig = GameLogic.getCurrentLevelConfig();
            const timeTaken = levelConfig.timeLimitSeconds;
            
            // Timeout counts as wrong answer
            const correctNoteName = GameLogic.getCurrentNoteName();
            const result = GameLogic.checkAnswer(''); // Empty answer is wrong
            
            // Track timeout in analytics
            if (typeof Analytics !== 'undefined' && GameLogic.currentNoteId) {
                Analytics.trackQuestion(GameLogic.currentNoteId, false, timeTaken);
            }
            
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
            
            setTimeout(() => {
                this.nextQuestion();
            }, 2000);
        }
    },

    completeLevel() {
        this.clearTimer();
        this.isAnswering = false;
        
        const results = GameLogic.getLevelResults();
        
        // Track level completion in analytics
        if (typeof Analytics !== 'undefined') {
            Analytics.trackLevelComplete(results.level, results.passed);
        }
        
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
            
            if (GameLogic.advanceLevel()) {
                Profiles.updateProfileProgress(
                    GameLogic.currentLevel,
                    GameLogic.noteStats
                );
            } else {
                messageEl.textContent = `Congratulations! You've completed all levels! 🎊`;
                nextBtn.style.display = 'none';
            }
        } else {
            titleEl.textContent = 'Level Not Passed';
            messageEl.textContent = `You got ${results.percentage}% correct. You need ${Math.round(GameLogic.successThreshold * 100)}% to pass. Keep practicing!`;
            messageEl.className = 'message failure';
            nextBtn.style.display = 'none';
            retryBtn.style.display = 'inline-block';
            
            Profiles.updateProfileProgress(
                GameLogic.currentLevel,
                GameLogic.noteStats
            );
        }
        
        this.showScreen('levelComplete');
    },

    startNextLevel() {
        this.startLevel();
    },

    showAnalyticsScreen(selectedProfileName = null) {
        if (typeof Analytics === 'undefined') {
            alert('Analytics not available');
            return;
        }

        const content = document.getElementById('analytics-content');
        if (!content) {
            console.error('Analytics content container not found');
            return;
        }

        // Get all profiles for the selector
        const allProfiles = Storage.getAllProfileNames();
        const currentProfile = Storage.getCurrentProfile();
        const profileName = selectedProfileName || currentProfile || (allProfiles.length > 0 ? allProfiles[0] : 'Unknown Profile');

        const stats = Analytics.getStats(profileName);
        const problematicNotes = Analytics.getMostProblematicNotes(5, profileName);
        const sessionHistory = Analytics.getSessionHistory(10, profileName);

        let html = '<div style="text-align: left; max-width: 100%; margin: 0 auto; width: 100%; box-sizing: border-box;">';
        
        // Profile selector header
        html += `<div style="background: #667eea; color: white; padding: 15px; border-radius: 10px; margin-bottom: 20px; width: 100%; box-sizing: border-box;">`;
        html += `<div style="display: flex; align-items: center; justify-content: center; gap: 15px; flex-wrap: wrap; width: 100%;">`;
        html += `<h3 style="margin: 0; color: white; font-size: 1em;">Analytics for:</h3>`;
        html += `<select id="analytics-profile-selector" style="padding: 8px 12px; border-radius: 6px; border: 2px solid rgba(255,255,255,0.3); background: white; color: #667eea; font-size: 1em; font-weight: 600; cursor: pointer; min-width: 150px; max-width: 100%; width: auto; flex: 1; max-width: 300px; box-sizing: border-box;">`;
        allProfiles.forEach(profile => {
            const selected = profile === profileName ? 'selected' : '';
            html += `<option value="${this.escapeHtml(profile)}" ${selected}>${this.escapeHtml(profile)}</option>`;
        });
        html += `</select>`;
        html += `</div>`;
        html += '</div>';
        
        // Overall Statistics
        html += '<div style="background: #f5f5f5; padding: 20px; border-radius: 10px; margin-bottom: 20px; width: 100%; box-sizing: border-box; overflow-x: hidden;">';
        html += '<h3 style="margin-top: 0; color: #667eea;">Overall Statistics</h3>';
        html += '<div class="analytics-stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; width: 100%;">';
        html += `<div><strong>Total Sessions:</strong> ${stats.totalSessions}</div>`;
        html += `<div><strong>Total Play Time:</strong> ${this.formatTime(stats.totalPlayTime)}</div>`;
        html += `<div><strong>Total Questions:</strong> ${stats.totalQuestions}</div>`;
        html += `<div><strong>Correct Answers:</strong> ${stats.totalCorrect}</div>`;
        html += `<div><strong>Wrong Answers:</strong> ${stats.totalWrong}</div>`;
        html += `<div><strong>Overall Accuracy:</strong> ${stats.accuracy}</div>`;
        html += `<div><strong>Avg Session Time:</strong> ${this.formatTime(stats.averageSessionTime)}</div>`;
        if (stats.lastSessionDate) {
            html += `<div><strong>Last Session:</strong> ${new Date(stats.lastSessionDate).toLocaleString()}</div>`;
        }
        html += '</div></div>';

        // Most Problematic Notes
        if (problematicNotes.length > 0) {
            html += '<div style="background: #fff3cd; padding: 20px; border-radius: 10px; margin-bottom: 20px; border: 2px solid #ffc107; width: 100%; box-sizing: border-box; overflow-x: auto;">';
            html += '<h3 style="margin-top: 0; color: #856404;">Most Problematic Notes</h3>';
            html += '<div style="overflow-x: auto; -webkit-overflow-scrolling: touch; width: 100%;">';
            html += '<table style="width: 100%; border-collapse: collapse; min-width: 500px;">';
            html += '<tr style="background: #ffc107; color: #856404;"><th style="padding: 10px; text-align: left;">Note</th><th style="padding: 10px; text-align: left;">Accuracy</th><th style="padding: 10px; text-align: left;">Attempts</th><th style="padding: 10px; text-align: left;">Correct</th><th style="padding: 10px; text-align: left;">Wrong</th></tr>';
            problematicNotes.forEach(note => {
                const noteName = NoteRenderer.getNoteName(note.noteId) || note.noteId;
                html += `<tr style="border-bottom: 1px solid #ddd;">`;
                html += `<td style="padding: 8px;"><strong>${noteName} (${note.noteId})</strong></td>`;
                html += `<td style="padding: 8px;">${note.accuracy.toFixed(1)}%</td>`;
                html += `<td style="padding: 8px;">${note.attempts}</td>`;
                html += `<td style="padding: 8px; color: #51cf66;">${note.correct}</td>`;
                html += `<td style="padding: 8px; color: #ff6b6b;">${note.wrong}</td>`;
                html += `</tr>`;
            });
            html += '</table></div></div>';
        }

        // Session History
        if (sessionHistory.length > 0) {
            html += '<div style="background: #e7f3ff; padding: 20px; border-radius: 10px; margin-bottom: 20px; border: 2px solid #667eea; width: 100%; box-sizing: border-box; overflow-x: auto;">';
            html += '<h3 style="margin-top: 0; color: #667eea;">Recent Sessions</h3>';
            html += '<div style="overflow-x: auto; -webkit-overflow-scrolling: touch; width: 100%;">';
            html += '<table style="width: 100%; border-collapse: collapse; min-width: 500px;">';
            html += '<tr style="background: #667eea; color: white;"><th style="padding: 10px; text-align: left;">Date</th><th style="padding: 10px; text-align: left;">Duration</th><th style="padding: 10px; text-align: left;">Questions</th><th style="padding: 10px; text-align: left;">Accuracy</th><th style="padding: 10px; text-align: left;">Level</th></tr>';
            sessionHistory.forEach(session => {
                html += `<tr style="border-bottom: 1px solid #ddd;">`;
                html += `<td style="padding: 8px;">${new Date(session.date).toLocaleString()}</td>`;
                html += `<td style="padding: 8px;">${this.formatTime(session.duration)}</td>`;
                html += `<td style="padding: 8px;">${session.questions}</td>`;
                html += `<td style="padding: 8px;">${session.accuracy}</td>`;
                html += `<td style="padding: 8px;">${session.level || 'N/A'}</td>`;
                html += `</tr>`;
            });
            html += '</table></div></div>';
        } else {
            html += '<div style="background: #f5f5f5; padding: 20px; border-radius: 10px; text-align: center; color: #666; width: 100%; box-sizing: border-box;">';
            html += '<p>No session data yet. Start playing to see analytics!</p>';
            html += '</div>';
        }

        html += '</div>';
        content.innerHTML = html;
        
        // Add event listener for profile selector
        const profileSelector = document.getElementById('analytics-profile-selector');
        if (profileSelector) {
            profileSelector.addEventListener('change', (e) => {
                const selectedProfile = e.target.value;
                this.showAnalyticsScreen(selectedProfile);
            });
        }
        
        this.showScreen('analytics');
    },

    formatTime(seconds) {
        if (!seconds || seconds === 0) return '0s';
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // Audio Question Test: Play a note, user clicks on staff
    showAudioQuestionTest() {
        // Generate a random note
        const noteIds = Object.keys(NoteRenderer.noteDefinitions);
        const randomNoteId = noteIds[Math.floor(Math.random() * noteIds.length)];
        this.audioTestCurrentNote = randomNoteId;
        this.audioTestUserAnswer = null;

        const svg = document.getElementById('audio-question-staff-svg');
        if (!svg) {
            console.error('Audio question staff SVG not found');
            return;
        }

        // Initialize NoteRenderer for this SVG
        NoteRenderer.init(svg);
        NoteRenderer.drawStaff();
        NoteRenderer.drawTrebleClef();

        // Clear feedback
        const feedbackEl = document.getElementById('audio-question-feedback');
        if (feedbackEl) {
            feedbackEl.textContent = 'Tap anywhere to enable audio, then the note will play...';
            feedbackEl.style.color = '#667eea';
        }

        // Add click handler to staff
        svg.onclick = (e) => {
            this.handleAudioQuestionStaffClick(e, svg);
        };

        // Initialize and unlock audio context (required for mobile browsers, especially iOS)
        let audioUnlocked = false;
        let audioPlayTimeout = null;
        
        const unlockAudio = async (event) => {
            if (audioUnlocked) return;
            
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.audioContext.state === 'suspended') {
                try {
                    await this.audioContext.resume();
                    audioUnlocked = true;
                    
                    // Update feedback
                    if (feedbackEl) {
                        feedbackEl.textContent = 'Playing note...';
                        feedbackEl.style.color = '#667eea';
                    }
                    
                    // Clear any pending timeout
                    if (audioPlayTimeout) {
                        clearTimeout(audioPlayTimeout);
                    }
                    
                    // Play note immediately after unlock
                    setTimeout(() => {
                        this.playTestNote();
                    }, 100);
                    
                    // Remove unlock listeners
                    const screen = document.getElementById('audio-question-test-screen');
                    if (screen) {
                        screen.removeEventListener('touchstart', unlockAudio);
                        screen.removeEventListener('click', unlockAudio);
                        screen.style.cursor = 'default';
                    }
                } catch (e) {
                    console.error('Error resuming audio context:', e);
                    if (feedbackEl) {
                        feedbackEl.textContent = 'Error enabling audio. Please try tapping the screen.';
                        feedbackEl.style.color = '#ff6b6b';
                    }
                }
            } else {
                audioUnlocked = true;
                // Audio already unlocked, play after 1 second
                audioPlayTimeout = setTimeout(() => {
                    this.playTestNote();
                }, 1000);
            }
        };
        
        // Make the entire screen tappable to unlock audio (required for iOS)
        const screen = document.getElementById('audio-question-test-screen');
        if (screen) {
            screen.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
            screen.addEventListener('click', unlockAudio, { once: true });
        }
        
        // Also try to unlock immediately (works on some browsers, not iOS)
        // This will be a no-op if context is suspended, but will work if already active
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioContext.state === 'running') {
            audioUnlocked = true;
            audioPlayTimeout = setTimeout(() => {
                this.playTestNote();
            }, 1000);
        }

        this.showScreen('audioQuestionTest');
    },

    async playTestNote() {
        const noteDef = NoteRenderer.noteDefinitions[this.audioTestCurrentNote];
        const noteName = noteDef ? noteDef.name : this.audioTestCurrentNote;
        
        const feedbackEl = document.getElementById('audio-question-feedback');
        if (feedbackEl) {
            feedbackEl.textContent = `Playing: ${noteName} (${this.audioTestCurrentNote}) - Click on the staff where you think this note is`;
            feedbackEl.style.color = '#667eea';
        }

        // Play the actual note using Web Audio API
        await this.playNoteAudio(this.audioTestCurrentNote);
    },

    // Play a musical note using Web Audio API
    async playNoteAudio(noteId) {
        try {
            // Get frequency for the note
            const frequency = this.getNoteFrequency(noteId);
            if (!frequency) {
                console.error('Could not determine frequency for note:', noteId);
                return;
            }

            // Create audio context (reuse if exists, create new if not)
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }

            // Resume audio context if suspended (required by browsers, especially mobile)
            if (this.audioContext.state === 'suspended') {
                try {
                    await this.audioContext.resume();
                    // Wait a bit for context to fully resume
                    await new Promise(resolve => setTimeout(resolve, 50));
                } catch (e) {
                    console.error('Error resuming audio context:', e);
                    const feedbackEl = document.getElementById('audio-question-feedback');
                    if (feedbackEl) {
                        feedbackEl.textContent = 'Please tap the screen to enable audio';
                        feedbackEl.style.color = '#ff6b6b';
                    }
                    return;
                }
            }

            // Create oscillator
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            // Connect nodes
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            // Configure oscillator (sine wave for pure tone)
            oscillator.type = 'sine';
            oscillator.frequency.value = frequency;

            // Configure gain (volume envelope: fade in, play, fade out)
            // Increased volume to 0.5 for better audibility
            const now = this.audioContext.currentTime;
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(0.5, now + 0.05); // Fade in
            gainNode.gain.setValueAtTime(0.5, now + 0.8); // Hold for longer
            gainNode.gain.linearRampToValueAtTime(0, now + 1.2); // Fade out

            // Play the note for 1.2 seconds
            oscillator.start(now);
            oscillator.stop(now + 1.2);

            // Clean up after playing
            oscillator.onended = () => {
                oscillator.disconnect();
                gainNode.disconnect();
            };

        } catch (error) {
            console.error('Error playing note:', error);
            const feedbackEl = document.getElementById('audio-question-feedback');
            if (feedbackEl) {
                feedbackEl.textContent = `Error: Could not play audio. ${error.message}`;
                feedbackEl.style.color = '#ff6b6b';
            }
        }
    },

    // Get frequency in Hz for a note ID (e.g., 'C4', 'G4', etc.)
    getNoteFrequency(noteId) {
        // Note frequencies based on A4 = 440 Hz (standard tuning)
        // Formula: frequency = 440 * 2^((n - 9) / 12) where n is semitones from A4
        const noteFrequencies = {
            'C4': 261.63,  // Middle C
            'D4': 293.66,
            'E4': 329.63,
            'F4': 349.23,
            'G4': 392.00,
            'A4': 440.00,  // Standard tuning reference
            'B4': 493.88,
            'C5': 523.25,
            'D5': 587.33,
            'E5': 659.25,
            'F5': 698.46,
            'G5': 783.99
        };

        return noteFrequencies[noteId] || null;
    },

    handleAudioQuestionStaffClick(e, svg) {
        if (!this.audioTestCurrentNote) return;

        const rect = svg.getBoundingClientRect();
        const svgPoint = svg.createSVGPoint();
        svgPoint.x = e.clientX - rect.left;
        svgPoint.y = e.clientY - rect.top;

        // Convert click position to staff coordinates
        const viewBox = svg.viewBox.baseVal;
        const scaleX = viewBox.width / rect.width;
        const scaleY = viewBox.height / rect.height;
        const clickX = svgPoint.x * scaleX;
        const clickY = svgPoint.y * scaleY;

        // Find the closest note position
        const clickedNote = this.findNoteAtPosition(clickY);
        
        if (clickedNote) {
            this.audioTestUserAnswer = clickedNote.noteId;
            const isCorrect = clickedNote.noteId === this.audioTestCurrentNote;
            
            // Draw the clicked note
            NoteRenderer.drawStaff();
            NoteRenderer.drawTrebleClef();
            const noteDef = NoteRenderer.noteDefinitions[clickedNote.noteId];
            if (noteDef) {
                NoteRenderer.drawLedgerLines(noteDef.staffPosition);
                NoteRenderer.drawNote(noteDef);
            }

            // Show feedback
            const feedbackEl = document.getElementById('audio-question-feedback');
            if (feedbackEl) {
                const correctNoteName = NoteRenderer.getNoteName(this.audioTestCurrentNote);
                const userNoteName = NoteRenderer.getNoteName(clickedNote.noteId);
                
                if (isCorrect) {
                    feedbackEl.textContent = `✅ Correct! You clicked ${userNoteName} (${clickedNote.noteId})`;
                    feedbackEl.style.color = '#51cf66';
                } else {
                    feedbackEl.textContent = `❌ Wrong! You clicked ${userNoteName} (${clickedNote.noteId}), but the correct answer is ${correctNoteName} (${this.audioTestCurrentNote})`;
                    feedbackEl.style.color = '#ff6b6b';
                }
            }
        }
    },

    // Keyboard Question Test: Show note on keyboard, user marks it on staff
    showKeyboardQuestionTest() {
        // Generate a random note
        const noteIds = Object.keys(NoteRenderer.noteDefinitions);
        const randomNoteId = noteIds[Math.floor(Math.random() * noteIds.length)];
        this.keyboardTestCurrentNote = randomNoteId;
        this.keyboardTestUserAnswer = null;

        // Render keyboard with highlighted note
        this.renderKeyboard(this.keyboardTestCurrentNote);

        const svg = document.getElementById('keyboard-question-staff-svg');
        if (!svg) {
            console.error('Keyboard question staff SVG not found');
            return;
        }

        // Initialize NoteRenderer for this SVG
        NoteRenderer.init(svg);
        NoteRenderer.drawStaff();
        NoteRenderer.drawTrebleClef();

        // Clear feedback
        const feedbackEl = document.getElementById('keyboard-question-feedback');
        if (feedbackEl) {
            feedbackEl.textContent = 'Click on the staff to mark where this note should be placed';
            feedbackEl.style.color = '#667eea';
        }

        // Add click handler to staff
        svg.onclick = (e) => {
            this.handleKeyboardQuestionStaffClick(e, svg);
        };

        this.showScreen('keyboardQuestionTest');
    },

    renderKeyboard(highlightNoteId) {
        const keyboardContainer = document.getElementById('keyboard-display');
        if (!keyboardContainer) return;

        // Define keyboard layout (C4 to G5 range) - only natural notes that exist in the game
        const keys = [
            { noteId: 'C4', name: 'Do', isBlack: false, position: 0 },
            { noteId: 'D4', name: 'Re', isBlack: false, position: 1 },
            { noteId: 'E4', name: 'Mi', isBlack: false, position: 2 },
            { noteId: 'F4', name: 'Fa', isBlack: false, position: 3 },
            { noteId: 'G4', name: 'Sol', isBlack: false, position: 4 },
            { noteId: 'A4', name: 'La', isBlack: false, position: 5 },
            { noteId: 'B4', name: 'Si', isBlack: false, position: 6 },
            { noteId: 'C5', name: 'Do', isBlack: false, position: 7 },
            { noteId: 'D5', name: 'Re', isBlack: false, position: 8 },
            { noteId: 'E5', name: 'Mi', isBlack: false, position: 9 },
            { noteId: 'F5', name: 'Fa', isBlack: false, position: 10 },
            { noteId: 'G5', name: 'Sol', isBlack: false, position: 11 }
        ];

        let html = '<div class="keyboard-container" style="position: relative; display: inline-block; margin: 20px 0; max-width: 100%; overflow-x: auto;">';
        
        // Render white keys (all keys in our game are white/natural notes)
        keys.forEach((key, index) => {
            const isHighlighted = key.noteId === highlightNoteId;
            
            html += `<div class="piano-key" style="
                position: relative;
                display: inline-block;
                width: 45px;
                height: 180px;
                background: ${isHighlighted ? '#ffd700' : '#fff'};
                border: 3px solid ${isHighlighted ? '#ff6b6b' : '#333'};
                border-radius: 0 0 8px 8px;
                margin-left: ${index === 0 ? '0' : '-3px'};
                text-align: center;
                vertical-align: bottom;
                box-shadow: ${isHighlighted ? '0 0 15px rgba(255, 107, 107, 0.9)' : '0 3px 8px rgba(0,0,0,0.3)'};
                transition: all 0.2s;
            ">
                <div class="piano-key-name" style="position: absolute; bottom: 15px; width: 100%; font-size: 14px; font-weight: bold; color: ${isHighlighted ? '#ff6b6b' : '#333'};">
                    ${key.name}
                </div>
                <div class="piano-key-id" style="position: absolute; bottom: 35px; width: 100%; font-size: 11px; color: ${isHighlighted ? '#ff6b6b' : '#666'};">
                    ${key.noteId}
                </div>
            </div>`;
        });
        
        html += '</div>';

        keyboardContainer.innerHTML = html;
    },

    handleKeyboardQuestionStaffClick(e, svg) {
        if (!this.keyboardTestCurrentNote) return;

        const rect = svg.getBoundingClientRect();
        const svgPoint = svg.createSVGPoint();
        svgPoint.x = e.clientX - rect.left;
        svgPoint.y = e.clientY - rect.top;

        // Convert click position to staff coordinates
        const viewBox = svg.viewBox.baseVal;
        const scaleX = viewBox.width / rect.width;
        const scaleY = viewBox.height / rect.height;
        const clickY = svgPoint.y * scaleY;

        // Find the closest note position
        const clickedNote = this.findNoteAtPosition(clickY);
        
        if (clickedNote) {
            this.keyboardTestUserAnswer = clickedNote.noteId;
            const isCorrect = clickedNote.noteId === this.keyboardTestCurrentNote;
            
            // Draw the clicked note
            NoteRenderer.drawStaff();
            NoteRenderer.drawTrebleClef();
            const noteDef = NoteRenderer.noteDefinitions[clickedNote.noteId];
            if (noteDef) {
                NoteRenderer.drawLedgerLines(noteDef.staffPosition);
                NoteRenderer.drawNote(noteDef);
            }

            // Show feedback
            const feedbackEl = document.getElementById('keyboard-question-feedback');
            if (feedbackEl) {
                const correctNoteName = NoteRenderer.getNoteName(this.keyboardTestCurrentNote);
                const userNoteName = NoteRenderer.getNoteName(clickedNote.noteId);
                
                if (isCorrect) {
                    feedbackEl.textContent = `✅ Correct! You marked ${userNoteName} (${clickedNote.noteId})`;
                    feedbackEl.style.color = '#51cf66';
                } else {
                    feedbackEl.textContent = `❌ Wrong! You marked ${userNoteName} (${clickedNote.noteId}), but the correct answer is ${correctNoteName} (${this.keyboardTestCurrentNote})`;
                    feedbackEl.style.color = '#ff6b6b';
                }
            }
        }
    },

    // Helper: Find which note is at a given Y position on the staff
    findNoteAtPosition(clickY, useBassClef = false) {
        const staffBottom = NoteRenderer.staffBottom;
        const staffLineSpacing = NoteRenderer.staffLineSpacing;
        
        // Calculate staff position from Y coordinate
        const relativeY = staffBottom - clickY;
        const halfSpacing = staffLineSpacing / 2;
        const positionOffset = Math.round(relativeY / halfSpacing);
        
        // For treble clef: reference is E4 at position -5
        // For bass clef: reference is F3 at position 2 (second line from top)
        const referencePosition = useBassClef ? 2 : -5;
        const staffPosition = referencePosition + positionOffset;

        // Find the closest note definition
        let closestNote = null;
        let minDistance = Infinity;
        const noteDefs = useBassClef ? NoteRenderer.bassClefNoteDefinitions : NoteRenderer.noteDefinitions;

        Object.keys(noteDefs).forEach(noteId => {
            const noteDef = noteDefs[noteId];
            const distance = Math.abs(noteDef.staffPosition - staffPosition);
            if (distance < minDistance) {
                minDistance = distance;
                closestNote = { noteId, noteDef, distance };
            }
        });

        // Only return if we're close enough (within half a line spacing)
        if (closestNote && closestNote.distance <= 1) {
            return closestNote;
        }

        return null;
    },

    // Original Question Test: Show note on treble clef, user clicks button
    showOriginalQuestionTest() {
        // Generate a random note
        const noteIds = Object.keys(NoteRenderer.noteDefinitions);
        const randomNoteId = noteIds[Math.floor(Math.random() * noteIds.length)];
        this.originalTestCurrentNote = randomNoteId;

        const svg = document.getElementById('original-question-staff-svg');
        if (!svg) {
            console.error('Original question staff SVG not found');
            return;
        }

        // Initialize NoteRenderer for this SVG
        NoteRenderer.init(svg);
        NoteRenderer.renderNote(randomNoteId);

        // Setup answer buttons
        this.setupOriginalQuestionAnswerButtons();

        // Clear feedback
        const feedbackEl = document.getElementById('original-question-feedback');
        if (feedbackEl) {
            feedbackEl.textContent = '';
            feedbackEl.style.color = '';
        }

        this.showScreen('originalQuestionTest');
    },

    setupOriginalQuestionAnswerButtons() {
        const container = document.getElementById('original-question-answer-options');
        if (!container) return;

        container.innerHTML = '';

        // Get all solfège names
        const allNames = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
        const correctName = NoteRenderer.getNoteName(this.originalTestCurrentNote);

        // Shuffle the names
        const shuffledNames = [...allNames].sort(() => Math.random() - 0.5);

        shuffledNames.forEach(name => {
            const button = document.createElement('button');
            button.className = 'btn btn-primary';
            button.textContent = name;
            button.style.margin = '5px';
            button.style.padding = '15px 25px';
            button.style.fontSize = '18px';

            button.addEventListener('click', () => {
                const isCorrect = name === correctName;
                this.handleOriginalQuestionAnswer(name, isCorrect);
            });

            container.appendChild(button);
        });
    },

    handleOriginalQuestionAnswer(selectedName, isCorrect) {
        const feedbackEl = document.getElementById('original-question-feedback');
        if (!feedbackEl) return;

        // Disable all buttons
        const buttons = document.querySelectorAll('#original-question-answer-options button');
        buttons.forEach(btn => {
            btn.disabled = true;
            if (btn.textContent === selectedName) {
                btn.style.background = isCorrect ? '#51cf66' : '#ff6b6b';
            } else if (btn.textContent === NoteRenderer.getNoteName(this.originalTestCurrentNote)) {
                btn.style.background = '#51cf66';
            }
        });

        if (isCorrect) {
            feedbackEl.textContent = `✅ Correct! The note is ${selectedName} (${this.originalTestCurrentNote})`;
            feedbackEl.style.color = '#51cf66';
        } else {
            const correctName = NoteRenderer.getNoteName(this.originalTestCurrentNote);
            feedbackEl.textContent = `❌ Wrong! You selected ${selectedName}, but the correct answer is ${correctName} (${this.originalTestCurrentNote})`;
            feedbackEl.style.color = '#ff6b6b';
        }
    },

    // Bass Clef Question Test: Show note on bass clef, user clicks button
    showBassClefQuestionTest() {
        // Generate a random bass clef note
        const noteIds = Object.keys(NoteRenderer.bassClefNoteDefinitions);
        const randomNoteId = noteIds[Math.floor(Math.random() * noteIds.length)];
        this.bassClefTestCurrentNote = randomNoteId;

        const svg = document.getElementById('bass-clef-question-staff-svg');
        if (!svg) {
            console.error('Bass clef question staff SVG not found');
            return;
        }

        // Initialize NoteRenderer for this SVG
        NoteRenderer.init(svg);
        NoteRenderer.drawStaff();
        NoteRenderer.drawBassClef();
        const noteDef = NoteRenderer.bassClefNoteDefinitions[randomNoteId];
        NoteRenderer.drawLedgerLines(noteDef.staffPosition, true); // true = use bass clef
        NoteRenderer.drawNote(noteDef, true); // true = use bass clef

        // Setup answer buttons
        this.setupBassClefQuestionAnswerButtons();

        // Clear feedback
        const feedbackEl = document.getElementById('bass-clef-question-feedback');
        if (feedbackEl) {
            feedbackEl.textContent = '';
            feedbackEl.style.color = '';
        }

        this.showScreen('bassClefQuestionTest');
    },

    setupBassClefQuestionAnswerButtons() {
        const container = document.getElementById('bass-clef-question-answer-options');
        if (!container) return;

        container.innerHTML = '';

        // Get all solfège names
        const allNames = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
        const correctName = NoteRenderer.bassClefNoteDefinitions[this.bassClefTestCurrentNote].name;

        // Shuffle the names
        const shuffledNames = [...allNames].sort(() => Math.random() - 0.5);

        shuffledNames.forEach(name => {
            const button = document.createElement('button');
            button.className = 'btn btn-primary';
            button.textContent = name;
            button.style.margin = '5px';
            button.style.padding = '15px 25px';
            button.style.fontSize = '18px';

            button.addEventListener('click', () => {
                const isCorrect = name === correctName;
                this.handleBassClefQuestionAnswer(name, isCorrect);
            });

            container.appendChild(button);
        });
    },

    handleBassClefQuestionAnswer(selectedName, isCorrect) {
        const feedbackEl = document.getElementById('bass-clef-question-feedback');
        if (!feedbackEl) return;

        // Disable all buttons
        const buttons = document.querySelectorAll('#bass-clef-question-answer-options button');
        buttons.forEach(btn => {
            btn.disabled = true;
            if (btn.textContent === selectedName) {
                btn.style.background = isCorrect ? '#51cf66' : '#ff6b6b';
            } else if (btn.textContent === NoteRenderer.bassClefNoteDefinitions[this.bassClefTestCurrentNote].name) {
                btn.style.background = '#51cf66';
            }
        });

        if (isCorrect) {
            feedbackEl.textContent = `✅ Correct! The note is ${selectedName} (${this.bassClefTestCurrentNote})`;
            feedbackEl.style.color = '#51cf66';
        } else {
            const correctName = NoteRenderer.bassClefNoteDefinitions[this.bassClefTestCurrentNote].name;
            feedbackEl.textContent = `❌ Wrong! You selected ${selectedName}, but the correct answer is ${correctName} (${this.bassClefTestCurrentNote})`;
            feedbackEl.style.color = '#ff6b6b';
        }
    }
};

// Initialize app when DOM is ready
(function() {
    try {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function() {
                try {
                    App.init();
                } catch (error) {
                    console.error('Error initializing app:', error);
                    alert('Error loading game: ' + error.message + '\n\nPlease check the browser console for details.');
                }
            });
        } else {
            try {
                App.init();
            } catch (error) {
                console.error('Error initializing app:', error);
                alert('Error loading game: ' + error.message + '\n\nPlease check the browser console for details.');
            }
        }
    } catch (error) {
        console.error('Fatal error:', error);
        document.body.innerHTML = '<div style="padding: 40px; text-align: center;"><h1>Error Loading Game</h1><p>' + error.message + '</p><p>Please check the browser console (F12) for more details.</p></div>';
    }
})();

