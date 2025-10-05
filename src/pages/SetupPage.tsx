import { useNavigate } from 'react-router-dom'
import { PlayerSetup } from '@/components/PlayerSetup'
import { TournamentCreator } from '@/components/TournamentCreator'
import { ActiveMatchesPanel } from '@/components/ActiveMatchesPanel'
import { useTournamentStore } from '@/context/TournamentContext'

export function SetupPage() {
  const navigate = useNavigate()
  const {
    players,
    playersById,
    activeMatches,
    busyPlayerIds,
    setPlayerCount,
    changePlayerName,
    createTournament,
    completeActiveMatch,
    suggestNextMatch,
  } = useTournamentStore()

  const handleCreateTournament = (input: { name: string; type: 'round_robin' | 'knockout'; playerIds: string[] }) => {
    const created = createTournament(input)
    if (created) {
      navigate('/tournaments')
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8">
      <PlayerSetup players={players} onSetCount={setPlayerCount} onChangePlayerName={changePlayerName} />

      <TournamentCreator players={players} onCreate={handleCreateTournament} />

      <ActiveMatchesPanel
        activeMatches={activeMatches}
        playersById={playersById}
        onComplete={completeActiveMatch}
        onSuggestNextMatch={suggestNextMatch}
      />

      {activeMatches.length === 0 && busyPlayerIds.size === 0 && (
        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-400">
          Após criar um campeonato, utilize o menu "Campeonatos" para visualizar os cards e acessar os detalhes.
        </p>
      )}
    </div>
  )
}
