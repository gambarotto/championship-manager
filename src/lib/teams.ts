import { createId } from './createId'
import type { Team } from '@/types'

export function createRandomTeams(playerIds: string[]): Team[] {
  if (playerIds.length < 2) {
    return []
  }

  // Embaralha os jogadores
  const shuffled = [...playerIds]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  const teams: Team[] = []
  
  // Cria duplas com os jogadores embaralhados
  for (let i = 0; i < shuffled.length - 1; i += 2) {
    teams.push({
      id: createId('team'),
      playerIds: [shuffled[i], shuffled[i + 1]],
    })
  }

  return teams
}

export function getTeamPlayers(teamId: string, teams: Team[]): string[] {
  const team = teams.find((t) => t.id === teamId)
  return team ? [...team.playerIds] : []
}

export function getAllPlayersInMatch(
  match: { teamAId?: string; teamBId?: string; playerAId: string | null; playerBId: string | null },
  teams: Team[] = [],
): string[] {
  const players: string[] = []

  // Campeonato de duplas
  if (match.teamAId) {
    players.push(...getTeamPlayers(match.teamAId, teams))
  }
  if (match.teamBId) {
    players.push(...getTeamPlayers(match.teamBId, teams))
  }

  // Campeonato individual
  if (match.playerAId && match.playerAId !== '__BYE__') {
    players.push(match.playerAId)
  }
  if (match.playerBId && match.playerBId !== '__BYE__') {
    players.push(match.playerBId)
  }

  return players
}

