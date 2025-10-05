import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { createId } from '@/lib/createId'
import { generateRoundRobinMatches } from '@/lib/roundRobin'
import { generateKnockoutMatches, propagateKnownWinners } from '@/lib/knockout'
import { generateDoublesRoundRobinMatches, generateDoublesKnockoutMatches } from '@/lib/doublesMatches'
import { createRandomTeams, getAllPlayersInMatch } from '@/lib/teams'
import type { Match, MatchResult, Player, Team, Tournament, TournamentType, TournamentMode } from '@/types'

interface CreateTournamentInput {
  name: string
  type: TournamentType
  mode: TournamentMode
  playerIds: string[]
  parentTournamentId?: string
}

interface FeedbackMessage {
  kind: 'info' | 'warning'
  message: string
}

interface ActiveMatchEntry {
  match: Match
  tournament: Tournament
}

interface TournamentStore {
  players: Player[]
  playersById: Record<string, Player>
  tournaments: Tournament[]
  activeMatches: ActiveMatchEntry[]
  busyPlayerIds: Set<string>
  feedback: FeedbackMessage | null
  setPlayerCount: (count: number) => void
  addPlayer: (name: string) => Player
  changePlayerName: (playerId: string, name: string) => void
  createTournament: (input: CreateTournamentInput) => Tournament | null
  updateTournament: (tournamentId: string, updates: Partial<Pick<Tournament, 'name' | 'type' | 'mode' | 'playerIds'>>) => Tournament | null
  startMatch: (tournamentId: string, matchId: string) => void
  completeMatch: (tournamentId: string, matchId: string, result: MatchResult) => void
  completeActiveMatch: (tournamentId: string, matchId: string, result: MatchResult) => void
  suggestNextMatch: () => void
  updateFeedback: (feedback: FeedbackMessage | null) => void
  getConflictingPlayers: (match: Match, tournamentTeams?: Team[]) => { players: string[]; tournamentName?: string; round?: number }
}

const TournamentContext = createContext<TournamentStore | undefined>(undefined)

const MIN_PLAYERS = 2
const MAX_PLAYERS = 64

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

function normalizeKnockoutMatches(tournamentId: string, playerIds: string[]) {
  const generated = generateKnockoutMatches(tournamentId, playerIds).map((match) => {
    let updated: Match = { ...match }

    if (!updated.playerAId && !updated.sourceA) {
      updated = { ...updated, playerAId: '__BYE__' }
    }

    if (!updated.playerBId && !updated.sourceB) {
      updated = { ...updated, playerBId: '__BYE__' }
    }

    const playerA = updated.playerAId
    const playerB = updated.playerBId

    if (playerA && playerA !== '__BYE__' && playerB === '__BYE__') {
      updated = {
        ...updated,
        status: 'completed',
        result: { winnerId: playerA },
      }
    }

    if (playerB && playerB !== '__BYE__' && playerA === '__BYE__') {
      updated = {
        ...updated,
        status: 'completed',
        result: { winnerId: playerB },
      }
    }

    if (playerA === '__BYE__' && playerB === '__BYE__') {
      updated = {
        ...updated,
        status: 'completed',
      }
    }

    return updated
  })

  return propagateKnownWinners(generated)
}

export function TournamentProvider({ children }: { children: ReactNode }) {
  const [players, setPlayers] = useState<Player[]>(() =>
    Array.from({ length: 4 }, (_, index) => ({
      id: createId('player'),
      name: `Jogador ${index + 1}`,
    })),
  )
  const [tournaments, setTournaments] = useState<Tournament[]>([])
  const [activeMatchIds, setActiveMatchIds] = useState<string[]>([])
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null)

  const updateFeedback = useCallback((next: FeedbackMessage | null) => {
    setFeedback(next)
    if (next) {
      window.setTimeout(() => setFeedback(null), 5000)
    }
  }, [])

  
  const playersById = useMemo(
    () =>
      players.reduce<Record<string, Player>>((acc, player) => {
        acc[player.id] = player
        return acc
      }, {}),
    [players],
  )

  const activeMatches = useMemo<ActiveMatchEntry[]>(() => {
    const matchIndex: Record<string, ActiveMatchEntry> = {}

    tournaments.forEach((tournament) => {
      tournament.matches.forEach((match) => {
        matchIndex[match.id] = { match, tournament }
      })
    })

    return activeMatchIds
      .map((id) => matchIndex[id])
      .filter((entry): entry is ActiveMatchEntry => Boolean(entry))
  }, [activeMatchIds, tournaments])

  const busyPlayerIds = useMemo(() => {
    const busy = new Set<string>()

    activeMatches.forEach(({ match, tournament }) => {
      const players = getAllPlayersInMatch(match, tournament.teams)
      players.forEach((pid) => busy.add(pid))
    })

    return busy
  }, [activeMatches])

  const setPlayerCount = useCallback(
    (nextCount: number) => {
      const sanitized = Math.min(
        MAX_PLAYERS,
        Math.max(MIN_PLAYERS, Math.floor(Number.isNaN(nextCount) ? MIN_PLAYERS : nextCount)),
      )

      if (sanitized < players.length && tournaments.length > 0) {
        updateFeedback({
          kind: 'warning',
          message: 'Remova ou finalize os campeonatos existentes antes de reduzir o número de jogadores.',
        })
        return
      }

      setPlayers((previous) => {
        if (sanitized === previous.length) {
          return previous
        }

        if (sanitized > previous.length) {
          const additional = Array.from({ length: sanitized - previous.length }, (_, index) => ({
            id: createId('player'),
            name: `Jogador ${previous.length + index + 1}`,
          }))
          return [...previous, ...additional]
        }

        return previous.slice(0, sanitized)
      })
    },
    [players.length, tournaments.length, updateFeedback],
  )

  const changePlayerName = useCallback((playerId: string, name: string) => {
    setPlayers((previous) =>
      previous.map((player) =>
        player.id === playerId
          ? {
              ...player,
              name: name.length === 0 ? player.name : name,
            }
          : player,
      ),
    )
  }, [])

  const addPlayer = useCallback(
    (name: string): Player => {
      const trimmed = name.trim()
      const player: Player = {
        id: createId('player'),
        name: trimmed.length > 0 ? trimmed : `Jogador ${players.length + 1}`,
      }

      setPlayers((previous) => [...previous, player])
      return player
    },
    [players.length],
  )

  const createTournament = useCallback(
    ({ name, type, mode, playerIds, parentTournamentId }: CreateTournamentInput): Tournament | null => {
      const minPlayers = mode === 'doubles' ? 4 : 2
      
      if (playerIds.length < minPlayers) {
        updateFeedback({
          kind: 'warning',
          message: mode === 'doubles' 
            ? 'Selecione pelo menos 4 jogadores para criar um campeonato de duplas.'
            : 'Selecione pelo menos dois jogadores para criar o campeonato.',
        })
        return null
      }

      const tournamentId = createId('tournament')
      const shuffledPlayerIds = shuffleArray(playerIds)

      let matches: Match[]
      let teams

      if (mode === 'doubles') {
        // Cria duplas aleatórias
        teams = createRandomTeams(shuffledPlayerIds)
        
        if (teams.length < 2) {
          updateFeedback({
            kind: 'warning',
            message: 'Não foi possível formar duplas suficientes. Adicione mais jogadores.',
          })
          return null
        }

        // Gera partidas de duplas
        matches = type === 'round_robin'
          ? generateDoublesRoundRobinMatches(tournamentId, teams)
          : generateDoublesKnockoutMatches(tournamentId, teams)
      } else {
        // Campeonato individual normal
        matches = type === 'round_robin'
          ? generateRoundRobinMatches(tournamentId, shuffledPlayerIds)
          : normalizeKnockoutMatches(tournamentId, shuffledPlayerIds)
      }

      const tournament: Tournament = {
        id: tournamentId,
        name,
        type,
        mode,
        playerIds: shuffledPlayerIds,
        teams,
        matches,
        createdAt: Date.now(),
        parentTournamentId,
      }

      setTournaments((previous) => [...previous, tournament])
      updateFeedback({ kind: 'info', message: `Campeonato "${name}" criado com sucesso.` })

      return tournament
    },
    [updateFeedback],
  )

  const startMatch = useCallback((tournamentId: string, matchId: string) => {
    setTournaments((currentTournaments) => {
      const tournament = currentTournaments.find((item) => item.id === tournamentId)
      if (!tournament) {
        return currentTournaments
      }

      const targetMatch = tournament.matches.find((match) => match.id === matchId)
      if (!targetMatch) {
        return currentTournaments
      }

    // Pega todos os jogadores envolvidos nesta partida
    const targetPlayers = getAllPlayersInMatch(targetMatch, tournament.teams)

    if (targetPlayers.length > 0) {
      const activePlayers = new Set<string>()

      // Coleta todos os jogadores ativos em outras partidas usando o estado mais recente
      currentTournaments.forEach((currentTournament) => {
        currentTournament.matches.forEach((match) => {
          if (match.status === 'in-progress') {
            const matchPlayers = getAllPlayersInMatch(match, currentTournament.teams)
            matchPlayers.forEach((pid) => activePlayers.add(pid))
          }
        })
      })

      // Verifica conflitos
      const conflictedPlayers = targetPlayers.filter((pid) => activePlayers.has(pid))

        if (conflictedPlayers.length > 0) {
          const names = conflictedPlayers
            .map((id) => playersById[id]?.name ?? 'Jogador')
            .join(', ')

          updateFeedback({
            kind: 'warning',
            message: `${names} já está(ão) participando de uma partida ativa. Aguarde o término para iniciar esta partida.`,
          })
          return currentTournaments
        }
      }

      // Atualiza o status da partida para 'in-progress'
      return currentTournaments.map((t) => {
        if (t.id !== tournamentId) {
          return t
        }

        const matches = t.matches.map((match) => {
          if (match.id === matchId && match.status === 'pending') {
            return { ...match, status: 'in-progress' as const }
          }
          return match
        })

        return { ...t, matches }
      })
    })
    
    // Adiciona o matchId aos IDs ativos DEPOIS de atualizar os tournaments
    setActiveMatchIds((previous) => (previous.includes(matchId) ? previous : [...previous, matchId]))
  }, [playersById, updateFeedback])

  const updateTournament = useCallback(
    (
      tournamentId: string,
      updates: Partial<Pick<Tournament, 'name' | 'type' | 'mode' | 'playerIds'>>,
    ): Tournament | null => {
      const existing = tournaments.find((tournament) => tournament.id === tournamentId)
      if (!existing) {
        updateFeedback({
          kind: 'warning',
          message: 'Campeonato não encontrado para edição.',
        })
        return null
      }

      const nextName = updates.name?.trim().length ? updates.name.trim() : existing.name
      const nextType = updates.type ?? existing.type
      const nextMode = updates.mode ?? existing.mode
      const nextPlayerIds = updates.playerIds ?? existing.playerIds

      const minPlayers = nextMode === 'doubles' ? 4 : 2
      
      if (nextPlayerIds.length < minPlayers) {
        updateFeedback({
          kind: 'warning',
          message: nextMode === 'doubles'
            ? 'Selecione pelo menos 4 jogadores para um campeonato de duplas.'
            : 'Selecione pelo menos dois jogadores para manter o campeonato.',
        })
        return null
      }

      const shouldRebuildMatches =
        nextType !== existing.type || 
        nextMode !== existing.mode ||
        Boolean(updates.playerIds)

      let nextMatches: Match[]
      let nextTeams

      if (shouldRebuildMatches) {
        if (nextMode === 'doubles') {
          nextTeams = createRandomTeams(nextPlayerIds)
          nextMatches = nextType === 'round_robin'
            ? generateDoublesRoundRobinMatches(tournamentId, nextTeams)
            : generateDoublesKnockoutMatches(tournamentId, nextTeams)
        } else {
          // Campeonato individual não tem teams
          nextTeams = undefined
          nextMatches = nextType === 'round_robin'
            ? generateRoundRobinMatches(tournamentId, nextPlayerIds)
            : normalizeKnockoutMatches(tournamentId, nextPlayerIds)
        }
      } else {
        nextMatches = existing.matches.map((match) => ({ ...match }))
        nextTeams = nextMode === 'doubles' ? existing.teams : undefined
      }

      const updatedTournament: Tournament = {
        ...existing,
        name: nextName,
        type: nextType,
        mode: nextMode,
        playerIds: nextPlayerIds,
        teams: nextTeams,
        matches: nextMatches,
      }

      setTournaments((previous) =>
        previous.map((tournament) =>
          tournament.id === tournamentId ? updatedTournament : tournament,
        ),
      )

      setActiveMatchIds((previous) =>
        previous.filter((matchId) =>
          nextMatches.some((match) => match.id === matchId && match.status === 'in-progress'),
        ),
      )

      updateFeedback({ kind: 'info', message: `Campeonato "${nextName}" atualizado.` })

      return updatedTournament
    },
    [tournaments, updateFeedback],
  )

  const completeMatch = useCallback(
    (tournamentId: string, matchId: string, result: MatchResult) => {
      const currentTournament = tournaments.find((tournament) => tournament.id === tournamentId)

      if (currentTournament?.type === 'knockout' && result.draw) {
        updateFeedback({
          kind: 'warning',
          message: 'No mata-mata é necessário registrar um vencedor para avançar na chave.',
        })
        return
      }

      const currentMatch = currentTournament?.matches.find((match) => match.id === matchId)
      
      let participantAName = 'A'
      let participantBName = 'B'

      if (currentTournament?.mode === 'doubles') {
        const teamA = currentTournament.teams?.find((t) => t.id === currentMatch?.teamAId)
        const teamB = currentTournament.teams?.find((t) => t.id === currentMatch?.teamBId)
        
        participantAName = teamA
          ? teamA.playerIds.map((pid) => playersById[pid]?.name ?? 'Jogador').join(' & ')
          : 'Dupla A'
        participantBName = teamB
          ? teamB.playerIds.map((pid) => playersById[pid]?.name ?? 'Jogador').join(' & ')
          : 'Dupla B'
      } else {
        participantAName = currentMatch?.playerAId
          ? playersById[currentMatch.playerAId]?.name ?? 'Jogador A'
          : 'Jogador A'
        participantBName = currentMatch?.playerBId
          ? playersById[currentMatch.playerBId]?.name ?? 'Jogador B'
          : 'Jogador B'
      }

      setTournaments((previous) =>
        previous.map((tournament) => {
          if (tournament.id !== tournamentId) {
            return tournament
          }

          let matches = tournament.matches.map((match) => {
            if (match.id !== matchId) {
              return { ...match }
            }

            const winnerId = result.draw ? undefined : result.winnerId
            const winnerTeamId = result.draw ? undefined : result.winnerTeamId
            const playerAId = match.playerAId
            const playerBId = match.playerBId
            const teamAId = match.teamAId
            const teamBId = match.teamBId

            let computedLoserId: string | undefined
            let computedLoserTeamId: string | undefined

            // Campeonato de duplas
            if (tournament.mode === 'doubles') {
              if (winnerTeamId && teamAId && teamBId) {
                computedLoserTeamId = winnerTeamId === teamAId ? teamBId : teamAId
              }
            } else {
              // Campeonato individual
              if (winnerId && playerAId && playerBId) {
                computedLoserId = winnerId === playerAId ? playerBId : playerAId
              } else if (!result.draw) {
                computedLoserId = result.loserId
              }
            }

            return {
              ...match,
              status: 'completed' as const,
              result: {
                ...match.result,
                winnerId,
                winnerTeamId,
                loserId: result.draw ? undefined : computedLoserId ?? match.result?.loserId,
                loserTeamId: result.draw ? undefined : computedLoserTeamId ?? match.result?.loserTeamId,
                draw: Boolean(result.draw),
              },
            }
          })

          if (tournament.type === 'knockout' && !result.draw) {
            matches = propagateKnownWinners(matches)
          }

          return { ...tournament, matches }
        }),
      )

      setActiveMatchIds((previous) => previous.filter((id) => id !== matchId))

      if (result.draw) {
        updateFeedback({
          kind: 'info',
          message: `Empate registrado entre ${participantAName} e ${participantBName}.`,
        })
        return
      }

      if (result.winnerId || result.winnerTeamId) {
        updateFeedback({ kind: 'info', message: `Resultado registrado. Partida finalizada com sucesso.` })
      }
    },
    [playersById, tournaments, updateFeedback],
  )

  const completeActiveMatch = useCallback(
    (tournamentId: string, matchId: string, result: MatchResult) => {
      completeMatch(tournamentId, matchId, result)
    },
    [completeMatch],
  )

  const getConflictingPlayers = useCallback((match: Match, tournamentTeams?: Team[]) => {
    const targetPlayers = getAllPlayersInMatch(match, tournamentTeams)
    const conflictedPlayers: string[] = []
    let conflictTournamentName: string | undefined
    let conflictRound: number | undefined

    if (targetPlayers.length === 0) {
      return { players: [], tournamentName: undefined, round: undefined }
    }

    tournaments.forEach((tournament) => {
      tournament.matches.forEach((m) => {
        if (m.status === 'in-progress') {
          const matchPlayers = getAllPlayersInMatch(m, tournament.teams)
          const conflicts = targetPlayers.filter((pid) => matchPlayers.includes(pid))
          
          if (conflicts.length > 0) {
            conflicts.forEach(pid => {
              if (!conflictedPlayers.includes(pid)) {
                conflictedPlayers.push(pid)
              }
            })
            if (!conflictTournamentName) {
              conflictTournamentName = tournament.name
              conflictRound = m.round
            }
          }
        }
      })
    })

    return { players: conflictedPlayers, tournamentName: conflictTournamentName, round: conflictRound }
  }, [tournaments])

  const suggestNextMatch = useCallback(() => {
    const candidates: Array<{ match: Match; tournament: Tournament }> = []

    tournaments.forEach((tournament) => {
      tournament.matches.forEach((match) => {
        if (match.status !== 'pending') {
          return
        }

        if (!match.playerAId || !match.playerBId) {
          return
        }

        if (busyPlayerIds.has(match.playerAId) || busyPlayerIds.has(match.playerBId)) {
          return
        }

        candidates.push({ match, tournament })
      })
    })

    if (candidates.length === 0) {
      updateFeedback({
        kind: 'warning',
        message:
          'Nenhuma partida disponível sem conflito. Finalize jogos em andamento ou aguarde definição do chaveamento.',
      })
      return
    }

    candidates.sort((a, b) => {
      if (a.match.round !== b.match.round) return a.match.round - b.match.round
      if (a.match.order !== b.match.order) return a.match.order - b.match.order
      return a.tournament.createdAt - b.tournament.createdAt
    })

    const { match, tournament } = candidates[0]

    startMatch(tournament.id, match.id)

    const playerAName = match.playerAId ? playersById[match.playerAId]?.name ?? 'Jogador A' : 'A definir'
    const playerBName = match.playerBId ? playersById[match.playerBId]?.name ?? 'Jogador B' : 'A definir'

    updateFeedback({
      kind: 'info',
      message: `Próxima partida sugerida: ${playerAName} vs ${playerBName} (${tournament.name}).`,
    })
  }, [busyPlayerIds, playersById, startMatch, tournaments, updateFeedback])

  const store = useMemo<TournamentStore>(
    () => ({
      players,
      playersById,
      tournaments,
      activeMatches,
      busyPlayerIds,
      feedback,
      setPlayerCount,
      changePlayerName,
      addPlayer,
      createTournament,
      updateTournament,
      startMatch,
      completeMatch,
      completeActiveMatch,
      suggestNextMatch,
      updateFeedback,
      getConflictingPlayers,
    }),
    [
      activeMatches,
      busyPlayerIds,
      changePlayerName,
      addPlayer,
      completeActiveMatch,
      completeMatch,
      createTournament,
      updateTournament,
      feedback,
      players,
      playersById,
      setPlayerCount,
      startMatch,
      suggestNextMatch,
      tournaments,
      updateFeedback,
      getConflictingPlayers,
    ],
  )

  return <TournamentContext.Provider value={store}>{children}</TournamentContext.Provider>
}

export function useTournamentStore() {
  const context = useContext(TournamentContext)
  if (!context) {
    throw new Error('useTournamentStore deve ser usado dentro de TournamentProvider')
  }
  return context
}
