import { useState } from 'react';
import type { Session, Player } from '@/lib/types';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Dialog, ConfirmDialog } from './ui/Dialog';
import { AlertCircle, Users, RefreshCw, Repeat, Heart, UserPlus, UserMinus, X } from 'lucide-react';

interface GameViewProps {
  session: Session;
  onSessionUpdate: (session: Session) => void;
  onReset: () => void;
}

export function GameView({ session, onSessionUpdate, onReset }: GameViewProps) {
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [showKeeperSwitch, setShowKeeperSwitch] = useState(false);
  const [showEndRoundConfirm, setShowEndRoundConfirm] = useState(false);
  const [showRecoveryForm, setShowRecoveryForm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [showRemovePlayer, setShowRemovePlayer] = useState(false);

  // Incident form state
  const [selectedInjuredPlayer, setSelectedInjuredPlayer] = useState('');
  const [selectedSubstitute, setSelectedSubstitute] = useState('');

  // Keeper switch state
  const [selectedTeamForSwitch, setSelectedTeamForSwitch] = useState<'A' | 'B'>('A');
  const [selectedNewKeeper, setSelectedNewKeeper] = useState('');

  // Recovery state
  const [selectedRecoveryPlayer, setSelectedRecoveryPlayer] = useState('');

  // Add player state
  const [newPlayerName, setNewPlayerName] = useState('');

  // Remove player state
  const [selectedRemovePlayer, setSelectedRemovePlayer] = useState('');

  const handleIncident = () => {
    if (!selectedInjuredPlayer || !selectedSubstitute) {
      alert('Please select both injured player and substitute');
      return;
    }

    const newSession = JSON.parse(JSON.stringify(session)) as Session;
    const injuredPlayer = newSession.players.find(p => p.id === selectedInjuredPlayer)!;
    const substitute = newSession.players.find(p => p.id === selectedSubstitute)!;

    // Mark injured player
    injuredPlayer.isInjured = true;

    // Determine which team the injured player is on
    let team = injuredPlayer.currentStatus === 'teamA' ? newSession.teamA : newSession.teamB;

    // Remove substitute from reserves first
    newSession.reserves = newSession.reserves.filter(p => p.id !== substitute.id);

    // Handle keeper incident
    if (injuredPlayer.isKeeper) {
      substitute.isTempSubstitute = true;
      substitute.isKeeper = true;
      substitute.keeperFor = team.name === 'A' ? 'teamA' : 'teamB';
      substitute.currentStatus = team.name === 'A' ? 'teamA' : 'teamB';
      substitute.roundsSinceReserve = 0;
      team.keeper = substitute;

      injuredPlayer.isKeeper = false;
      injuredPlayer.keeperFor = null;
      injuredPlayer.currentStatus = 'reserve';
      injuredPlayer.roundsSinceReserve = 0;
      newSession.reserves.push(injuredPlayer);
    } else {
      // Regular player incident - CRITICAL FIX
      substitute.isTempSubstitute = true;
      substitute.currentStatus = team.name === 'A' ? 'teamA' : 'teamB';
      substitute.roundsSinceReserve = 0;

      // Find and replace the injured player in team.players array
      const playerIndex = team.players.findIndex(p => p.id === injuredPlayer.id);
      if (playerIndex !== -1) {
        // Remove injured player and add substitute at the same position
        team.players.splice(playerIndex, 1, substitute);
      } else {
        // Fallback: just add substitute if we can't find injured player
        team.players.push(substitute);
      }

      // Move injured player to reserves
      injuredPlayer.currentStatus = 'reserve';
      injuredPlayer.roundsSinceReserve = 0;
      newSession.reserves.push(injuredPlayer);
    }

    // VALIDATION: Ensure teams still have 4 players each
    if (newSession.teamA.players.length !== 4 || newSession.teamB.players.length !== 4) {
      alert(
        `ERROR: Team balance broken after incident!\n\n` +
        `Team A has ${newSession.teamA.players.length} players (expected 4)\n` +
        `Team B has ${newSession.teamB.players.length} players (expected 4)\n\n` +
        `This should not happen. Please report this bug.`
      );
      return;
    }

    newSession.rotationHistory.push({
      round: newSession.currentRound,
      type: 'incident',
      injuredPlayer: injuredPlayer.id,
      substitute: substitute.id,
    });

    onSessionUpdate(newSession);
    setShowIncidentForm(false);
    setSelectedInjuredPlayer('');
    setSelectedSubstitute('');
  };

  const handleRecovery = () => {
    if (!selectedRecoveryPlayer) {
      alert('Please select a player to recover');
      return;
    }

    const newSession = JSON.parse(JSON.stringify(session)) as Session;
    const player = newSession.players.find(p => p.id === selectedRecoveryPlayer)!;

    // Mark as recovered in main players array
    player.isInjured = false;
    player.roundsSinceReserve = 1; // Make eligible for next rotation

    // Also update in reserves array (it's a separate copy)
    const reservePlayer = newSession.reserves.find(p => p.id === selectedRecoveryPlayer);
    if (reservePlayer) {
      reservePlayer.isInjured = false;
      reservePlayer.roundsSinceReserve = 1;
    }

    newSession.rotationHistory.push({
      round: newSession.currentRound,
      type: 'recovery',
      player: player.id,
    });

    onSessionUpdate(newSession);
    setShowRecoveryForm(false);
    setSelectedRecoveryPlayer('');
    alert(`${player.name} has recovered and is ready to play!`);
  };

  const handleAddPlayer = () => {
    if (!newPlayerName.trim()) {
      alert('Please enter a player name');
      return;
    }

    // Check if player already exists
    if (session.players.some(p => p.name.toLowerCase() === newPlayerName.trim().toLowerCase())) {
      alert('A player with this name already exists');
      return;
    }

    const newSession = JSON.parse(JSON.stringify(session)) as Session;

    const newPlayer: Player = {
      id: Math.random().toString(36).substr(2, 9),
      name: newPlayerName.trim(),
      isKeeper: false,
      keeperFor: null,
      playCount: 0,
      currentStatus: 'reserve' as const,
      roundsSinceReserve: 1, // Eligible for next rotation
      isTempSubstitute: false,
      isInjured: false,
    };

    newSession.players.push(newPlayer);
    newSession.reserves.push(newPlayer);

    newSession.rotationHistory.push({
      round: newSession.currentRound,
      type: 'player_added',
      player: newPlayer.id,
    });

    onSessionUpdate(newSession);
    setShowAddPlayer(false);
    setNewPlayerName('');
    alert(`${newPlayer.name} has been added to reserves!`);
  };

  const handleRemovePlayer = () => {
    if (!selectedRemovePlayer) {
      alert('Please select a player to remove');
      return;
    }

    const playerToRemove = session.players.find(p => p.id === selectedRemovePlayer);
    if (!playerToRemove) return;

    // Check if player is active (not in reserves)
    if (playerToRemove.currentStatus !== 'reserve') {
      alert('Cannot remove an active player. They must be in reserves first.');
      return;
    }

    // Check if player is a keeper
    if (playerToRemove.isKeeper) {
      alert('Cannot remove a keeper. Switch the keeper first.');
      return;
    }

    const newSession = JSON.parse(JSON.stringify(session)) as Session;

    // Remove from players array
    newSession.players = newSession.players.filter(p => p.id !== selectedRemovePlayer);

    // Remove from reserves
    newSession.reserves = newSession.reserves.filter(p => p.id !== selectedRemovePlayer);

    newSession.rotationHistory.push({
      round: newSession.currentRound,
      type: 'player_removed',
      player: selectedRemovePlayer,
    });

    onSessionUpdate(newSession);
    setShowRemovePlayer(false);
    setSelectedRemovePlayer('');
    alert(`${playerToRemove.name} has been removed from the game.`);
  };

  const handleKeeperSwitch = () => {
    if (!selectedNewKeeper) {
      alert('Please select a new keeper');
      return;
    }

    const newSession = JSON.parse(JSON.stringify(session)) as Session;
    const team = selectedTeamForSwitch === 'A' ? newSession.teamA : newSession.teamB;
    const oldKeeper = team.keeper!;
    const newKeeper = newSession.players.find(p => p.id === selectedNewKeeper)!;

    if (oldKeeper.id === newKeeper.id) {
      alert('Cannot switch to the same keeper');
      return;
    }

    // Remove old keeper status
    oldKeeper.isKeeper = false;
    oldKeeper.keeperFor = null;

    // Check if new keeper is from team or reserves
    const isFromTeam = team.players.some(p => p.id === newKeeper.id);
    const isFromReserves = newSession.reserves.some(p => p.id === newKeeper.id);

    if (isFromTeam) {
      team.players = team.players.filter(p => p.id !== newKeeper.id);
    } else if (isFromReserves) {
      newSession.reserves = newSession.reserves.filter(p => p.id !== newKeeper.id);
    }

    // Add old keeper to team players
    team.players.push(oldKeeper);

    // Set new keeper
    newKeeper.isKeeper = true;
    newKeeper.keeperFor = team.name === 'A' ? 'teamA' : 'teamB';
    newKeeper.currentStatus = team.name === 'A' ? 'teamA' : 'teamB';
    team.keeper = newKeeper;

    newSession.rotationHistory.push({
      round: newSession.currentRound,
      type: 'keeper_switch',
      team: team.name,
      oldKeeper: oldKeeper.id,
      newKeeper: newKeeper.id,
    });

    onSessionUpdate(newSession);
    setShowKeeperSwitch(false);
    setSelectedNewKeeper('');
  };

  const handleEndRound = () => {
    const newSession = JSON.parse(JSON.stringify(session)) as Session;

    // CRITICAL FIX: Ensure teams are balanced at 4 players each before rotation
    const teamAPlayerCount = newSession.teamA.players.length;
    const teamBPlayerCount = newSession.teamB.players.length;
    const expectedPlayerCount = 4;

    if (teamAPlayerCount !== expectedPlayerCount || teamBPlayerCount !== expectedPlayerCount) {
      alert(
        `Team balance error!\n\n` +
        `Team A has ${teamAPlayerCount} players (expected ${expectedPlayerCount})\n` +
        `Team B has ${teamBPlayerCount} players (expected ${expectedPlayerCount})\n\n` +
        `This can happen after incidents. Please ensure teams are balanced before rotating.`
      );
      return;
    }

    const reserveCount = newSession.reserves.length;

    if (reserveCount === 0) {
      alert('No reserves available for rotation');
      return;
    }

    // Get eligible reserves (cooldown check, not injured, not temp)
    const eligibleReserves = newSession.reserves.filter(
      p => !p.isInjured && !p.isTempSubstitute && p.roundsSinceReserve >= 1
    );

    // If no eligible reserves due to cooldown, allow override or skip
    if (eligibleReserves.length === 0) {
      const skipRotation = confirm(
        'All reserves are on cooldown (just came off field) or injured.\n\n' +
        'Options:\n' +
        '- Click OK to skip rotation this round (just increment play counts)\n' +
        '- Click Cancel to force rotation anyway (override cooldown)'
      );

      if (skipRotation) {
        // Skip rotation, just increment counts and round
        newSession.currentRound++;

        // Increment play counts for active players (excluding temp substitutes)
        [
          ...newSession.teamA.players,
          newSession.teamA.keeper,
          ...newSession.teamB.players,
          newSession.teamB.keeper
        ].filter(p => p && !p.isTempSubstitute).forEach(p => {
          const player = newSession.players.find(pl => pl.id === p!.id);
          if (player) player.playCount++;
        });

        // Increment wait time for reserves
        newSession.reserves.forEach(p => {
          const player = newSession.players.find(pl => pl.id === p.id);
          if (player) player.roundsSinceReserve++;
        });

        onSessionUpdate(newSession);
        alert('Round completed without rotation. Reserves will be eligible next round.');
        return;
      }
    }

    const isOdd = reserveCount % 2 !== 0;

    let teamACount, teamBCount;
    if (isOdd) {
      teamACount = newSession.nextTeamForExtraReserve === 'A' ? Math.ceil(reserveCount / 2) : Math.floor(reserveCount / 2);
      teamBCount = reserveCount - teamACount;
    } else {
      teamACount = teamBCount = reserveCount / 2;
    }

    // FIXED: Select players to rotate out (highest play count, excluding keepers)
    // Temp substitutes should now rotate normally - they only skip play count increment in their first round
    const teamAOut = [...newSession.teamA.players]
      .filter(p => !p.isKeeper)
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, teamACount);

    const teamBOut = [...newSession.teamB.players]
      .filter(p => !p.isKeeper)
      .sort((a, b) => b.playCount - a.playCount)
      .slice(0, teamBCount);

    // Use eligible reserves if available, otherwise use all reserves (cooldown override)
    const reservesToUse = eligibleReserves.length > 0
      ? eligibleReserves
      : newSession.reserves.filter(p => !p.isInjured && !p.isTempSubstitute);

    // Select reserves to rotate in (lowest play count)
    const reservesIn = reservesToUse
      .sort((a, b) => a.playCount - b.playCount)
      .slice(0, teamAOut.length + teamBOut.length);

    newSession.currentRound++;

    // Update teams - CRITICAL: Replace players correctly
    newSession.teamA.players = [
      ...newSession.teamA.players.filter(p => !teamAOut.some(out => out.id === p.id)),
      ...reservesIn.slice(0, teamACount)
    ];

    newSession.teamB.players = [
      ...newSession.teamB.players.filter(p => !teamBOut.some(out => out.id === p.id)),
      ...reservesIn.slice(teamACount)
    ];

    // Update reserves
    newSession.reserves = [
      ...newSession.reserves.filter(p => !reservesIn.some(r => r.id === p.id)),
      ...teamAOut,
      ...teamBOut
    ];

    // Update player statuses in the main players array
    reservesIn.slice(0, teamACount).forEach(p => {
      const player = newSession.players.find(pl => pl.id === p.id)!;
      player.currentStatus = 'teamA';
      player.roundsSinceReserve = 0;
      if (player.isTempSubstitute) player.isTempSubstitute = false;
    });

    reservesIn.slice(teamACount).forEach(p => {
      const player = newSession.players.find(pl => pl.id === p.id)!;
      player.currentStatus = 'teamB';
      player.roundsSinceReserve = 0;
      if (player.isTempSubstitute) player.isTempSubstitute = false;
    });

    [...teamAOut, ...teamBOut].forEach(p => {
      const player = newSession.players.find(pl => pl.id === p.id)!;
      player.currentStatus = 'reserve';
      player.roundsSinceReserve = 0;
      if (player.isTempSubstitute) player.isTempSubstitute = false;
    });

    // Increment play counts (excluding temp substitutes)
    [
      ...newSession.teamA.players,
      newSession.teamA.keeper,
      ...newSession.teamB.players,
      newSession.teamB.keeper
    ].filter(p => p && !p.isTempSubstitute).forEach(p => {
      const player = newSession.players.find(pl => pl.id === p!.id);
      if (player) player.playCount++;
    });

    newSession.reserves.forEach(p => {
      const player = newSession.players.find(pl => pl.id === p.id);
      if (player) player.roundsSinceReserve++;
    });

    if (isOdd) {
      newSession.nextTeamForExtraReserve = newSession.nextTeamForExtraReserve === 'A' ? 'B' : 'A';
    }

    // VALIDATION: Ensure teams are balanced after rotation
    const finalTeamACount = newSession.teamA.players.length;
    const finalTeamBCount = newSession.teamB.players.length;

    if (finalTeamACount !== 4 || finalTeamBCount !== 4) {
      console.warn(`Team imbalance after rotation: Team A = ${finalTeamACount}, Team B = ${finalTeamBCount}`);
      // Auto-fix: Try to balance teams from reserves if possible
      while (newSession.teamA.players.length < 4 && newSession.reserves.length > 0) {
        const fillPlayer = newSession.reserves.find(p => !p.isInjured);
        if (fillPlayer) {
          newSession.reserves = newSession.reserves.filter(p => p.id !== fillPlayer.id);
          fillPlayer.currentStatus = 'teamA';
          fillPlayer.isTempSubstitute = false;
          newSession.teamA.players.push(fillPlayer);
          const mainPlayer = newSession.players.find(p => p.id === fillPlayer.id);
          if (mainPlayer) {
            mainPlayer.currentStatus = 'teamA';
            mainPlayer.isTempSubstitute = false;
          }
        } else break;
      }
      while (newSession.teamB.players.length < 4 && newSession.reserves.length > 0) {
        const fillPlayer = newSession.reserves.find(p => !p.isInjured);
        if (fillPlayer) {
          newSession.reserves = newSession.reserves.filter(p => p.id !== fillPlayer.id);
          fillPlayer.currentStatus = 'teamB';
          fillPlayer.isTempSubstitute = false;
          newSession.teamB.players.push(fillPlayer);
          const mainPlayer = newSession.players.find(p => p.id === fillPlayer.id);
          if (mainPlayer) {
            mainPlayer.currentStatus = 'teamB';
            mainPlayer.isTempSubstitute = false;
          }
        } else break;
      }
    }

    onSessionUpdate(newSession);
  };

  // Get active players (on field)
  const activePlayers = [
    ...(session.teamA.keeper ? [session.teamA.keeper] : []),
    ...session.teamA.players,
    ...(session.teamB.keeper ? [session.teamB.keeper] : []),
    ...session.teamB.players,
  ];

  // Get eligible substitutes (reserves that are not injured or temp)
  const eligibleSubstitutes = session.reserves.filter(p => !p.isInjured && !p.isTempSubstitute);

  // Get injured players for recovery
  const injuredPlayers = session.reserves.filter(p => p.isInjured);

  // Get eligible players for keeper switch (FIXED: exclude current keepers!)
  const selectedTeam = selectedTeamForSwitch === 'A' ? session.teamA : session.teamB;
  const eligibleForKeeperSwitch = [
    ...selectedTeam.players.filter(p => !p.isKeeper),
    ...session.reserves.filter(p => !p.isInjured)
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-3xl font-bold">Round {session.currentRound}</div>
        <Button variant="outline" onClick={() => setShowResetConfirm(true)} className="border-red-300 text-red-600 hover:bg-red-50">Reset Game</Button>
      </div>

      {/* Teams Display */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-600" />
            Team A ({session.teamA.players.length + 1} players)
          </h3>
          <div className="space-y-2">
            {session.teamA.keeper && (
              <div className="font-semibold text-green-800">
                🧤 {session.teamA.keeper.name} (Keeper)
              </div>
            )}
            {session.teamA.players.map(p => (
              <div key={p.id} className="flex justify-between">
                <span>{p.name} {p.isTempSubstitute && '⚡'}</span>
                <span className="text-sm text-gray-600">Plays: {p.playCount}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-600" />
            Team B ({session.teamB.players.length + 1} players)
          </h3>
          <div className="space-y-2">
            {session.teamB.keeper && (
              <div className="font-semibold text-blue-800">
                🧤 {session.teamB.keeper.name} (Keeper)
              </div>
            )}
            {session.teamB.players.map(p => (
              <div key={p.id} className="flex justify-between">
                <span>{p.name} {p.isTempSubstitute && '⚡'}</span>
                <span className="text-sm text-gray-600">Plays: {p.playCount}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Reserves */}
      <Card className="p-6">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Users className="w-5 h-5" />
          Reserves ({session.reserves.length})
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {session.reserves.map(p => (
            <div key={p.id} className="flex flex-col p-2 bg-gray-50 rounded">
              <span className="font-medium">{p.name}</span>
              <span className="text-xs text-gray-600">
                Plays: {p.playCount} | Wait: {p.roundsSinceReserve}
                {p.isInjured && ' 🚑'}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Actions */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Actions</h3>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setShowIncidentForm(true)}>
            <AlertCircle className="w-4 h-4 mr-2" />
            Report Incident
          </Button>
          {injuredPlayers.length > 0 && (
            <Button variant="outline" onClick={() => setShowRecoveryForm(true)} className="border-green-600 text-green-600">
              <Heart className="w-4 h-4 mr-2" />
              Player Recovery ({injuredPlayers.length})
            </Button>
          )}
          <Button variant="outline" onClick={() => setShowKeeperSwitch(true)}>
            <Repeat className="w-4 h-4 mr-2" />
            Switch Keeper
          </Button>
          <Button onClick={() => setShowEndRoundConfirm(true)} className="bg-green-600 hover:bg-green-700">
            <RefreshCw className="w-4 h-4 mr-2" />
            End Round & Rotate
          </Button>
        </div>

        {/* Player Management */}
        <div className="mt-4 pt-4 border-t">
          <h4 className="text-sm font-medium text-gray-600 mb-3">Player Management</h4>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => setShowAddPlayer(true)} className="border-blue-300 text-blue-600 hover:bg-blue-50">
              <UserPlus className="w-4 h-4 mr-2" />
              Add Player
            </Button>
            <Button variant="outline" onClick={() => setShowRemovePlayer(true)} className="border-orange-300 text-orange-600 hover:bg-orange-50">
              <UserMinus className="w-4 h-4 mr-2" />
              Remove Player
            </Button>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <div className="p-3 bg-blue-50 rounded text-sm">
            <strong>⚡ Temp Substitute:</strong> Doesn't count towards play statistics until next rotation.
          </div>
          <div className="p-3 bg-red-50 rounded text-sm">
            <strong>🚑 Injured:</strong> Player is sick and cannot play. Use "Player Recovery" to make them healthy again.
          </div>
        </div>
      </Card>

      {/* Statistics */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Player Statistics</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left">Player</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-right">Play Count</th>
              </tr>
            </thead>
            <tbody>
              {[...session.players]
                .sort((a, b) => b.playCount - a.playCount)
                .map(p => (
                  <tr key={p.id} className="border-t">
                    <td className="px-4 py-2">{p.name}</td>
                    <td className="px-4 py-2">
                      {p.currentStatus === 'teamA' && 'Team A'}
                      {p.currentStatus === 'teamB' && 'Team B'}
                      {p.currentStatus === 'reserve' && 'Reserve'}
                      {p.isKeeper && ' (K)'}
                      {p.isTempSubstitute && ' ⚡'}
                      {p.isInjured && ' 🚑'}
                    </td>
                    <td className="px-4 py-2 text-right">{p.playCount}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Incident Dialog */}
      <Dialog
        open={showIncidentForm}
        onClose={() => setShowIncidentForm(false)}
        title="Report Player Incident"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Injured Player</label>
            <select
              className="w-full p-2 border rounded-lg"
              value={selectedInjuredPlayer}
              onChange={(e) => setSelectedInjuredPlayer(e.target.value)}
            >
              <option value="">Select player...</option>
              {activePlayers.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.isKeeper ? 'Keeper' : 'Player'} - Team {p.currentStatus === 'teamA' ? 'A' : 'B'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Substitute (from reserves)</label>
            <select
              className="w-full p-2 border rounded-lg"
              value={selectedSubstitute}
              onChange={(e) => setSelectedSubstitute(e.target.value)}
            >
              <option value="">Select substitute...</option>
              {eligibleSubstitutes.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} (Plays: {p.playCount})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm">
            ⚠️ Substitute will be marked as temp and won't count towards statistics
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowIncidentForm(false)}>
              Cancel
            </Button>
            <Button onClick={handleIncident}>
              Confirm Substitution
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Recovery Dialog */}
      <Dialog
        open={showRecoveryForm}
        onClose={() => setShowRecoveryForm(false)}
        title="Player Recovery"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Select an injured player to mark as recovered. They will be eligible for rotation again.
          </p>

          <div>
            <label className="block text-sm font-medium mb-2">Injured Player</label>
            <select
              className="w-full p-2 border rounded-lg"
              value={selectedRecoveryPlayer}
              onChange={(e) => setSelectedRecoveryPlayer(e.target.value)}
            >
              <option value="">Select player to recover...</option>
              {injuredPlayers.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} 🚑 (Currently in reserves)
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-green-50 border border-green-200 rounded text-sm">
            ✓ Player will be marked as healthy and ready to play
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowRecoveryForm(false)}>
              Cancel
            </Button>
            <Button onClick={handleRecovery} className="bg-green-600 hover:bg-green-700">
              Mark as Recovered
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Keeper Switch Dialog */}
      <Dialog
        open={showKeeperSwitch}
        onClose={() => setShowKeeperSwitch(false)}
        title="Switch Keeper"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Which Team's Keeper?</label>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setSelectedTeamForSwitch('A');
                  setSelectedNewKeeper(''); // Reset selection when changing team
                }}
                className={`flex-1 p-3 rounded-lg border-2 ${selectedTeamForSwitch === 'A'
                  ? 'border-green-600 bg-green-50'
                  : 'border-gray-300'
                  }`}
              >
                Team A
                <div className="text-sm text-gray-600">
                  {session.teamA.keeper?.name}
                </div>
              </button>
              <button
                onClick={() => {
                  setSelectedTeamForSwitch('B');
                  setSelectedNewKeeper(''); // Reset selection when changing team
                }}
                className={`flex-1 p-3 rounded-lg border-2 ${selectedTeamForSwitch === 'B'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-300'
                  }`}
              >
                Team B
                <div className="text-sm text-gray-600">
                  {session.teamB.keeper?.name}
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">New Keeper</label>
            <select
              className="w-full p-2 border rounded-lg"
              value={selectedNewKeeper}
              onChange={(e) => setSelectedNewKeeper(e.target.value)}
            >
              <option value="">Select new keeper...</option>
              {eligibleForKeeperSwitch.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.currentStatus === 'reserve' ? 'Reserve' : `Team ${selectedTeamForSwitch}`})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm">
            ℹ️ Old keeper will become a regular player and can be rotated
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowKeeperSwitch(false)}>
              Cancel
            </Button>
            <Button onClick={handleKeeperSwitch}>
              Switch Keeper
            </Button>
          </div>
        </div>
      </Dialog>

      {/* End Round Confirmation */}
      <ConfirmDialog
        open={showEndRoundConfirm}
        onClose={() => setShowEndRoundConfirm(false)}
        onConfirm={handleEndRound}
        title="End Round?"
        message="This will rotate players based on play time. Are you sure the round is finished?"
        confirmText="Yes, End Round"
        cancelText="Cancel"
      />

      {/* Reset Game Confirmation */}
      <ConfirmDialog
        open={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={onReset}
        title="Reset Game?"
        message="This will delete all game data including player statistics, rotation history, and team assignments. You will need to set up a new game from scratch."
        confirmText="Yes, Reset Everything"
        cancelText="Cancel"
        variant="destructive"
      />

      {/* Add Player Dialog */}
      <Dialog
        open={showAddPlayer}
        onClose={() => setShowAddPlayer(false)}
        title="Add New Player"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Add a new player to the game. They will be placed in reserves and eligible for the next rotation.
          </p>

          <div>
            <label className="block text-sm font-medium mb-2">Player Name</label>
            <input
              type="text"
              className="w-full p-2 border rounded-lg"
              placeholder="Enter player name..."
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddPlayer();
              }}
            />
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm">
            ℹ️ New player will start with 0 plays and be available for rotation
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowAddPlayer(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddPlayer}>
              Add Player
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Remove Player Dialog */}
      <Dialog
        open={showRemovePlayer}
        onClose={() => setShowRemovePlayer(false)}
        title="Remove Player"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Remove a player from the game. Only players in reserves can be removed.
          </p>

          <div>
            <label className="block text-sm font-medium mb-2">Select Player to Remove</label>
            <select
              className="w-full p-2 border rounded-lg"
              value={selectedRemovePlayer}
              onChange={(e) => setSelectedRemovePlayer(e.target.value)}
            >
              <option value="">Select player...</option>
              {session.reserves.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isInjured && '🚑'}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-orange-50 border border-orange-200 rounded text-sm">
            ⚠️ Only reserve players can be removed. Active players must first be rotated to reserves.
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowRemovePlayer(false)}>
              Cancel
            </Button>
            <Button onClick={handleRemovePlayer} className="bg-orange-600 hover:bg-orange-700">
              Remove Player
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
