import { useEffect, useMemo, useState } from 'react'
import type { Player, Tournament, TournamentType, TournamentMode } from '@/types'

interface DuplicateTournamentModalProps {
  tournament: Tournament
  players: Player[]
  onClose: () => void
  onConfirm: (input: { name: string; type: TournamentType; mode: TournamentMode; playerIds: string[] }) => void
  onAddPlayer: (name: string) => Player
}

const typeLabels: Record<TournamentType, string> = {
  round_robin: 'Pontos corridos',
  knockout: 'Mata-mata',
}

const modeLabels: Record<TournamentMode, string> = {
  individual: 'Individual',
  doubles: 'Duplas',
}

export function DuplicateTournamentModal({ tournament, players, onClose, onConfirm, onAddPlayer }: DuplicateTournamentModalProps) {
  const [name, setName] = useState(`${tournament.name} (novo)`)
  const [type, setType] = useState<TournamentType>(tournament.type)
  const [mode, setMode] = useState<TournamentMode>(tournament.mode)
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>(tournament.playerIds)
  const [newPlayerName, setNewPlayerName] = useState('')

  useEffect(() => {
    setName(`${tournament.name} (novo)`)
    setType(tournament.type)
    setMode(tournament.mode)
    setSelectedPlayers(tournament.playerIds)
  }, [tournament])

  const minPlayers = mode === 'doubles' ? 4 : 2
  const canConfirm = useMemo(() => name.trim().length >= 3 && selectedPlayers.length >= minPlayers, [name, selectedPlayers, minPlayers])

  const togglePlayer = (playerId: string) => {
    setSelectedPlayers((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    )
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canConfirm) {
      return
    }

    onConfirm({ name: name.trim(), type, mode, playerIds: selectedPlayers })
  }

  const handleAddPlayer = () => {
    const trimmed = newPlayerName.trim()
    if (trimmed.length < 2) {
      return
    }

    const player = onAddPlayer(trimmed)
    setSelectedPlayers((current) => [...current, player.id])
    setNewPlayerName('')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/95 shadow-2xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6 p-6">
          <header className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex flex-col">
              <h2 className="text-lg font-semibold text-white">Duplicar {tournament.name}</h2>
              <span className="text-xs uppercase tracking-widest text-slate-500">
                Ajuste a modalidade e os participantes antes de criar o novo campeonato.
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-semibold text-slate-200 transition hover:border-brand-500 hover:text-white"
            >
              Cancelar
            </button>
          </header>

          <label className="flex flex-col gap-2 text-sm text-slate-200">
            Nome do novo campeonato
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white"
              minLength={3}
            />
          </label>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium text-slate-200">Tipo de participação</legend>
            <div className="flex flex-wrap gap-3">
              {(Object.keys(modeLabels) as TournamentMode[]).map((option) => (
                <label
                  key={option}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    mode === option
                      ? 'border-brand-500 bg-brand-600/20 text-white'
                      : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-brand-500/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="duplicate-mode"
                    value={option}
                    checked={mode === option}
                    onChange={() => setMode(option)}
                  />
                  {modeLabels[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium text-slate-200">Formato</legend>
            <div className="flex flex-wrap gap-3">
              {(Object.keys(typeLabels) as TournamentType[]).map((option) => (
                <label
                  key={option}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    type === option
                      ? 'border-brand-500 bg-brand-600/20 text-white'
                      : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-brand-500/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="duplicate-type"
                    value={option}
                    checked={type === option}
                    onChange={() => setType(option)}
                  />
                  {typeLabels[option]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-200">Jogadores ({selectedPlayers.length})</span>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedPlayers(players.map((player) => player.id))}
                  className="rounded-md border border-brand-500/40 px-2 py-1 text-brand-200 hover:border-brand-500"
                >
                  Selecionar todos
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPlayers([])}
                  className="rounded-md border border-slate-700 px-2 py-1 text-slate-300 hover:border-slate-500"
                >
                  Limpar
                </button>
              </div>
            </div>

            <div className="grid gap-2 md:grid-cols-2">
              {players.map((player) => {
                const selected = selectedPlayers.includes(player.id)
                return (
                  <label
                    key={player.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition ${
                      selected
                        ? 'border-brand-500 bg-brand-600/20 text-white'
                        : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:border-brand-500/40'
                    }`}
                  >
                    <span>{player.name}</span>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => togglePlayer(player.id)}
                    />
                  </label>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-200">Adicionar novo jogador</span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={newPlayerName}
                onChange={(event) => setNewPlayerName(event.target.value)}
                placeholder="Nome do jogador"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
              <button
                type="button"
                onClick={handleAddPlayer}
                disabled={newPlayerName.trim().length < 2}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                Adicionar jogador
              </button>
            </div>
          </div>

          <footer className="flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canConfirm}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-700"
            >
              Criar campeonato
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}
