import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useTournamentStore } from '@/context/TournamentContext'
import { TournamentOverview } from '@/components/TournamentOverview'
import { BracketModal } from '@/components/BracketModal'
import { DuplicateTournamentModal } from '@/components/DuplicateTournamentModal'
import { EditTournamentModal } from '@/components/EditTournamentModal'

export function TournamentDetailPage() {
  const navigate = useNavigate()
  const { tournamentId } = useParams<{ tournamentId: string }>()
  const {
    tournaments,
    players,
    playersById,
    startMatch,
    completeMatch,
    createTournament,
    updateTournament,
    addPlayer,
    getConflictingPlayers,
  } = useTournamentStore()

  const tournament = useMemo(
    () => tournaments.find((current) => current.id === tournamentId),
    [tournaments, tournamentId],
  )

  const [showBracket, setShowBracket] = useState(false)
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  if (!tournamentId) {
    return <Navigate to="/tournaments" replace />
  }

  if (!tournament) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-6 py-12 text-center">
        <h2 className="text-2xl font-bold text-white">Campeonato não encontrado</h2>
        <p className="text-sm text-slate-400">
          O campeonato solicitado não existe ou foi removido. Volte à listagem para selecionar outro.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            to="/tournaments"
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-brand-500/60 hover:text-white"
          >
            Ver campeonatos
          </Link>
          <Link
            to="/"
            className="rounded-lg border border-brand-600 bg-brand-600/20 px-4 py-2 text-sm font-semibold text-brand-100 transition hover:bg-brand-600/30"
          >
            Criar novo
          </Link>
        </div>
      </div>
    )
  }

  const handleDuplicate = (input: { name: string; type: 'round_robin' | 'knockout'; mode: 'individual' | 'doubles'; playerIds: string[] }) => {
    const created = createTournament({
      ...input,
      parentTournamentId: tournament.id,
    })
    if (created) {
      setShowDuplicateModal(false)
      navigate('/tournaments')
    }
  }

  const handleEditTournament = (input: { name: string; type: 'round_robin' | 'knockout'; mode: 'individual' | 'doubles'; playerIds: string[] }) => {
    const updated = updateTournament(tournament.id, input)
    if (updated) {
      setShowEditModal(false)
    }
  }

  const parentTournament = tournament.parentTournamentId
    ? tournaments.find(t => t.id === tournament.parentTournamentId)
    : null

  const derivedTournaments = tournaments.filter(t => t.parentTournamentId === tournament.id)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <Link to="/tournaments" className="text-xs uppercase tracking-widest text-brand-400 hover:text-brand-200">
              &larr; Voltar para campeonatos
            </Link>
            <h1 className="text-2xl font-bold text-white">{tournament.name}</h1>
            <span className="text-xs text-slate-400">
              {tournament.type === 'round_robin' ? 'Pontos corridos' : 'Mata-mata'} · {tournament.playerIds.length} jogadores
            </span>
            {parentTournament && (
              <Link
                to={`/tournaments/${parentTournament.id}`}
                className="flex w-fit items-center gap-1.5 rounded-lg border border-brand-500/30 bg-brand-500/10 px-2.5 py-1.5 text-xs transition hover:border-brand-500/50 hover:bg-brand-500/20"
              >
                <span className="text-brand-300">🔗</span>
                <span className="text-brand-200">
                  Criado a partir de <span className="font-semibold">{parentTournament.name}</span>
                </span>
              </Link>
            )}
            {derivedTournaments.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <span>↳</span>
                <span>
                  {derivedTournaments.length} campeonato{derivedTournaments.length > 1 ? 's' : ''} derivado{derivedTournaments.length > 1 ? 's' : ''}:{' '}
                  {derivedTournaments.map((t, idx) => (
                    <span key={t.id}>
                      {idx > 0 && ', '}
                      <Link
                        to={`/tournaments/${t.id}`}
                        className="text-brand-400 hover:text-brand-300 hover:underline"
                      >
                        {t.name}
                      </Link>
                    </span>
                  ))}
                </span>
              </div>
            )}
          </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="rounded-lg border border-brand-500/60 bg-brand-600/20 px-4 py-2 text-sm font-semibold text-brand-100 transition hover:bg-brand-600/30"
          >
            Editar campeonato
          </button>
          <button
            type="button"
            onClick={() => setShowDuplicateModal(true)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-brand-500/60 hover:text-white"
          >
            Criar outro campeonato
          </button>
        </div>
        </div>

      <TournamentOverview
        tournament={tournament}
        playersById={playersById}
        onStartMatch={startMatch}
        onCompleteMatch={completeMatch}
        onOpenBracket={(id) => {
          if (id === tournament.id) setShowBracket(true)
        }}
        onDuplicate={(id) => {
          if (id === tournament.id) setShowDuplicateModal(true)
        }}
        getConflictingPlayers={getConflictingPlayers}
      />

      {showBracket && (
        <BracketModal
          tournament={tournament}
          playersById={playersById}
          onClose={() => setShowBracket(false)}
          onSelectWinner={(matchId, winnerId, winnerTeamId) => 
            completeMatch(tournament.id, matchId, winnerTeamId ? { winnerTeamId } : { winnerId })
          }
        />
      )}

      {showDuplicateModal && (
        <DuplicateTournamentModal
          tournament={tournament}
          players={players}
          onClose={() => setShowDuplicateModal(false)}
          onAddPlayer={(playerName) => addPlayer(playerName)}
          onConfirm={handleDuplicate}
        />
      )}

      {showEditModal && (
        <EditTournamentModal
          tournament={tournament}
          players={players}
          onClose={() => setShowEditModal(false)}
          onConfirm={handleEditTournament}
          onAddPlayer={(playerName) => addPlayer(playerName)}
        />
      )}
    </div>
  )
}
