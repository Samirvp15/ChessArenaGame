# Chess Arena

A modern, responsive chess game built with React, TypeScript, and Tailwind CSS. Play against a computer opponent with adjustable difficulty levels or challenge a friend in local 1v1 mode.

<img width="1873" height="888" alt="image" src="https://github.com/user-attachments/assets/16e40414-af5a-4932-bae9-bf7ed343fe0c" />

## Features

- **Interactive Chessboard** – Drag-and-drop piece movement with visual feedback
- **Computer AI** – Three difficulty levels:
  - Easy: Random moves for casual play
  - Medium: Greedy capture strategy with tactical awareness
  - Hard: Minimax algorithm (depth 3) with positional evaluation
- **Local Multiplayer** – Play against another human on the same device
- **Game States** – Full support for checkmate, stalemate, draw conditions, and insufficient material
- **Move History** – Track all moves with algebraic notation
- **Captured Pieces Display** – Visual list of captured pieces for each side
- **Board Flip** – View the board from either white or black perspective
- **Responsive Design** – Works seamlessly on desktop, tablet, and mobile devices
- **Animations** – Smooth piece movements, check/capture highlights, and victory effects

## Tech Stack

- **React 19** – UI framework
- **TypeScript** – Type safety
- **Vite** – Build tool and dev server
- **Tailwind CSS** – Styling
- **Framer Motion** – Animations
- **chess.js** – Chess logic and validation
- **react-chessboard** – Chessboard UI component
- **Lucide React** – Icons

## Getting Started

### Prerequisites

- Node.js 18+ and npm/pnpm

### Installation

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build

# Preview the production build
npm run preview
```

The development server will typically run at `http://localhost:5173`.

## Project Structure

```
ChessGame/
├── src/
│   ├── ChessGame.tsx       # Main game component with AI logic
│   ├── App.tsx             # App entry point
│   ├── main.tsx            # React DOM render
│   ├── index.css           # Global styles
│   └── utils/
│       └── cn.ts           # Utility functions
├── index.html              # HTML entry point
├── vite.config.ts          # Vite configuration
├── tsconfig.json           # TypeScript configuration
├── package.json            # Project dependencies
├── ChessLogo.png           # App logo
├── favicon.svg             # Favicon
└── .gitignore              # Git ignore rules
```

## How to Play

1. **Select Opponent** – Choose between "Computer" or "Local 1v1"
2. **Set Difficulty** (if playing computer) – Easy, Medium, or Hard
3. **Make Moves** – Click a piece to select it, then click a destination square. Drag-and-drop is also supported.
4. **Right-Click** – Annotate squares with color highlights
5. **Flip Board** – Switch perspective at any time
6. **New Game** – Reset the board for a fresh match

## Game Rules

The game follows standard chess rules:
- Pieces move according to their type
- Castling, en passant, and pawn promotion are supported
- Check and checkmate detection
- Game ends on checkmate, stalemate, draw, repetition, or insufficient material

## AI Strategy

**Easy Mode** – Selects random legal moves  
**Medium Mode** – Evaluates captures and promotions, favoring more advantageous moves  
**Hard Mode** – Uses minimax algorithm with alpha-beta pruning to evaluate positions 3 moves ahead, considering both piece values and positional tables

## License

MIT

## Contributing

Contributions welcome! Feel free to open issues or submit pull requests.
