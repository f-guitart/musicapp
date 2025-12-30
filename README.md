# Musical Notes Game

A browser-based educational game designed for children to learn musical notes on the treble clef (G clef) with adaptive difficulty and multiple player profiles.

## Features

* **10 Difficulty Levels**: Each level has decreasing time limits (10s → 3s)
* **Adaptive Question Selection**: Notes you struggle with appear more frequently
* **Multiple Player Profiles**: Create and manage separate profiles for different players
* **Progress Tracking**: Automatic saving of progress and statistics
* **Child-Friendly UI**: Large buttons, clear feedback, and encouraging messages
* **Visual Staff Rendering**: SVG-based treble clef staff with accurate note placement
* **Fully Static**: No backend required - works entirely in the browser

## How It Works

### Levels

* **Level 1**: 10 seconds per question
* **Level 2**: 9 seconds per question
* **Level 3**: 8 seconds per question
* **Level 4**: 7 seconds per question
* **Level 5**: 6 seconds per question
* **Level 6**: 5 seconds per question
* **Level 7**: 4 seconds per question
* **Level 8**: 3.5 seconds per question
* **Level 9**: 3 seconds per question
* **Level 10**: 3 seconds per question

Each level has 10 questions. You need to answer 80% correctly to unlock the next level.

### Note Range

The game covers notes from **Middle C (C4)** to **High G (G5)** on the treble clef:
- C4, D4, E4, F4, G4, A4, B4
- C5, D5, E5, F5, G5

### Adaptive Difficulty

The game tracks your performance for each note (e.g., "C4", "E5"). Notes you get wrong more often will appear more frequently in future questions, especially at higher levels. This helps you practice the ones you need to work on most.

### Data Storage

All data is stored locally in your browser using LocalStorage:

* Player profiles
* Current level for each profile
* Statistics for each note (correct/wrong counts)
* Last played timestamp

## Getting Started

### Local Development

1. Clone or download this repository
2. Open `index.html` in a web browser
3. No build process or server required!

### File Structure

```
musicapp/
├── index.html         # Main HTML file
├── style.css          # Styling
├── main.js            # Game flow and UI
├── gameLogic.js       # Game mechanics and adaptive difficulty
├── noteRenderer.js    # SVG rendering of staff and notes
├── profiles.js        # Profile management
├── storage.js         # LocalStorage handling
└── README.md          # This file
```

## Deployment to GitHub Pages

1. Create a new repository on GitHub
2. Push all files to the repository
3. Go to repository Settings → Pages
4. Select the branch (usually `main` or `master`)
5. Select the folder (usually `/root`)
6. Click Save
7. Your game will be available at `https://[username].github.io/[repository-name]`

### Alternative: Using a `/docs` folder

If you prefer to use a `/docs` folder:

1. Create a `docs` folder in your repository
2. Move all files into the `docs` folder
3. In GitHub Pages settings, select `/docs` as the source

## Game Flow

1. **Menu**: Start screen with "Start Game" button
2. **Profile Selection**: Create a new profile or select an existing one
3. **Game Play**:  
   * A musical note appears on a treble clef staff  
   * Click the correct note name (A, B, C, D, E, F, G)  
   * Get immediate feedback on each answer  
   * Progress through questions in the level
4. **Level Complete**:  
   * See your results  
   * If you passed (≥80%), unlock the next level  
   * If you didn't pass, try again to improve

## Customization

### Adjusting Success Threshold

In `gameLogic.js`, modify the `successThreshold` value:

```javascript
successThreshold: 0.8, // Change to 0.7 for 70%, 0.9 for 90%, etc.
```

### Adjusting Time Limits

In `gameLogic.js`, modify the `levels` array:

```javascript
levels: [
  { level: 1, timeLimitSeconds: 10, questionsPerLevel: 10 },
  // ... modify timeLimitSeconds for each level
]
```

### Adjusting Questions Per Level

In the same `levels` array, modify `questionsPerLevel`:

```javascript
{ level: 1, timeLimitSeconds: 10, questionsPerLevel: 15 }, // 15 questions instead of 10
```

### Adjusting Note Range

In `noteRenderer.js`, modify the `noteDefinitions` object to add or remove notes:

```javascript
noteDefinitions: {
    'C4': { name: 'C', octave: 4, staffPosition: -7 },
    // Add more notes or remove existing ones
}
```

### Adjusting Adaptive Difficulty

In `gameLogic.js`, modify the `baseDifficultyFactor`:

```javascript
baseDifficultyFactor: 0.5, // Increase for more emphasis on mistakes
```

## Browser Compatibility

Works in all modern browsers that support:

* ES6 JavaScript (modules)
* LocalStorage API
* SVG rendering
* CSS3 (flexbox, gradients)

Tested in:

* Chrome/Edge (latest)
* Firefox (latest)
* Safari (latest)

## License

Free to use and modify for personal or educational purposes.

## Credits

Created as a static web application for practicing musical note reading with adaptive learning. Inspired by the multiplication game structure.

