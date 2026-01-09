# ⚽ Football Rotation Manager

A **fair play time distribution system** for recreational football (futsal) games. This web application helps manage player rotations to ensure everyone gets equal playing time during matches.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Sample Input](#sample-input)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Data Models](#data-models)
- [Key Components](#key-components)
- [Game Flow](#game-flow)
- [Rotation Algorithm](#rotation-algorithm)
- [Known Edge Cases](#known-edge-cases)
- [Development](#development)

---

## Overview

This application solves the common problem of managing player rotations in recreational football games where there are more players than positions. It ensures:

- **Fair distribution** of play time across all players
- **Balanced teams** (5v5 format: 1 keeper + 4 outfield players per team)
- **Player tracking** for injuries, temporary substitutions, and cooldown periods
- **Persistent state** so games can be resumed after page refresh

### Game Format
- **Team Size**: 5 players each (1 goalkeeper + 4 outfield)
- **Minimum Players**: 11 (allows for 1 reserve minimum)
- **Recommended**: 13-17 players for optimal rotation

---

## Features

### Core Features
- ✅ **Player Management**: Add players with modern tag-based input
- ✅ **Keeper Selection**: Choose designated goalkeepers for each team
- ✅ **Automatic Rotation**: Fair rotation based on play count
- ✅ **Play Statistics**: Track how many rounds each player has played

### Incident Handling
- 🚑 **Injury Reporting**: Mark players as injured/sick
- ⚡ **Temp Substitutes**: Bring in reserves mid-round without affecting stats
- 💚 **Player Recovery**: Mark injured players as healthy again

### Player Management (Mid-Game)
- ➕ **Add Player**: Add late arrivals directly to reserves
- ➖ **Remove Player**: Remove players who leave early (from reserves only)

### UX Features
- 🔴 **Destructive Action Confirmation**: Reset game requires explicit confirmation
- 💾 **Persistent State**: Game saves to localStorage automatically
- 📱 **Responsive Design**: Works on mobile and desktop

---

## Sample Input

### 15 Players (Recommended)
Copy and paste this comma-separated list into the player input field:

```
ahmad, aufa, fajar-xp, fajar-gold, daffa-nmax, daffa-mid, dzaki, jalil, bilal, jaka, gilang, tm, adi, arman, aben
```

This will create:
- **Team A**: 1 keeper + 4 players = 5
- **Team B**: 1 keeper + 4 players = 5
- **Reserves**: 5 players

### Other Examples

**11 Players (Minimum)**:
```
player1, player2, player3, player4, player5, player6, player7, player8, player9, player10, player11
```

**17 Players (Large Group)**:
```
ahmad, aufa, fajar, daffa, dzaki, jalil, bilal, jaka, gilang, tm, adi, arman, aben, budi, rudi, sandi, anton
```

---

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 15.x | React framework with App Router |
| **React** | 19.x | UI library |
| **TypeScript** | 5.x | Type safety |
| **Tailwind CSS** | 3.4.x | Utility-first CSS styling |
| **shadcn/ui** | - | UI component patterns (Button, Card, Dialog) |
| **Lucide React** | 0.469.x | Icons |
| **localStorage** | - | State persistence |

> **Note**: This project follows **shadcn/ui** component patterns. The UI components in `/components/ui/` (Button, Card, Dialog) are styled following shadcn conventions with Tailwind CSS.

---

## Project Structure

```
football-web/
├── app/
│   ├── page.tsx           # Main page component (state management)
│   ├── layout.tsx         # Root layout
│   └── globals.css        # Global styles
│
├── components/
│   ├── SetupForm.tsx      # Player input & keeper selection
│   ├── GameView.tsx       # Main game view with all actions
│   └── ui/
│       ├── Button.tsx     # Reusable button component
│       ├── Card.tsx       # Card container component
│       └── Dialog.tsx     # Modal dialogs (normal + destructive)
│
├── lib/
│   ├── types.ts           # TypeScript interfaces
│   └── utils.ts           # Utility functions (cn helper)
│
└── package.json
```

---

## Data Models

### Player
```typescript
interface Player {
  id: string;                              // Unique identifier
  name: string;                            // Display name
  isKeeper: boolean;                       // Is designated goalkeeper
  keeperFor: 'teamA' | 'teamB' | null;    // Which team's keeper
  playCount: number;                       // Total rounds played
  currentStatus: 'teamA' | 'teamB' | 'reserve';  // Current position
  roundsSinceReserve: number;             // Cooldown counter (0 = just came off)
  isTempSubstitute: boolean;              // Mid-round sub flag
  isInjured: boolean;                     // Injury/sickness flag
}
```

### Team
```typescript
interface Team {
  name: 'A' | 'B';           // Team identifier
  keeper: Player | null;     // Goalkeeper reference
  players: Player[];         // Array of 4 outfield players
}
```

### Session
```typescript
interface Session {
  currentRound: number;              // Current round (starts at 1)
  players: Player[];                 // Master list of all players
  teamA: Team;                       // Team A data
  teamB: Team;                       // Team B data
  reserves: Player[];                // Players waiting to play
  nextTeamForExtraReserve: 'A' | 'B'; // Alternates for odd reserve counts
  rotationHistory: RotationEvent[];  // Event log
}
```

### RotationEvent
```typescript
interface RotationEvent {
  round: number;
  type: 'rotation' | 'keeper_switch' | 'incident' | 'recovery' | 'player_added' | 'player_removed';
  [key: string]: any;  // Additional event-specific data
}
```

---

## Key Components

### `app/page.tsx` - Main Page
- **State Management**: Manages `session` state
- **Persistence**: Saves/loads from localStorage
- **Routing**: Shows `SetupForm` or `GameView` based on session state

### `SetupForm.tsx` - Game Setup
**Step 1: Add Players**
- Tag-based input (modern chip UI)
- Supports: Enter, comma, paste bulk
- Validates minimum 11 players

**Step 2: Select Keepers**
- Dropdown for Team A keeper
- Dropdown for Team B keeper
- Prevents selecting same player twice

**Output**: Creates `Session` with shuffled teams

### `GameView.tsx` - Main Game Interface
**Displays**:
- Current round number
- Team A/B rosters with play counts
- Reserve list with wait times
- Player statistics table

**Actions**:
| Action | Handler | Description |
|--------|---------|-------------|
| Report Incident | `handleIncident()` | Mark player injured, sub from reserves |
| Player Recovery | `handleRecovery()` | Mark injured player as healthy |
| Switch Keeper | `handleKeeperSwitch()` | Change team's goalkeeper |
| Add Player | `handleAddPlayer()` | Add new player to reserves |
| Remove Player | `handleRemovePlayer()` | Remove reserve player |
| End Round | `handleEndRound()` | Rotate players based on play count |
| Reset Game | via `onReset` | Clear all data (with confirmation) |

---

## Game Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        SETUP PHASE                               │
├─────────────────────────────────────────────────────────────────┤
│  1. Enter player names (min 11)                                 │
│  2. Select Team A goalkeeper                                    │
│  3. Select Team B goalkeeper                                    │
│  4. Click "Start Game"                                          │
│     → System randomly assigns 4 players to each team            │
│     → Remaining players go to reserves                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                        GAME LOOP                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ ROUND N                                                   │   │
│  │                                                           │   │
│  │  • Team A (5) vs Team B (5) play                         │   │
│  │  • Optional: Report Incident (injury)                    │   │
│  │  • Optional: Switch Keeper                               │   │
│  │  • Optional: Add/Remove Players                          │   │
│  │                                                           │   │
│  │  End Round → Players rotate based on play count          │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              ↓                                   │
│                      Repeat until done                           │
│                              ↓                                   │
│                      Reset Game → Back to Setup                  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Rotation Algorithm

### End Round Logic (`handleEndRound`)

1. **Calculate reserve distribution**
   ```
   If reserves = odd:
     Team A gets ceil(reserves/2) OR floor(reserves/2)
     (alternates each round via nextTeamForExtraReserve)
   If reserves = even:
     Each team gets reserves/2
   ```

2. **Select players to rotate OUT**
   - From each team, select N players (N = reserves coming in)
   - Selection priority: highest `playCount` first
   - Exclude: keepers

3. **Select reserves to rotate IN**
   - From reserves, select players with lowest `playCount`
   - Must have `roundsSinceReserve >= 1` (cooldown check)
   - Exclude: injured players

4. **Execute rotation**
   - Old players → reserves (reset `roundsSinceReserve = 0`)
   - Reserves → teams (clear `isTempSubstitute` flag)
   
5. **Update counters**
   - Increment `playCount` for all active players
   - Increment `roundsSinceReserve` for all reserves

### Cooldown System
- When a player leaves the field, their `roundsSinceReserve = 0`
- They cannot re-enter until `roundsSinceReserve >= 1`
- This prevents the same players constantly rotating

### Incident Handling
When a player gets injured mid-round:
1. Player marked `isInjured = true`
2. Substitute from reserves marked `isTempSubstitute = true`
3. Substitute replaces injured player's position
4. Injured player moves to reserves
5. Temp substitute doesn't increment `playCount` until next round

---

## Known Edge Cases

### 1. Odd Number of Reserves
- System alternates which team gets the extra player
- Tracked via `nextTeamForExtraReserve`

### 2. All Reserves on Cooldown
- User is prompted to skip rotation or override cooldown
- Skip: Just increment round and wait times
- Override: Allow players with `roundsSinceReserve = 0`

### 3. Team Imbalance After Incident
- Validation runs after each rotation
- Auto-fills teams from reserves if imbalanced
- Logs warning to console

### 4. Removing Active Players
- Only reserve players can be removed
- Active players must be rotated to reserves first

### 5. Duplicate Player Names
- Setup form prevents duplicates (case-insensitive check)

---

## Development

### Prerequisites
- Node.js 18+
- npm or pnpm

### Quick Start
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

### Scripts
| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

### State Persistence
- Game state is stored in `localStorage` under key `football-rotation-session`
- To manually reset: Open DevTools → Application → localStorage → Delete key
- Or click "Reset Game" button in the app

---

## License

MIT License - Feel free to use and modify for your recreational games!
