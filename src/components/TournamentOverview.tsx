import type { Player, Tournament, Match, Team } from '@/types'
import { computeRoundRobinStandings } from '@/lib/roundRobin'
import { computeDoublesRoundRobinStandings } from '@/lib/doublesMatches'

interface TournamentOverviewProps {
  tournament: Tournament
  playersById: Record<string, Player>
  onStartMatch: (tournamentId: string, matchId: string) => void
  onCompleteMatch: (
    tournamentId: string,
    matchId: string,
    result: { winnerId?: string; winnerTeamId?: string; draw?: boolean },
  ) => void
  onOpenBracket: (tournamentId: string) => void
  onDuplicate: (tournamentId: string) => void
  getConflictingPlayers: (match: Match, tournamentTeams?: Team[]) => { players: string[]; tournamentName?: string; round?: number }
}

const statusLabels = {
  pending: 'Aguardando',
  'in-progress': 'Em andamento',
  completed: 'Finalizado',
} as const

export function TournamentOverview({
  tournament,
  playersById,
  onStartMatch,
  onCompleteMatch,
  onOpenBracket,
  onDuplicate,
  getConflictingPlayers,
}: TournamentOverviewProps) {
  const matchesByRound = tournament.matches.reduce<Record<number, typeof tournament.matches>>(
    (acc, match) => {
      if (!acc[match.round]) {
        acc[match.round] = []
      }
      acc[match.round].push(match)
      return acc
    },
    {},
  )

  const rounds = Object.keys(matchesByRound)
    .map(Number)
    .sort((a, b) => a - b)

  const standings =
    tournament.type === 'round_robin'
      ? tournament.mode === 'doubles' && tournament.teams
        ? computeDoublesRoundRobinStandings(tournament.matches, tournament.teams)
        : computeRoundRobinStandings(tournament.matches, tournament.playerIds)
      : []

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-card backdrop-blur">
      <header className="flex flex-col gap-1 pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col">
            <h3 className="text-lg font-semibold text-white">{tournament.name}</h3>
            <span className="text-xs uppercase tracking-widest text-slate-400">
              {tournament.type === 'round_robin' ? 'Pontos corridos' : 'Mata-mata'}
              {tournament.mode === 'doubles' && ` · Duplas (${tournament.teams?.length || 0})`}
              {tournament.mode === 'individual' && ` · ${tournament.playerIds.length} jogadores`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {tournament.type === 'knockout' && (
              <button
                type="button"
                onClick={() => onOpenBracket(tournament.id)}
                className="inline-flex items-center justify-center rounded-lg border border-brand-600 bg-brand-600/20 px-3 py-2 text-xs font-semibold text-brand-100 transition hover:bg-brand-600/30"
              >
                Ver chaveamento
              </button>
            )}
            <button
              type="button"
              onClick={() => onDuplicate(tournament.id)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-brand-500/60 hover:text-white"
            >
              Duplicar campeonato
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-6">
        {rounds.map((round) => (
          <div key={round} className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-slate-200">Rodada {round}</h4>
              <span className="text-xs text-slate-500">
                {matchesByRound[round].filter((match) => match.status === 'completed').length}/
                {matchesByRound[round].length} concluídas
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {matchesByRound[round].map((match) => {
                // Campeonatos individuais
                const playerA = match.playerAId ? playersById[match.playerAId] : undefined
                const playerB = match.playerBId ? playersById[match.playerBId] : undefined

                // Campeonatos de duplas
                const teamA = tournament.teams?.find((t) => t.id === match.teamAId)
                const teamB = tournament.teams?.find((t) => t.id === match.teamBId)
                
                const teamANames = teamA
                  ? teamA.playerIds.map((pid) => playersById[pid]?.name ?? 'Jogador').join(' & ')
                  : undefined
                const teamBNames = teamB
                  ? teamB.playerIds.map((pid) => playersById[pid]?.name ?? 'Jogador').join(' & ')
                  : undefined

                const participantAName = tournament.mode === 'doubles' 
                  ? teamANames ?? 'Aguardando'
                  : playerA?.name ?? 'Aguardando'
                const participantBName = tournament.mode === 'doubles'
                  ? teamBNames ?? 'Aguardando'
                  : playerB?.name ?? 'Aguardando'

                const hasPlayers =
                  (tournament.mode === 'doubles' && teamA && teamB) ||
                  (tournament.mode === 'individual' && playerA && playerB)

                const conflict = hasPlayers ? getConflictingPlayers(match, tournament.teams) : { players: [], tournamentName: undefined, round: undefined }
                const hasConflict = conflict.players.length > 0
                const shouldShowConflictWarning = hasConflict && conflict.round === match.round

                const canStart = match.status === 'pending' && hasPlayers && !hasConflict

                const isRoundRobin = tournament.type === 'round_robin'
                const isCompletedWithDraw = match.status === 'completed' && match.result?.draw

                return (
                  <div key={match.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-slate-400">{statusLabels[match.status]}</span>
                      <p className="text-base font-semibold text-white">
                        {participantAName} <span className="text-xs text-slate-500">vs</span>{' '}
                        {participantBName}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {match.sourceA && <span>Vencedor da partida {match.sourceA}</span>}
                      {match.sourceB && <span>Vencedor da partida {match.sourceB}</span>}
                      {!match.sourceA && !match.sourceB && <span>Jogo direto</span>}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {shouldShowConflictWarning && match.status === 'pending' && (
                        <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                          <span>⚠️</span>
                          <span>
                            {conflict.players.map(pid => playersById[pid]?.name ?? 'Jogador').join(', ')} 
                            {' '}já {conflict.players.length > 1 ? 'estão' : 'está'} em partida 
                            {conflict.tournamentName && ` no campeonato "${conflict.tournamentName}"`}
                          </span>
                        </div>
                      )}
                      
                      {canStart && (
                        <button
                          type="button"
                          onClick={() => onStartMatch(tournament.id, match.id)}
                          className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
                        >
                          Iniciar partida
                        </button>
                      )}

                      {match.status === 'in-progress' && (tournament.mode === 'doubles' ? (teamA && teamB) : (playerA && playerB)) && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onCompleteMatch(tournament.id, match.id, 
                                tournament.mode === 'doubles' 
                                  ? { winnerTeamId: teamA!.id }
                                  : { winnerId: playerA!.id }
                              )
                            }
                            className="rounded-lg border border-brand-500 bg-brand-500/30 px-3 py-2 text-xs font-medium text-white hover:bg-brand-500/50"
                          >
                            {participantAName} venceu
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onCompleteMatch(tournament.id, match.id,
                                tournament.mode === 'doubles'
                                  ? { winnerTeamId: teamB!.id }
                                  : { winnerId: playerB!.id }
                              )
                            }
                            className="rounded-lg border border-brand-500 bg-brand-500/30 px-3 py-2 text-xs font-medium text-white hover:bg-brand-500/50"
                          >
                            {participantBName} venceu
                          </button>
                          {isRoundRobin && (
                            <button
                              type="button"
                              onClick={() => onCompleteMatch(tournament.id, match.id, { draw: true })}
                              className="rounded-lg border border-slate-500 bg-slate-700/40 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-600/50"
                            >
                              Empate
                            </button>
                          )}
                        </div>
                      )}

                      {match.status === 'completed' && (
                        <span
                          className={`rounded-lg border px-3 py-1 text-xs ${
                            isCompletedWithDraw
                              ? 'border-slate-600 bg-slate-700/40 text-slate-200'
                              : 'border-emerald-600/40 bg-emerald-500/10 text-emerald-300'
                          }`}
                        >
                          {isCompletedWithDraw
                            ? 'Empate registrado'
                            : `Vitória de ${
                                match.result?.winnerId
                                  ? playersById[match.result.winnerId]?.name ?? 'Jogador'
                                  : 'Jogador'
                              }`}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        {tournament.type === 'round_robin' && standings.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead className="bg-slate-900/60">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-300">Posição</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-300">
                    {tournament.mode === 'doubles' ? 'Dupla' : 'Jogador'}
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-300">Jogos</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-300">Vitórias</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-300">Empates</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-300">Derrotas</th>
                  <th className="px-3 py-2 text-center font-semibold text-slate-300">Pontos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {standings.map((row, index) => {
                  // Para campeonatos de duplas, row.playerId é na verdade o teamId
                  const team = tournament.mode === 'doubles' 
                    ? tournament.teams?.find((t) => t.id === row.playerId)
                    : undefined
                  
                  const displayName = tournament.mode === 'doubles' && team
                    ? team.playerIds.map((pid) => playersById[pid]?.name ?? 'Jogador').join(' & ')
                    : playersById[row.playerId]?.name ?? 'Jogador'

                  return (
                    <tr key={row.playerId} className="bg-slate-900/40">
                      <td className="px-3 py-2 text-left text-slate-200">{index + 1}º</td>
                      <td className="px-3 py-2 text-left text-slate-200">
                        {displayName}
                      </td>
                      <td className="px-3 py-2 text-center text-slate-200">{row.played}</td>
                      <td className="px-3 py-2 text-center text-slate-200">{row.wins}</td>
                      <td className="px-3 py-2 text-center text-slate-200">{row.draws}</td>
                      <td className="px-3 py-2 text-center text-slate-200">{row.losses}</td>
                      <td className="px-3 py-2 text-center text-slate-200">{row.points}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </section>
  )
}
