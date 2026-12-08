import type { Board, BoardEdge, BoardNode, Level, Port, PulseKind, RigState } from '~/types/signalvej'
import { LEVEL_NAME, VIEW, gainState } from '~/data/rig'
import { BAY } from '~/data/presets'

/* ---------- Geometry ---------- */

/* Moves an absolute path (M, L, H, V, C) by dx, dy */
export function offsetPath(d: string, dx: number, dy: number): string {
  const parts = d.match(/[MLHVC][^MLHVC]*/g) ?? []
  const r = (v: number) => Math.round(v * 10) / 10
  return parts.map((part) => {
    const cmd = part[0]!
    const nums = (part.slice(1).match(/-?\d*\.?\d+/g) ?? []).map(Number)
    if (cmd === 'H') return `H${nums.map(n => r(n + dx)).join(' ')}`
    if (cmd === 'V') return `V${nums.map(n => r(n + dy)).join(' ')}`
    const pairs: string[] = []
    for (let i = 0; i + 1 < nums.length; i += 2) pairs.push(`${r(nums[i]! + dx)},${r(nums[i + 1]! + dy)}`)
    return `${cmd}${pairs.join(' ')}`
  }).join(' ')
}

export function insOf(n: BoardNode): Port[] {
  if (n.ins) return n.ins
  return n.role === 'source' ? [] : [{ id: 'in', x: 0, y: n.h / 2 }]
}

export function outsOf(n: BoardNode): Port[] {
  if (n.outs) return n.outs
  return n.role === 'sink' ? [] : [{ id: 'out', x: n.w, y: n.h / 2 }]
}

function portAbs(n: BoardNode, ports: Port[], id?: string): { x: number, y: number } {
  const p = ports.find(q => q.id === id) ?? ports[0] ?? { x: n.w / 2, y: n.h / 2 }
  return { x: n.x + p.x, y: n.y + p.y }
}

export function atHome(n: BoardNode): boolean {
  return !!n.home && n.home.x === n.x && n.home.y === n.y
}

/* A hand-drawn cable keeps its shape while both ends stay where the preset put them */
export function edgePath(e: BoardEdge, byId: Map<string, BoardNode>): string {
  const a = byId.get(e.from)
  const b = byId.get(e.to)
  if (!a || !b) return ''
  if (e.d && atHome(a) && atHome(b)) return e.d
  const p = portAbs(a, outsOf(a), e.fromPort)
  const q = portAbs(b, insOf(b), e.toPort)
  if (q.x < p.x + 40) {
    /* Going back to the left: run below both units instead of through them */
    const my = Math.max(a.y + a.h, b.y + b.h) + 30
    const mx = (p.x + q.x) / 2
    return `M${p.x},${p.y} C${p.x + 70},${p.y} ${p.x + 70},${my} ${mx},${my} S${q.x - 70},${q.y} ${q.x},${q.y}`
  }
  const dx = Math.max(60, Math.abs(q.x - p.x) / 2)
  return `M${p.x},${p.y} C${p.x + dx},${p.y} ${q.x - dx},${q.y} ${q.x},${q.y}`
}

export function usesHandPath(e: BoardEdge, byId: Map<string, BoardNode>): boolean {
  const a = byId.get(e.from)
  const b = byId.get(e.to)
  return !!(e.d && a && b && atHome(a) && atHome(b))
}

export function boardHeight(board: Board): number {
  return Math.max(VIEW.h, ...board.nodes.map(n => n.y + n.h + 50))
}

/* The nearest free place for a unit of size w × h, close to (tx, ty) */
export function freeSpot(board: Board, w: number, h: number, tx: number, ty: number): { x: number, y: number } {
  const pad = 24
  const maxY = boardHeight(board) + 200
  let best: { x: number, y: number } | null = null
  let bestD = Infinity
  for (let y = 40; y < maxY; y += 20) {
    for (let x = 40; x + w < VIEW.w - 20; x += 20) {
      const hit = board.nodes.some(n => x < n.x + n.w + pad && x + w + pad > n.x && y < n.y + n.h + pad && y + h + pad > n.y)
      if (hit) continue
      const d = Math.hypot(x + w / 2 - tx, y + h / 2 - ty)
      if (d < bestD) {
        bestD = d
        best = { x, y }
      }
    }
  }
  return best ?? { x: 40, y: maxY }
}

/* ---------- Flow ---------- */

export interface Leg {
  d: string
  /* The unit the pulse reaches at the end of this leg */
  flash?: string
  kind?: PulseKind
  wet?: boolean
  gain?: 'lav' | 'klip'
  scale?: number
}

export interface Flow {
  live: Set<string>
  liveEdges: Set<string>
  routes: Leg[][]
  /* What reaches each unit's input */
  incoming: Map<string, Level | null>
  warnings: Map<string, string>
  /* Why a unit stops the signal */
  stops: Map<string, 'muted' | 'slukket' | 'fader'>
  normalBroken: boolean
}

const MAX_ROUTES = 80

export function levelWarning(n: BoardNode, level: Level | null): string | null {
  if (!level || !n.levelIn || n.role === 'passive' || n.role === 'patchbay' || n.role === 'source') return null
  if (level === n.levelIn || n.accepts?.includes(level)) return null
  const want = n.levelIn
  if (level === 'speaker') return 'Højttalerniveau ind i en indgang, der ikke er bygget til det. Det kan ødelægge udstyret.'
  if (want === 'speaker') return `Passive højttalere skal have højttalerniveau fra en effektforstærker. ${LEVEL_NAME[level]} er for svagt.`
  if (level === 'mic' && want === 'line') return 'Mic-niveau ind i en line-indgang er for svagt. Signalet skal gennem en preamp først.'
  if (level === 'line' && want === 'mic') return 'Line-niveau ind i en mic-indgang er for kraftigt. Brug en line-indgang eller en pad.'
  if (level === 'inst') return 'Instrumentniveau har høj udgangsimpedans. Brug en DI-boks eller en Hi-Z-indgang.'
  if (want === 'inst') return `${LEVEL_NAME[level]} ind i en enhed, der er bygget til instrument- og line-niveau.`
  return `${LEVEL_NAME[level]} passer ikke til en indgang, der er bygget til ${LEVEL_NAME[want].toLowerCase()}.`
}

function faderOf(n: BoardNode, rig: RigState): number {
  return n.id === 'fader' ? rig.fader : (n.level ?? 75)
}

function mutedOf(n: BoardNode, rig: RigState): boolean {
  return n.id === 'mute' ? rig.mute : !!n.muted
}

export function computeFlow(board: Board, rig: RigState): Flow {
  const byId = new Map(board.nodes.map(n => [n.id, n]))
  const flow: Flow = {
    live: new Set(), liveEdges: new Set(), routes: [],
    incoming: new Map(), warnings: new Map(), stops: new Map(),
    normalBroken: rig.cable && rig.normal === 'full',
  }

  interface Pending { kind?: PulseKind, wet?: boolean, gain?: 'lav' | 'klip', scale?: number }

  function push(legs: Leg[], leg: Leg, pending: Pending): Pending {
    if (!leg.d) return pending
    legs.push({ ...pending, ...leg })
    return {}
  }

  function visit(n: BoardNode, inPort: string | undefined, level: Level | null, legs: Leg[], path: Set<string>, pending: Pending) {
    if (flow.routes.length >= MAX_ROUTES) return
    flow.live.add(n.id)
    if (!flow.incoming.has(n.id)) flow.incoming.set(n.id, level)
    const warn = levelWarning(n, level)
    if (warn) flow.warnings.set(n.id, warn)

    const end = () => flow.routes.push(legs)
    if (n.role !== 'source' && !n.on) {
      flow.stops.set(n.id, 'slukket')
      return end()
    }
    if (n.role === 'mute' && mutedOf(n, rig)) {
      flow.stops.set(n.id, 'muted')
      return end()
    }
    if (n.role === 'fader' && faderOf(n, rig) <= 0) {
      flow.stops.set(n.id, 'fader')
      return end()
    }
    if (n.role === 'sink') return end()

    const outLevel = n.role === 'passive' || n.role === 'patchbay' ? level : (n.levelOut ?? level)

    /* What the next legs carry after this unit */
    const after: Pending = { ...pending }
    if (n.role === 'aux') after.kind = n.aux === 'pre' ? 'pre' : 'post'
    if (n.role === 'wet') after.wet = true
    if (n.id === 'in') {
      const g = gainState(rig.gain)
      if (g !== 'sund') after.gain = g
    }
    if (n.role === 'fader') after.scale = 0.45 + 0.55 * (faderOf(n, rig) / 100)

    const inAbs = portAbs(n, insOf(n), inPort)
    let went = false
    for (const port of outsOf(n)) {
      /* The internal way from the input to this output */
      const inner: Leg[] = []
      if (n.role === 'patchbay') {
        const o = (d: string) => offsetPath(d, n.x, n.y)
        if (port.id === 'out1') {
          if (flow.normalBroken) continue
          inner.push({ d: o(BAY.inToTop) }, { d: o(BAY.normal) }, { d: o(BAY.out1) })
        }
        else {
          if (!rig.cable) continue
          inner.push({ d: o(BAY.inToTop) }, { d: o(BAY.cord), kind: 'patch' }, { d: o(BAY.out2) })
        }
      }
      else if (n.role !== 'source') {
        const outAbs = portAbs(n, [port], port.id)
        if (outAbs.x !== inAbs.x || outAbs.y !== inAbs.y) inner.push({ d: `M${inAbs.x},${inAbs.y} L${outAbs.x},${outAbs.y}` })
      }

      const edges = board.edges.filter(e => e.from === n.id && (e.fromPort ?? outsOf(n)[0]?.id) === port.id)
      const baseLegs = [...legs]
      let p: Pending = { ...after }
      for (const leg of inner) p = push(baseLegs, leg, p)
      if (!edges.length) {
        if (inner.length) {
          flow.routes.push(baseLegs)
          went = true
        }
        continue
      }
      for (const e of edges) {
        const next = byId.get(e.to)
        if (!next || path.has(next.id)) continue
        flow.liveEdges.add(e.id)
        const nl = [...baseLegs]
        const np = push(nl, { d: edgePath(e, byId), flash: next.id }, { ...p })
        went = true
        visit(next, e.toPort, outLevel, nl, new Set([...path, next.id]), np)
      }
    }
    if (!went) end()
  }

  for (const n of board.nodes) {
    if (n.role === 'source') visit(n, undefined, n.levelOut, [], new Set([n.id]), {})
  }
  return flow
}

/* ---------- The guided walk ---------- */

/* Units in signal order: a unit comes after everything that feeds it. Ties follow the list */
export function walkOrder(board: Board): string[] {
  const rank = new Map(board.nodes.map((n, i) => [n.id, i]))
  for (const n of board.nodes) {
    if (!n.added) continue
    const pred = board.edges.find(e => e.to === n.id)
    if (pred && rank.has(pred.from)) rank.set(n.id, rank.get(pred.from)! + 0.5)
  }
  const indeg = new Map(board.nodes.map(n => [n.id, 0]))
  for (const e of board.edges) if (indeg.has(e.to) && indeg.has(e.from)) indeg.set(e.to, indeg.get(e.to)! + 1)
  const ready = board.nodes.filter(n => indeg.get(n.id) === 0).map(n => n.id)
  const out: string[] = []
  while (ready.length) {
    ready.sort((a, b) => rank.get(a)! - rank.get(b)!)
    const id = ready.shift()!
    out.push(id)
    for (const e of board.edges) {
      if (e.from !== id || !indeg.has(e.to)) continue
      const d = indeg.get(e.to)! - 1
      indeg.set(e.to, d)
      if (d === 0) ready.push(e.to)
    }
  }
  /* Units in a loop never reach zero. They go last, in list order */
  for (const n of board.nodes) if (!out.includes(n.id)) out.push(n.id)
  return out
}
