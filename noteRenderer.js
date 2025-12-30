// SVG rendering for musical staff and notes

const NoteRenderer = {
    // Note definitions: C4 (Middle C) to G5
    // staffPosition: 0 = middle line (B4), positive = above, negative = below
    // Each position represents a half step
    noteDefinitions: {
        'C4': { name: 'C', octave: 4, staffPosition: -7 }, // Middle C (below staff)
        'D4': { name: 'D', octave: 4, staffPosition: -6 },
        'E4': { name: 'E', octave: 4, staffPosition: -5 },
        'F4': { name: 'F', octave: 4, staffPosition: -4 },
        'G4': { name: 'G', octave: 4, staffPosition: -3 },
        'A4': { name: 'A', octave: 4, staffPosition: -2 },
        'B4': { name: 'B', octave: 4, staffPosition: -1 },
        'C5': { name: 'C', octave: 5, staffPosition: 0 },  // Middle line
        'D5': { name: 'D', octave: 5, staffPosition: 1 },
        'E5': { name: 'E', octave: 5, staffPosition: 2 },
        'F5': { name: 'F', octave: 5, staffPosition: 3 },
        'G5': { name: 'G', octave: 5, staffPosition: 4 }
    },

    // SVG dimensions
    svgWidth: 400,
    svgHeight: 200,
    staffTop: 50,
    staffBottom: 150,
    staffCenter: 100,
    staffLineSpacing: 20,
    clefX: 30,
    noteX: 200,

    // Initialize the SVG
    init(svgElement) {
        this.svg = svgElement;
        this.svg.setAttribute('viewBox', `0 0 ${this.svgWidth} ${this.svgHeight}`);
        this.svg.innerHTML = '';
    },

    // Render the staff and a note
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
        
        // Draw staff lines
        this.drawStaff();
        
        // Draw treble clef
        this.drawTrebleClef();
        
        // Draw ledger lines if needed
        this.drawLedgerLines(noteDef.staffPosition);
        
        // Draw the note
        this.drawNote(noteDef);
    },

    // Draw the 5-line staff
    drawStaff() {
        const staffGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        staffGroup.setAttribute('class', 'staff-lines');
        
        for (let i = 0; i < 5; i++) {
            const y = this.staffTop + (i * this.staffLineSpacing);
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

    // Draw treble clef (simplified but recognizable version)
    drawTrebleClef() {
        const clefGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        clefGroup.setAttribute('class', 'treble-clef');
        
        const clefY = this.staffTop;
        const clefHeight = this.staffBottom - this.staffTop;
        const centerY = this.staffCenter;
        
        // More accurate treble clef path
        const pathData = `
            M ${this.clefX} ${centerY + 30}
            Q ${this.clefX - 5} ${centerY + 20} ${this.clefX} ${centerY + 10}
            Q ${this.clefX + 8} ${centerY - 5} ${this.clefX + 12} ${centerY - 20}
            Q ${this.clefX + 15} ${centerY - 35} ${this.clefX + 10} ${centerY - 40}
            Q ${this.clefX + 5} ${centerY - 45} ${this.clefX} ${centerY - 35}
            Q ${this.clefX - 3} ${centerY - 25} ${this.clefX} ${centerY - 15}
            Q ${this.clefX + 3} ${centerY - 5} ${this.clefX} ${centerY + 5}
            Q ${this.clefX - 3} ${centerY + 15} ${this.clefX} ${centerY + 25}
            Q ${this.clefX + 3} ${centerY + 35} ${this.clefX} ${centerY + 30}
        `;
        
        const clefPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        clefPath.setAttribute('d', pathData);
        clefPath.setAttribute('fill', 'none');
        clefPath.setAttribute('stroke', '#000');
        clefPath.setAttribute('stroke-width', '3');
        clefPath.setAttribute('stroke-linecap', 'round');
        clefPath.setAttribute('stroke-linejoin', 'round');
        
        clefGroup.appendChild(clefPath);
        
        // Add a small circle for the G note indicator (G4 is on the second line from bottom)
        const gIndicator = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        gIndicator.setAttribute('cx', this.clefX + 8);
        gIndicator.setAttribute('cy', this.staffTop + this.staffLineSpacing * 3); // G4 line
        gIndicator.setAttribute('r', '2');
        gIndicator.setAttribute('fill', '#000');
        clefGroup.appendChild(gIndicator);
        
        this.svg.appendChild(clefGroup);
    },

    // Draw ledger lines if note is outside the staff
    drawLedgerLines(staffPosition) {
        const staffCenterY = this.staffCenter;
        const lineSpacing = this.staffLineSpacing;
        const noteY = staffCenterY - (staffPosition * lineSpacing / 2);
        
        // Determine if we need ledger lines
        const topStaffLine = this.staffTop;
        const bottomStaffLine = this.staffBottom;
        
        const ledgerGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        ledgerGroup.setAttribute('class', 'ledger-lines');
        
        // Ledger lines above staff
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
        
        // Ledger lines below staff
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

    // Draw the note
    drawNote(noteDef) {
        const noteGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        noteGroup.setAttribute('class', 'note');
        
        const staffCenterY = this.staffCenter;
        const lineSpacing = this.staffLineSpacing;
        const noteY = staffCenterY - (noteDef.staffPosition * lineSpacing / 2);
        
        // Draw note head (oval)
        const noteHead = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        noteHead.setAttribute('cx', this.noteX);
        noteHead.setAttribute('cy', noteY);
        noteHead.setAttribute('rx', '12');
        noteHead.setAttribute('ry', '8');
        noteHead.setAttribute('fill', '#000');
        noteGroup.appendChild(noteHead);
        
        // Draw stem (upward for notes below middle line, downward for notes above)
        const stemDirection = noteY <= staffCenterY ? 1 : -1; // 1 = up, -1 = down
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

    // Get all available note IDs
    getAllNoteIds() {
        return Object.keys(this.noteDefinitions);
    },

    // Get note name for display (e.g., "C", "D", "E")
    getNoteName(noteId) {
        const noteDef = this.noteDefinitions[noteId];
        return noteDef ? noteDef.name : null;
    }
};

export default NoteRenderer;

