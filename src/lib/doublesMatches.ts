import type { Match, Team, StandingRow } from '@/types'

export function computeDoublesRoundRobinStandings(
  matches: Match[],
  teams: Team[],
): StandingRow[] {
  const standings = teams.reduce<Record<string, StandingRow>>((acc, team) => {
    acc[team.id] = {
      playerId: team.id, // Usamos playerId para compatibilidade com a interface
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      points: 0,
    }
    return acc
  }, {})

  matches.forEach((match) => {
    if (match.status !== 'completed' || !match.result) {
      return
    }

    const { teamAId, teamBId } = match

    if (match.result.draw) {
      if (teamAId && standings[teamAId]) {
        standings[teamAId].draws += 1
        standings[teamAId].played += 1
        standings[teamAId].points += 1
      }

      if (teamBId && standings[teamBId]) {
        standings[teamBId].draws += 1
        standings[teamBId].played += 1
        standings[teamBId].points += 1
      }

      return
    }

    const winnerTeamId = match.result.winnerTeamId
    const loserTeamId =
      winnerTeamId && teamAId && teamBId
        ? winnerTeamId === teamAId
          ? teamBId
          : teamAId
        : match.result.loserTeamId

    if (winnerTeamId && standings[winnerTeamId]) {
      standings[winnerTeamId].wins += 1
      standings[winnerTeamId].played += 1
      standings[winnerTeamId].points += 3
    }

    if (loserTeamId && standings[loserTeamId]) {
      standings[loserTeamId].losses += 1
      standings[loserTeamId].played += 1
    }
  })

  return Object.values(standings).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    if (b.wins !== a.wins) return b.wins - a.wins
    if (b.draws !== a.draws) return b.draws - a.draws
    return a.playerId.localeCompare(b.playerId)
  })
}

export function generateDoublesRoundRobinMatches(
  tournamentId: string,
  teams: Team[],
): Match[] {
  if (teams.length < 2) {
    return []
  }

  const teamIds = teams.map((t) => t.id)
  const hasBye = teamIds.length % 2 === 1

  const participants = [...teamIds]
  if (hasBye) {
    participants.push('__BYE__')
  }

  const rounds = participants.length - 1
  const halfSize = participants.length / 2

  const matches: Match[] = []
  const rotation = participants.slice(1)

  for (let round = 0; round < rounds; round += 1) {
    const roundParticipants = [participants[0], ...rotation]

    for (let i = 0; i < halfSize; i += 1) {
      const home = roundParticipants[i]
      const away = roundParticipants[roundParticipants.length - 1 - i]

      if (home === '__BYE__' || away === '__BYE__') {
        continue
      }

      matches.push({
        id: `${tournamentId}-RR-${round + 1}-${i + 1}`,
        tournamentId,
        type: 'round_robin',
        round: round + 1,
        order: i + 1,
        status: 'pending',
        playerAId: null,
        playerBId: null,
        teamAId: home,
        teamBId: away,
      })
    }

    rotation.unshift(rotation.pop()!)
  }

  return matches
}

export function generateDoublesKnockoutMatches(
  tournamentId: string,
  teams: Team[],
): Match[] {
  if (teams.length < 2) {
    return []
  }

  const teamIds = teams.map((t) => t.id)
  const nextPowerOfTwo = Math.pow(2, Math.ceil(Math.log2(teamIds.length)))
  const byesNeeded = nextPowerOfTwo - teamIds.length

  type BracketEntry =
    | { kind: 'team'; teamId: string }
    | { kind: 'source'; matchId: string }
    | { kind: 'bye' }

  const initialEntries: BracketEntry[] = teamIds.map((teamId) => ({
    kind: 'team',
    teamId,
  }))

  for (let i = 0; i < byesNeeded; i += 1) {
    initialEntries.push({ kind: 'bye' })
  }

  let currentEntries = initialEntries
  const matches: Match[] = []
  let round = 1

  while (currentEntries.length > 1) {
    const nextEntries: BracketEntry[] = []

    for (let i = 0; i < currentEntries.length; i += 2) {
      const entryA = currentEntries[i]
      const entryB: BracketEntry = currentEntries[i + 1] ?? { kind: 'bye' }
      const matchId = `${tournamentId}-KO-${round}-${i / 2 + 1}`

      const match: Match = {
        id: matchId,
        tournamentId,
        type: 'knockout',
        round,
        order: i / 2 + 1,
        status: 'pending',
        playerAId: null,
        playerBId: null,
        teamAId: entryA.kind === 'team' ? entryA.teamId : undefined,
        teamBId: entryB.kind === 'team' ? entryB.teamId : undefined,
        sourceA: entryA.kind === 'source' ? entryA.matchId : undefined,
        sourceB: entryB.kind === 'source' ? entryB.matchId : undefined,
      }

      if (entryA.kind === 'bye' && entryB.kind === 'bye') {
        continue
      }

      if (entryA.kind === 'bye' || entryB.kind === 'bye') {
        const winnerEntry = entryA.kind === 'bye' ? entryB : entryA

        if (winnerEntry.kind === 'team') {
          match.status = 'completed' as const
          match.result = { winnerTeamId: winnerEntry.teamId }
        }

        matches.push(match)
        if (winnerEntry.kind === 'team') {
          nextEntries.push({ kind: 'team', teamId: winnerEntry.teamId })
        } else {
          nextEntries.push({ kind: 'source', matchId })
        }
        continue
      }

      matches.push(match)
      nextEntries.push({ kind: 'source', matchId })
    }

    currentEntries = nextEntries
    round += 1
  }

  return matches
}

