export type MatchStatus = 'pending' | 'in-progress' | 'completed'

export type TournamentType = 'round_robin' | 'knockout'

export type TournamentMode = 'individual' | 'doubles'

export interface Player {
  id: string
  name: string
}

export interface Team {
  id: string
  playerIds: [string, string]
}

export interface MatchResult {
  winnerId?: string
  winnerTeamId?: string
  loserId?: string
  loserTeamId?: string
  draw?: boolean
  notes?: string
}

export interface Match {
  id: string
  tournamentId: string
  type: TournamentType
  round: number
  order: number
  status: MatchStatus
  // Para campeonatos individuais
  playerAId: string | null
  playerBId: string | null
  // Para campeonatos de duplas
  teamAId?: string
  teamBId?: string
  sourceA?: string
  sourceB?: string
  result?: MatchResult
}

export interface Tournament {
  id: string
  name: string
  type: TournamentType
  mode: TournamentMode
  playerIds: string[]
  teams?: Team[]
  matches: Match[]
  createdAt: number
  parentTournamentId?: string
}

export interface StandingRow {
  playerId: string
  played: number
  wins: number
  draws: number
  losses: number
  points: number
}
