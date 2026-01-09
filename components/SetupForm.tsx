import { useState, KeyboardEvent } from 'react';
import type { Session, Player } from '@/lib/types';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { X, Plus } from 'lucide-react';

interface SetupFormProps {
  onSessionCreate: (session: Session) => void;
}

export function SetupForm({ onSessionCreate }: SetupFormProps) {
  const [step, setStep] = useState(1);
  const [players, setPlayers] = useState<Player[]>([]);
  const [keeper1, setKeeper1] = useState('');
  const [keeper2, setKeeper2] = useState('');
  const [inputValue, setInputValue] = useState('');

  const addPlayer = (name: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    // Check for duplicate
    if (players.some(p => p.name.toLowerCase() === trimmedName.toLowerCase())) {
      return;
    }

    const newPlayer: Player = {
      id: Math.random().toString(36).substr(2, 9),
      name: trimmedName,
      isKeeper: false,
      keeperFor: null,
      playCount: 0,
      currentStatus: 'reserve' as const,
      roundsSinceReserve: 1,
      isTempSubstitute: false,
      isInjured: false,
    };

    setPlayers(prev => [...prev, newPlayer]);
    setInputValue('');
  };

  const removePlayer = (id: string) => {
    setPlayers(prev => prev.filter(p => p.id !== id));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addPlayer(inputValue);
    } else if (e.key === 'Backspace' && inputValue === '' && players.length > 0) {
      // Remove last player when backspace on empty input
      setPlayers(prev => prev.slice(0, -1));
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    const names = pastedText.split(/[,\n]/).map(n => n.trim()).filter(n => n);
    names.forEach(name => addPlayer(name));
  };

  const handlePlayerNamesSubmit = () => {
    if (players.length < 11) {
      alert('Need at least 11 players');
      return;
    }
    setStep(2);
  };

  const handleKeepersSubmit = () => {
    if (!keeper1 || !keeper2 || keeper1 === keeper2) {
      alert('Select 2 different keepers');
      return;
    }

    // Create a deep copy of players
    const sessionPlayers = JSON.parse(JSON.stringify(players)) as Player[];

    const keeper1Player = sessionPlayers.find(p => p.name === keeper1)!;
    const keeper2Player = sessionPlayers.find(p => p.name === keeper2)!;

    keeper1Player.isKeeper = true;
    keeper1Player.keeperFor = 'teamA';
    keeper1Player.currentStatus = 'teamA';
    keeper1Player.playCount = 1;

    keeper2Player.isKeeper = true;
    keeper2Player.keeperFor = 'teamB';
    keeper2Player.currentStatus = 'teamB';
    keeper2Player.playCount = 1;

    const nonKeepers = sessionPlayers.filter(p => !p.isKeeper);
    const shuffled = [...nonKeepers].sort(() => Math.random() - 0.5);

    const teamAPlayers = shuffled.slice(0, 4);
    teamAPlayers.forEach(p => {
      p.currentStatus = 'teamA';
      p.playCount = 1;
    });

    const teamBPlayers = shuffled.slice(4, 8);
    teamBPlayers.forEach(p => {
      p.currentStatus = 'teamB';
      p.playCount = 1;
    });

    const reserves = shuffled.slice(8);

    const session: Session = {
      currentRound: 1,
      players: sessionPlayers,
      teamA: {
        name: 'A',
        keeper: keeper1Player,
        players: teamAPlayers,
      },
      teamB: {
        name: 'B',
        keeper: keeper2Player,
        players: teamBPlayers,
      },
      reserves,
      nextTeamForExtraReserve: 'A',
      rotationHistory: [],
    };

    onSessionCreate(session);
  };

  return (
    <Card className="p-8">
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Step 1: Add Players</h2>
          <p className="text-gray-600">Add player names (minimum 11 players). Press Enter or comma to add each player.</p>

          {/* Tags Container */}
          <div className="border rounded-lg p-3 min-h-[120px] bg-gray-50 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all">
            <div className="flex flex-wrap gap-2 mb-2">
              {players.map((player, index) => (
                <div
                  key={player.id}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full text-sm font-medium shadow-sm hover:from-blue-600 hover:to-blue-700 transition-all group"
                >
                  <span className="text-blue-200 text-xs mr-1">{index + 1}</span>
                  <span>{player.name}</span>
                  <button
                    onClick={() => removePlayer(player.id)}
                    className="ml-1 p-0.5 rounded-full hover:bg-white/20 transition-colors"
                    title="Remove player"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* Input field inline with tags */}
              <input
                type="text"
                className="flex-1 min-w-[150px] bg-transparent outline-none text-sm py-1.5"
                placeholder={players.length === 0 ? "Type a name and press Enter..." : "Add more players..."}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                onBlur={() => {
                  if (inputValue.trim()) addPlayer(inputValue);
                }}
              />
            </div>
          </div>

          {/* Quick add button */}
          {inputValue.trim() && (
            <Button
              variant="outline"
              onClick={() => addPlayer(inputValue)}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add "{inputValue.trim()}"
            </Button>
          )}

          {/* Player count indicator */}
          <div className={`flex items-center gap-2 text-sm ${players.length >= 11 ? 'text-green-600' : 'text-gray-500'}`}>
            <div className={`w-2 h-2 rounded-full ${players.length >= 11 ? 'bg-green-500' : 'bg-gray-300'}`} />
            {players.length} / 11 minimum players
            {players.length >= 11 && ' ✓'}
          </div>

          {/* Tips */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
            <strong>💡 Tips:</strong>
            <ul className="mt-1 ml-4 list-disc space-y-1">
              <li>Press <kbd className="px-1.5 py-0.5 bg-blue-100 rounded text-xs">Enter</kbd> or <kbd className="px-1.5 py-0.5 bg-blue-100 rounded text-xs">,</kbd> to add a player</li>
              <li>Paste a comma-separated list to add multiple players at once</li>
              <li>Click the × on any tag to remove a player</li>
            </ul>
          </div>

          <Button
            onClick={handlePlayerNamesSubmit}
            disabled={players.length < 11}
            className={players.length < 11 ? 'opacity-50 cursor-not-allowed' : ''}
          >
            Next →
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Step 2: Select Keepers</h2>
          <p className="text-gray-600">Choose one goalkeeper for each team from your {players.length} players.</p>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <label className="block text-sm font-medium mb-2 text-green-800">🧤 Team A Keeper</label>
              <select
                className="w-full p-2 border border-green-300 rounded-lg bg-white"
                value={keeper1}
                onChange={(e) => setKeeper1(e.target.value)}
              >
                <option value="">Select keeper...</option>
                {players.filter(p => p.name !== keeper2).map(p => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <label className="block text-sm font-medium mb-2 text-blue-800">🧤 Team B Keeper</label>
              <select
                className="w-full p-2 border border-blue-300 rounded-lg bg-white"
                value={keeper2}
                onChange={(e) => setKeeper2(e.target.value)}
              >
                <option value="">Select keeper...</option>
                {players.filter(p => p.name !== keeper1).map(p => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Preview */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-2">Game Preview</h4>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="text-center p-2 bg-green-100 rounded">
                <div className="font-semibold">Team A</div>
                <div>5 players</div>
              </div>
              <div className="text-center p-2 bg-blue-100 rounded">
                <div className="font-semibold">Team B</div>
                <div>5 players</div>
              </div>
              <div className="text-center p-2 bg-gray-200 rounded">
                <div className="font-semibold">Reserves</div>
                <div>{players.length - 10} players</div>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(1)}>← Back</Button>
            <Button
              onClick={handleKeepersSubmit}
              disabled={!keeper1 || !keeper2 || keeper1 === keeper2}
              className={(!keeper1 || !keeper2 || keeper1 === keeper2) ? 'opacity-50 cursor-not-allowed' : ''}
            >
              🚀 Start Game
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
