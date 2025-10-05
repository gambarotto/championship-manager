import { useMemo } from 'react'
import type { Player } from '@/types'

interface PlayerSetupProps {
  players: Player[]
  onSetCount: (count: number) => void
  onChangePlayerName: (playerId: string, name: string) => void
}

export function PlayerSetup({ players, onSetCount, onChangePlayerName }: PlayerSetupProps) {
  const playerCount = players.length

  const helperText = useMemo(() => {
    if (playerCount < 2) {
      return 'Informe pelo menos dois participantes para iniciar um campeonato.'
    }

    if (playerCount % 2 === 1) {
      return 'Para mata-mata, adicionaremos um bye automático para equilibrar o chaveamento.'
    }

    return 'Número de participantes pronto para configurar campeonatos.'
  }, [playerCount])

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-card backdrop-blur">
      <header className="flex flex-col gap-2 pb-4">
        <h2 className="text-xl font-semibold text-white">Jogadores</h2>
        <p className="text-sm text-slate-300">
          Ajuste o número de participantes e personalize os nomes. Essas informações serão compartilhadas entre todos os campeonatos.
        </p>
      </header>

      <div className="flex flex-col gap-4">
        <label className="flex w-full max-w-xs flex-col text-sm text-slate-200">
          Número de jogadores
          <input
            className="mt-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-base shadow-inner"
            type="number"
            min={2}
            value={playerCount}
            onChange={(event) => onSetCount(Number(event.target.value))}
          />
        </label>

        <p className="text-xs text-slate-400">{helperText}</p>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {players.map((player, index) => (
            <label
              key={player.id}
              className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-sm"
            >
              <span className="text-slate-300">Jogador {index + 1}</span>
              <input
                className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-base"
                value={player.name}
                onChange={(event) => onChangePlayerName(player.id, event.target.value)}
                placeholder={`Jogador ${index + 1}`}
              />
            </label>
          ))}
        </div>
      </div>
    </section>
  )
}
