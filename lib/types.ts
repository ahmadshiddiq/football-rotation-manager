export interface Player {
  id: string;
  name: string;
  isKeeper: boolean;
  keeperFor: 'teamA' | 'teamB' | null;
  playCount: number;
  currentStatus: 'teamA' | 'teamB' | 'reserve';
  roundsSinceReserve: number;
  isTempSubstitute: boolean;
  isInjured: boolean;
}

export interface Team {
  name: 'A' | 'B';
  keeper: Player | null;
  players: Player[];
}

export interface Session {
  currentRound: number;
  players: Player[];
  teamA: Team;
  teamB: Team;
  reserves: Player[];
  nextTeamForExtraReserve: 'A' | 'B';
  rotationHistory: RotationEvent[];
}

export interface RotationEvent {
  round: number;
  type: 'rotation' | 'keeper_switch' | 'incident' | 'recovery' | 'player_added' | 'player_removed';
  [key: string]: any;
}
