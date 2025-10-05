import { FormEvent, useMemo, useState } from 'react'
import type { Player, TournamentType, TournamentMode } from '@/types'

interface TournamentCreatorProps {
  players: Player[]
  onCreate: (input: { name: string; type: TournamentType; mode: TournamentMode; playerIds: string[] }) => void
}

export function TournamentCreator({ players, onCreate }: TournamentCreatorProps) {
  const [name, setName] = useState('Campeonato')
  const [type, setType] = useState<TournamentType>('round_robin')
  const [mode, setMode] = useState<TournamentMode>('individual')
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>(
    players.map((player) => player.id),
  )

  const minPlayers = mode === 'doubles' ? 4 : 2
  const canSubmit = selectedPlayers.length >= minPlayers && name.trim().length >= 3

  const description = useMemo(() => {
    if (type === 'round_robin') {
      return 'Pontos corridos: todos enfrentam todos, somando vitórias.'
    }

    return 'Mata-mata: chaveamento eliminatório com avanço automático em caso de bye.'
  }, [type])

  const modeDescription = useMemo(() => {
    if (mode === 'doubles') {
      return 'Duplas aleatórias serão formadas automaticamente com os jogadores selecionados.'
    }
    return 'Cada jogador compete individualmente.'
  }, [mode])

  const togglePlayer = (playerId: string) => {
    setSelectedPlayers((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    )
  }

  const selectAll = () => {
    setSelectedPlayers(players.map((player) => player.id))
  }

  const clearSelection = () => {
    setSelectedPlayers([])
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSubmit) {
      return
    }

    onCreate({
      name: name.trim(),
      type,
      mode,
      playerIds: selectedPlayers,
    })

    setName('Campeonato')
    setMode('individual')
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-card backdrop-blur">
      <header className="flex flex-col gap-2 pb-4">
        <h2 className="text-xl font-semibold text-white">Novo campeonato</h2>
        <p className="text-sm text-slate-300">Configure um torneio de pontos corridos ou mata-mata.</p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <label className="flex flex-col text-sm text-slate-200">
            Nome do campeonato
            <input
              className="mt-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-base shadow-inner"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Campeonato"
              minLength={3}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={selectAll}
            className="rounded-lg border border-brand-600 bg-brand-600/20 px-3 py-2 text-sm text-brand-200 hover:bg-brand-600/30"
          >
            Selecionar todos
          </button>
          <button
            type="button"
            onClick={clearSelection}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-200 hover:bg-slate-700/70"
          >
            Limpar seleção
          </button>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-slate-200">Tipo de participação</legend>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm hover:border-brand-500">
              <input
                type="radio"
                name="tournament-mode"
                value="individual"
                checked={mode === 'individual'}
                onChange={() => setMode('individual')}
              />
              Individual
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm hover:border-brand-500">
              <input
                type="radio"
                name="tournament-mode"
                value="doubles"
                checked={mode === 'doubles'}
                onChange={() => setMode('doubles')}
              />
              Duplas
            </label>
          </div>
          <p className="text-xs text-slate-400">{modeDescription}</p>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-slate-200">Formato</legend>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm hover:border-brand-500">
              <input
                type="radio"
                name="tournament-type"
                value="round_robin"
                checked={type === 'round_robin'}
                onChange={() => setType('round_robin')}
              />
              Pontos corridos
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm hover:border-brand-500">
              <input
                type="radio"
                name="tournament-type"
                value="knockout"
                checked={type === 'knockout'}
                onChange={() => setType('knockout')}
              />
              Mata-mata
            </label>
          </div>
          <p className="text-xs text-slate-400">{description}</p>
        </fieldset>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-slate-200">
            Participantes ({selectedPlayers.length})
            {mode === 'doubles' && selectedPlayers.length >= 4 && (
              <span className="ml-2 text-xs text-slate-400">
                ({Math.floor(selectedPlayers.length / 2)} duplas)
              </span>
            )}
          </span>
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {players.map((player) => {
              const selected = selectedPlayers.includes(player.id)
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => togglePlayer(player.id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm transition ${
                    selected
                      ? 'border-brand-500 bg-brand-600/30 text-white'
                      : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-brand-600/50'
                  }`}
                >
                  <span>{player.name}</span>
                  <span className="text-xs text-slate-400">{selected ? 'Incluído' : 'Disponível'}</span>
                </button>
              )
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-700"
        >
          Criar campeonato
        </button>
      </form>
    </section>
  )
}
