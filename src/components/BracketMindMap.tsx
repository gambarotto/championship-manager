import { useMemo } from 'react'
import type { Match, Player, Tournament } from '@/types'
import { propagateKnownWinners } from '@/lib/knockout'

interface BracketMindMapProps {
  tournament: Tournament
  playersById: Record<string, Player>
  onSelectWinner: (matchId: string, winnerId: string, winnerTeamId?: string) => void
}

interface BracketNode {
  match: Match
  children: Array<{ relation: 'A' | 'B'; node: BracketNode }>
}

const statusBadge = {
  pending: 'À definir',
  'in-progress': 'Rolando',
  completed: 'Encerrado',
} as const

const CARD_WIDTH = 200
const CARD_HEIGHT = 140
const COLUMN_SPACING = 240
const LEAF_SPACING = 220

function buildBracketTree(matches: Match[]): BracketNode | null {
  if (matches.length === 0) {
    return null
  }

  const matchById = new Map<string, Match>()
  const referenced = new Set<string>()

  matches.forEach((match) => {
    matchById.set(match.id, match)
    if (match.sourceA) referenced.add(match.sourceA)
    if (match.sourceB) referenced.add(match.sourceB)
  })

  const rootCandidates = matches.filter((match) => !referenced.has(match.id))
  const rootMatch = rootCandidates.reduce<Match | undefined>((current, candidate) => {
    if (!current) return candidate
    if (candidate.round > current.round) return candidate
    if (candidate.round === current.round && candidate.order < current.order) return candidate
    return current
  }, undefined)

  if (!rootMatch) {
    return null
  }

  const cache = new Map<string, BracketNode>()

  const createNode = (match: Match): BracketNode => {
    const cached = cache.get(match.id)
    if (cached) {
      return cached
    }

    const children: Array<{ relation: 'A' | 'B'; node: BracketNode }> = []

    if (match.sourceA) {
      const left = matchById.get(match.sourceA)
      if (left) {
        children.push({ relation: 'A', node: createNode(left) })
      }
    }

    if (match.sourceB) {
      const right = matchById.get(match.sourceB)
      if (right) {
        children.push({ relation: 'B', node: createNode(right) })
      }
    }

    const node: BracketNode = { match, children }
    cache.set(match.id, node)
    return node
  }

  return createNode(rootMatch)
}

function formatSourceLabel(sourceId: string) {
  const segments = sourceId.split('-')
  const round = segments[segments.length - 2]
  const order = segments[segments.length - 1]
  if (round && order) {
    return `Vencedor Jogo ${round}.${order}`
  }
  return 'Vencedor anterior'
}

interface ParticipantDescriptor {
  label: string
  playerId?: string
  teamId?: string
  auto: boolean
  isBye: boolean
}

function describeParticipant(
  match: Match,
  relation: 'A' | 'B',
  playersById: Record<string, Player>,
  matchLookup: Map<string, Match>,
  tournament: Tournament,
): ParticipantDescriptor {
  // Para campeonatos de duplas
  if (tournament.mode === 'doubles') {
    const teamId = relation === 'A' ? match.teamAId : match.teamBId
    if (teamId) {
      const team = tournament.teams?.find(t => t.id === teamId)
      if (team) {
        const playerNames = team.playerIds.map(pid => playersById[pid]?.name ?? 'Jogador').join(' & ')
        return {
          label: playerNames,
          teamId: team.id,
          auto: false,
          isBye: false,
        }
      }
    }

    const sourceId = relation === 'A' ? match.sourceA : match.sourceB
    if (sourceId) {
      const sourceMatch = matchLookup.get(sourceId)
      const winnerTeamId = sourceMatch?.result?.winnerTeamId

      if (winnerTeamId) {
        const team = tournament.teams?.find(t => t.id === winnerTeamId)
        if (team) {
          const playerNames = team.playerIds.map(pid => playersById[pid]?.name ?? 'Jogador').join(' & ')
          return {
            label: playerNames,
            teamId: team.id,
            auto: true,
            isBye: false,
          }
        }
      }

      return { label: formatSourceLabel(sourceId), auto: true, isBye: false }
    }

    return { label: 'Aguardando...', auto: true, isBye: false }
  }

  // Para campeonatos individuais
  const directId = relation === 'A' ? match.playerAId : match.playerBId
  if (directId) {
    if (directId === '__BYE__') {
      return { label: 'Bye (fictício)', auto: true, isBye: true }
    }

    return {
      label: playersById[directId]?.name ?? 'Jogador',
      playerId: directId,
      auto: false,
      isBye: false,
    }
  }

  const sourceId = relation === 'A' ? match.sourceA : match.sourceB
  if (sourceId) {
    const sourceMatch = matchLookup.get(sourceId)
    const winnerId = sourceMatch?.result?.winnerId

    if (winnerId && winnerId !== '__BYE__') {
      return {
        label: playersById[winnerId]?.name ?? 'Jogador',
        playerId: winnerId,
        auto: true,
        isBye: false,
      }
    }

    if (winnerId === '__BYE__') {
      return { label: 'Bye (fictício)', auto: true, isBye: true }
    }

    return { label: formatSourceLabel(sourceId), auto: true, isBye: false }
  }

  return { label: 'Bye (fictício)', auto: true, isBye: true }
}

interface SideLayoutResult {
  positions: Map<string, { depth: number; y: number }>
  height: number
}

function layoutSide(root: BracketNode | undefined): SideLayoutResult {
  if (!root) {
    return { positions: new Map(), height: CARD_HEIGHT }
  }

  const positions = new Map<string, { depth: number; y: number }>()
  let leafIndex = 0

  const visit = (node: BracketNode, depth: number): number => {
    if (node.children.length === 0) {
      const y = leafIndex * LEAF_SPACING
      positions.set(node.match.id, { depth, y })
      leafIndex += 1
      return y
    }

    const childYs = node.children.map((child) => visit(child.node, depth + 1))
    const y = (Math.min(...childYs) + Math.max(...childYs)) / 2
    positions.set(node.match.id, { depth, y })
    return y
  }

  const rootY = visit(root, 0)
  const allY = Array.from(positions.values()).map((value) => value.y)
  const minY = Math.min(...allY)
  const maxY = Math.max(...allY)
  const center = (minY + maxY) / 2

  positions.forEach((value) => {
    value.y = value.y - center
  })

  const height = Math.max(maxY - minY + CARD_HEIGHT, CARD_HEIGHT)

  // Ensure root keeps centered reference (in case of single match side)
  if (!Number.isFinite(rootY)) {
    positions.set(root.match.id, { depth: 0, y: 0 })
  }

  return { positions, height }
}

function getDepth(node: BracketNode | undefined): number {
  if (!node) {
    return 0
  }
  if (node.children.length === 0) {
    return 1
  }
  return 1 + Math.max(...node.children.map((child) => getDepth(child.node)))
}

interface PositionedMatch {
  node: BracketNode
  x: number
  y: number
}

function collectEdges(node: BracketNode | undefined, edges: Array<{ from: Match; to: Match }>) {
  if (!node) {
    return
  }
  node.children.forEach((child) => {
    edges.push({ from: child.node.match, to: node.match })
    collectEdges(child.node, edges)
  })
}

function registerNodes(node: BracketNode, map: Map<string, BracketNode>) {
  if (map.has(node.match.id)) {
    return
  }

  map.set(node.match.id, node)
  node.children.forEach((child) => registerNodes(child.node, map))
}

export function BracketMindMap({ tournament, playersById, onSelectWinner }: BracketMindMapProps) {
  const resolvedMatches = useMemo(
    () => propagateKnownWinners(tournament.matches.map((match) => ({ ...match }))),
    [tournament.matches],
  )

  const matchLookup = useMemo(() => {
    const lookup = new Map<string, Match>()
    resolvedMatches.forEach((match) => lookup.set(match.id, match))
    return lookup
  }, [resolvedMatches])

  const { nodes, edges, box } = useMemo(() => {
    const tree = buildBracketTree(resolvedMatches)

    if (!tree) {
      return { nodes: [] as PositionedMatch[], edges: [] as Array<{ from: Match; to: Match }>, box: { width: 0, height: 0 } }
    }

    const nodeMap = new Map<string, BracketNode>()
    registerNodes(tree, nodeMap)

    const leftChild = tree.children.find((child) => child.relation === 'A')?.node
    const rightChild = tree.children.find((child) => child.relation === 'B')?.node

    const leftLayout = layoutSide(leftChild)
    const rightLayout = layoutSide(rightChild)

    const leftDepth = getDepth(leftChild)
    const rightDepth = getDepth(rightChild)

    const width = (leftDepth + rightDepth) * COLUMN_SPACING + CARD_WIDTH
    const baseHeight = Math.max(leftLayout.height, rightLayout.height, CARD_HEIGHT)
    const stageHeight = Math.max(baseHeight + 160, 560)

    const centerX = leftDepth * COLUMN_SPACING
    const centerY = stageHeight / 2

    const positioned: PositionedMatch[] = []
    const seen = new Set<string>()

    positioned.push({ node: tree, x: centerX, y: centerY })
    seen.add(tree.match.id)

    leftLayout.positions.forEach((value, matchId) => {
      const depth = value.depth
      const y = centerY + value.y
      const x = centerX - (depth + 1) * COLUMN_SPACING
      const node = nodeMap.get(matchId)
      if (node && !seen.has(node.match.id)) {
        positioned.push({ node, x, y })
        seen.add(node.match.id)
      }
    })

    rightLayout.positions.forEach((value, matchId) => {
      const depth = value.depth
      const y = centerY + value.y
      const x = centerX + COLUMN_SPACING + depth * COLUMN_SPACING
      const node = nodeMap.get(matchId)
      if (node && !seen.has(node.match.id)) {
        positioned.push({ node, x, y })
        seen.add(node.match.id)
      }
    })

    const connectionEdges: Array<{ from: Match; to: Match }> = []
    collectEdges(tree, connectionEdges)

    return { nodes: positioned, edges: connectionEdges, box: { width, height: stageHeight } }
  }, [tournament.matches])

  if (nodes.length === 0) {
    return null
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
      <div className="relative overflow-auto">
        <div className="relative" style={{ width: `${box.width}px`, height: `${box.height}px` }}>
          <svg
            className="absolute left-0 top-0"
            width={box.width}
            height={box.height}
          >
            {edges.map((edge) => {
              const from = nodes.find((entry) => entry.node.match.id === edge.from.id)
              const to = nodes.find((entry) => entry.node.match.id === edge.to.id)

              if (!from || !to) {
                return null
              }

              const fromIsLeft = from.x < to.x

              const startX = fromIsLeft ? from.x + CARD_WIDTH : from.x
              const endX = fromIsLeft ? to.x : to.x + CARD_WIDTH
              const midX = fromIsLeft ? (startX + endX) / 2 : (startX + endX) / 2

              const path = `M ${startX} ${from.y} H ${midX} V ${to.y} H ${endX}`

              return (
                <path
                  key={`${edge.from.id}-${edge.to.id}`}
                  d={path}
                  fill="none"
                  stroke="#475569"
                  strokeWidth={2}
                />
              )
            })}
          </svg>

          {nodes.map(({ node, x, y }) => {
            const isDoublesMode = tournament.mode === 'doubles'
            const hasParticipantsA = isDoublesMode ? Boolean(node.match.teamAId) : Boolean(node.match.playerAId)
            const hasParticipantsB = isDoublesMode ? Boolean(node.match.teamBId) : Boolean(node.match.playerBId)
            const matchResolved = Boolean(
              node.match.result?.winnerId || 
              node.match.result?.winnerTeamId || 
              node.match.result?.draw
            )
            const canSelectWinner =
              !matchResolved &&
              node.match.status !== 'completed' &&
              hasParticipantsA &&
              hasParticipantsB
            const allowOverride = node.match.status === 'completed' && hasParticipantsA && hasParticipantsB && !node.match.result?.draw

            const renderParticipant = (relation: 'A' | 'B') => {
              const participant = describeParticipant(node.match, relation, playersById, matchLookup, tournament)

              if (!participant.playerId && !participant.teamId) {
                return (
                  <div className="flex h-9 items-center justify-between rounded-md border border-slate-700/40 bg-slate-900/30 px-2 text-xs text-slate-400">
                    <span className="rounded border border-slate-600 bg-slate-800 px-1 py-0.5 text-[10px] text-slate-300">Auto</span>
                    <span>{participant.label}</span>
                  </div>
                )
              }

              const isWinner = isDoublesMode
                ? node.match.result?.winnerTeamId === participant.teamId
                : node.match.result?.winnerId === participant.playerId
              const canClick = (canSelectWinner || allowOverride) && !participant.auto

              if (!canClick) {
                return (
                  <span
                    className={`font-medium ${isWinner ? 'text-emerald-300' : 'text-white'}`}
                  >
                    {participant.label}
                  </span>
                )
              }

              return (
                <button
                  type="button"
                  onClick={() => {
                    if (isDoublesMode && participant.teamId) {
                      onSelectWinner(node.match.id, '', participant.teamId)
                    } else if (participant.playerId) {
                      onSelectWinner(node.match.id, participant.playerId)
                    }
                  }}
                  className={`rounded-lg border px-2 py-1 text-left transition ${
                    isWinner
                      ? 'border-emerald-600 bg-emerald-500/20 text-emerald-100 hover:border-emerald-500 hover:bg-emerald-500/30'
                      : 'border-slate-700 bg-slate-800/80 text-white hover:border-brand-500 hover:text-brand-100'
                  }`}
                >
                  {participant.label}
                  {isWinner && allowOverride && (
                    <span className="ml-1 text-[10px] text-emerald-400">✓</span>
                  )}
                </button>
              )
            }

            return (
              <div
                key={node.match.id}
                className="absolute rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 shadow-card"
                style={{ left: `${x}px`, top: `${y - CARD_HEIGHT / 2}px`, width: `${CARD_WIDTH}px` }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest text-slate-400">
                    {statusBadge[node.match.status]}
                  </span>
                  {allowOverride && (
                    <span className="text-[9px] text-amber-400/80" title="Clique nos jogadores para alterar o vencedor">
                      ✎ Editável
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-col gap-1 text-sm">
                  {renderParticipant('A')}
                  <span className="text-xs text-slate-500">vs</span>
                  {renderParticipant('B')}
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                  <span>Rodada {node.match.round}</span>
                  {node.match.result?.draw ? (
                    <span className="rounded bg-slate-700/60 px-1 py-0.5 text-[10px] text-slate-200">
                      Empate
                    </span>
                  ) : node.match.result?.winnerId ? (
                    <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[10px] text-emerald-200">
                      Vitória
                    </span>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
