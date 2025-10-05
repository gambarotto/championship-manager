import { useMemo } from 'react'
import { BracketMindMap } from '@/components/BracketMindMap'
import type { Player, Tournament } from '@/types'

interface BracketModalProps {
  tournament: Tournament
  playersById: Record<string, Player>
  onClose: () => void
  onSelectWinner: (matchId: string, winnerId: string, winnerTeamId?: string) => void
}

export function BracketModal({ tournament, playersById, onClose, onSelectWinner }: BracketModalProps) {
  const title = useMemo(() => `${tournament.name} · Chaveamento`, [tournament.name])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur">
      <div className="relative flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/95 shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <span className="text-xs uppercase tracking-widest text-slate-500">
              {tournament.playerIds.length} jogadores · {tournament.matches.length} partidas
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-semibold text-slate-200 transition hover:border-brand-500 hover:text-white"
          >
            Fechar
          </button>
        </header>

        <div className="flex-1 overflow-hidden p-4">
          <BracketMindMap tournament={tournament} playersById={playersById} onSelectWinner={onSelectWinner} />
        </div>
      </div>
    </div>
  )
}
