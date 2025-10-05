import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { SetupPage } from '@/pages/SetupPage'
import { TournamentListPage } from '@/pages/TournamentListPage'
import { TournamentDetailPage } from '@/pages/TournamentDetailPage'
import { useTournamentStore } from '@/context/TournamentContext'

export default function App() {
  const { feedback } = useTournamentStore()

  const linkStyles = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-600 text-white'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-slate-950">
      <header className="border-b border-slate-900 bg-slate-950/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-white">Gerenciador de Campeonatos</h1>
            <p className="max-w-3xl text-sm text-slate-300">
              Configure jogadores, acompanhe campeonatos simultâneos e visualize chaveamentos sem conflitos.
            </p>
          </div>

          <nav className="flex gap-2">
            <NavLink to="/" className={linkStyles} end>
              Configuração
            </NavLink>
            <NavLink to="/tournaments" className={linkStyles}>
              Campeonatos
            </NavLink>
          </nav>

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                feedback.kind === 'warning'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-brand-500/40 bg-brand-500/10 text-brand-100'
              }`}
            >
              {feedback.message}
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 bg-slate-950">
        <Routes>
          <Route path="/" element={<SetupPage />} />
          <Route path="/tournaments" element={<TournamentListPage />} />
          <Route path="/tournaments/:tournamentId" element={<TournamentDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-900/80 bg-slate-950/70">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 text-xs text-slate-500">
          <span>Pronto para exportar com Capacitor quando você estiver.</span>
          <span>&copy; {new Date().getFullYear()} Championship Manager</span>
        </div>
      </footer>
    </div>
  )
}
