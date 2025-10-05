import { Link } from 'react-router-dom'
import { useTournamentStore } from '@/context/TournamentContext'

const typeLabels = {
  round_robin: 'Pontos corridos',
  knockout: 'Mata-mata',
} as const

export function TournamentListPage() {
  const { tournaments } = useTournamentStore()

  // Mapa de campeonatos por ID para lookup rápido
  const tournamentsById = tournaments.reduce<Record<string, typeof tournaments[0]>>((acc, t) => {
    acc[t.id] = t
    return acc
  }, {})

  // Conta quantos campeonatos foram criados a partir de cada um
  const childrenCount = tournaments.reduce<Record<string, number>>((acc, t) => {
    if (t.parentTournamentId) {
      acc[t.parentTournamentId] = (acc[t.parentTournamentId] || 0) + 1
    }
    return acc
  }, {})

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="flex items-center justify-between pb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Campeonatos</h2>
          <p className="text-sm text-slate-300">Selecione um campeonato para acompanhar partidas, chaveamento e duplicações.</p>
        </div>
        <Link
          to="/"
          className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-brand-500/60 hover:text-white"
        >
          Novo campeonato
        </Link>
      </div>

      {tournaments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-sm text-slate-400">
          Nenhum campeonato cadastrado ainda. Crie um novo na página principal para começar.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tournaments
            .slice()
            .sort((a, b) => b.createdAt - a.createdAt)
            .map((tournament) => {
              const parentTournament = tournament.parentTournamentId 
                ? tournamentsById[tournament.parentTournamentId] 
                : null
              const children = childrenCount[tournament.id] || 0

              return (
                <Link
                  key={tournament.id}
                  to={`/tournaments/${tournament.id}`}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-card transition hover:border-brand-500/60 hover:bg-slate-900/90"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-xs uppercase tracking-widest text-slate-400">{typeLabels[tournament.type]}</span>
                    <h3 className="text-lg font-semibold text-white">{tournament.name}</h3>
                  </div>

                  {parentTournament && (
                    <div className="flex items-center gap-1.5 rounded-lg border border-brand-500/30 bg-brand-500/10 px-2.5 py-1.5 text-xs">
                      <span className="text-brand-300">🔗</span>
                      <span className="text-brand-200">
                        Criado a partir de <span className="font-semibold">{parentTournament.name}</span>
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{tournament.playerIds.length} jogadores</span>
                    <span>
                      Criado em {new Date(tournament.createdAt).toLocaleDateString('pt-BR', { dateStyle: 'short' })}
                    </span>
                  </div>

                  {children > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span>↳</span>
                      <span>{children} campeonato{children > 1 ? 's' : ''} derivado{children > 1 ? 's' : ''}</span>
                    </div>
                  )}
                </Link>
              )
            })}
        </div>
      )}
    </div>
  )
}
