import type { Match } from '@/types'

type BracketEntry =
  | { kind: 'player'; playerId: string }
  | { kind: 'source'; matchId: string }
  | { kind: 'bye' }

export function generateKnockoutMatches(
  tournamentId: string,
  playerIds: string[],
): Match[] {
  if (playerIds.length < 2) {
    return []
  }

  const nextPowerOfTwo = Math.pow(2, Math.ceil(Math.log2(playerIds.length)))
  const byesNeeded = nextPowerOfTwo - playerIds.length

  const initialEntries: BracketEntry[] = playerIds.map((playerId) => ({
    kind: 'player',
    playerId,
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
        playerAId: entryA.kind === 'player' ? entryA.playerId : null,
        playerBId: entryB.kind === 'player' ? entryB.playerId : null,
        sourceA: entryA.kind === 'source' ? entryA.matchId : undefined,
        sourceB: entryB.kind === 'source' ? entryB.matchId : undefined,
      }

      if (entryA.kind === 'bye' && entryB.kind === 'bye') {
        continue
      }

      if (entryA.kind === 'bye' || entryB.kind === 'bye') {
        const winnerEntry = entryA.kind === 'bye' ? entryB : entryA

        if (winnerEntry.kind === 'player') {
          match.status = 'completed'
          match.result = { winnerId: winnerEntry.playerId }
        }

        matches.push(match)
        if (winnerEntry.kind === 'player') {
          nextEntries.push({ kind: 'player', playerId: winnerEntry.playerId })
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

  return propagateKnownWinners(matches)
}

export function propagateKnownWinners(matches: Match[]): Match[] {
  let changed = true
  let current = matches.map((match) => ({ ...match }))

  while (changed) {
    changed = false

    current = current.map((targetMatch) => {
      let nextMatch = targetMatch

      current.forEach((sourceMatch) => {
        const winnerId = sourceMatch.result?.winnerId
        if (!winnerId) {
          return
        }

        if (targetMatch.sourceA === sourceMatch.id && targetMatch.playerAId !== winnerId) {
          nextMatch = { ...nextMatch, playerAId: winnerId }
          changed = true
        }

        if (targetMatch.sourceB === sourceMatch.id && targetMatch.playerBId !== winnerId) {
          nextMatch = { ...nextMatch, playerBId: winnerId }
          changed = true
        }
      })

      return nextMatch
    })
  }

  return current
}

export function propagateWinner(
  matches: Match[],
  matchId: string,
  winnerId: string,
): Match[] {
  const enrichedMatches = matches.map((match) => {
    if (match.id !== matchId) {
      return { ...match }
    }

    const loserId = match.playerAId === winnerId ? match.playerBId : match.playerAId

    return {
      ...match,
      status: 'completed',
      result: {
        ...match.result,
        winnerId,
        loserId: loserId ?? match.result?.loserId,
      },
    }
  })

  return propagateKnownWinners(enrichedMatches)
}
