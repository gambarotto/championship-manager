import type { Match } from '@/types'
import type { StandingRow } from '@/types'

export function generateRoundRobinMatches(
  tournamentId: string,
  playerIds: string[],
): Match[] {
  if (playerIds.length < 2) {
    return []
  }

  const participants = [...playerIds]
  const hasBye = participants.length % 2 === 1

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
        playerAId: home,
        playerBId: away,
      })
    }

    rotation.unshift(rotation.pop()!)
  }

  return matches
}

export function computeRoundRobinStandings(
  matches: Match[],
  playerIds: string[],
): StandingRow[] {
  const standings = playerIds.reduce<Record<string, StandingRow>>((acc, playerId) => {
    acc[playerId] = {
      playerId,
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

    const { playerAId, playerBId } = match

    if (match.result.draw) {
      if (playerAId && standings[playerAId]) {
        standings[playerAId].draws += 1
        standings[playerAId].played += 1
        standings[playerAId].points += 1
      }

      if (playerBId && standings[playerBId]) {
        standings[playerBId].draws += 1
        standings[playerBId].played += 1
        standings[playerBId].points += 1
      }

      return
    }

    const winnerId = match.result.winnerId
    const loserId =
      winnerId && playerAId && playerBId
        ? winnerId === playerAId
          ? playerBId
          : playerAId
        : match.result.loserId

    if (winnerId && standings[winnerId]) {
      standings[winnerId].wins += 1
      standings[winnerId].played += 1
      standings[winnerId].points += 3
    }

    if (loserId && standings[loserId]) {
      standings[loserId].losses += 1
      standings[loserId].played += 1
    }
  })

  return Object.values(standings).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    if (b.wins !== a.wins) return b.wins - a.wins
    if (b.draws !== a.draws) return b.draws - a.draws
    return a.playerId.localeCompare(b.playerId)
  })
}
