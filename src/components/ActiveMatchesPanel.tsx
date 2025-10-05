import type { Player, Tournament, Match } from '@/types'

interface ActiveMatchItem {
  match: Match
  tournament: Tournament
}

interface ActiveMatchesPanelProps {
  activeMatches: ActiveMatchItem[]
  playersById: Record<string, Player>
  onComplete: (
    tournamentId: string,
    matchId: string,
    result: { winnerId?: string; draw?: boolean },
  ) => void
  onSuggestNextMatch: () => void
}

export function ActiveMatchesPanel({
  activeMatches,
  playersById,
  onComplete,
  onSuggestNextMatch,
}: ActiveMatchesPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-card backdrop-blur">
      <header className="flex flex-col gap-2 pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-semibold text-white">Partida em andamento</h2>
          <button
            type="button"
            onClick={onSuggestNextMatch}
            className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
          >
            Sugerir próxima partida
          </button>
        </div>
        <p className="text-sm text-slate-300">
          O agendador evita conflitos: um jogador não entra em duas partidas ao mesmo tempo, mesmo em campeonatos diferentes.
        </p>
      </header>

      <div className="flex flex-col gap-4">
        {activeMatches.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-4 text-sm text-slate-400">
            Nenhum jogo está em andamento. Clique em "Sugerir próxima partida" para iniciar uma nova disputa.
          </p>
        )}

        {activeMatches.map(({ match, tournament }) => {
          const playerA = match.playerAId ? playersById[match.playerAId] : undefined
          const playerB = match.playerBId ? playersById[match.playerBId] : undefined

          return (
            <div
              key={match.id}
              className="flex flex-col gap-4 rounded-xl border border-brand-700/60 bg-brand-600/10 p-4"
            >
              <div className="flex flex-col gap-1">
                <span className="text-xs uppercase tracking-widest text-brand-200">
                  {tournament.name} · {match.type === 'round_robin' ? 'Pontos corridos' : 'Mata-mata'}
                </span>
                <div className="flex flex-wrap items-center gap-2 text-lg font-semibold text-white">
                  <span>{playerA?.name ?? 'Aguardando'}</span>
                  <span className="text-sm text-brand-200">vs</span>
                  <span>{playerB?.name ?? 'Aguardando'}</span>
                </div>
                <span className="text-xs text-brand-200">Rodada {match.round}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {playerA && (
                  <button
                    type="button"
                    onClick={() =>
                      onComplete(tournament.id, match.id, { winnerId: playerA.id })
                    }
                    className="rounded-lg border border-brand-500 bg-brand-500/30 px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-500/50"
                  >
                    {playerA.name} venceu
                  </button>
                )}
                {playerB && (
                  <button
                    type="button"
                    onClick={() =>
                      onComplete(tournament.id, match.id, { winnerId: playerB.id })
                    }
                    className="rounded-lg border border-brand-500 bg-brand-500/30 px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-500/50"
                  >
                    {playerB.name} venceu
                  </button>
                )}
                {tournament.type === 'round_robin' && playerA && playerB && (
                  <button
                    type="button"
                    onClick={() => onComplete(tournament.id, match.id, { draw: true })}
                    className="rounded-lg border border-slate-500 bg-slate-700/40 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-600/50"
                  >
                    Empate
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
