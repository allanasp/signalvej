/*
 * Signalvej shares its vocabulary with Patchbay (allanasp/patchbay, app/types/patchbay.ts),
 * so a device or a jack can later move between the two without being renamed.
 * SignalType, NormalType, PortDir, Device and BayPoint have the same shape as there.
 */

export type SignalType = 'mic' | 'line' | 'inst' | 'cv' | 'none'
export type NormalType = 'full' | 'half' | 'free'
export type PortDir = 'in' | 'out'

/* Same fields as Patchbay's Device */
export interface Device {
  id: string
  name: string
  short: string
  kind: string
  color: string
  notes: string
}

/* Same fields as Patchbay's PatchPoint, minus the notes */
export interface BayPoint {
  id: string
  label: string
  shorthand: string
  sig: SignalType
  norm: NormalType
  deviceId?: string
  port?: string
  dir?: PortDir
}

/* Levels a teacher talks about. Patchbay only needs the first ones */
export type Level = 'mic' | 'inst' | 'line' | 'speaker' | 'sound'

export type ViewGroup = 'insert' | 'send'
export type ViewMode = 'all' | ViewGroup

export type TheoryId = 'niveauer' | 'decibel' | 'balanceret' | 'impedans' | 'serie' | 'fase' | 'digital'

export interface Box { x: number, y: number, w: number, h: number }

/* A device or a block on the channel strip, as it is drawn and explained */
export interface Unit extends Device {
  box: Box
  levelIn: Level | null
  levelOut: Level | null
  summary: string
  points: string[]
  groups: ViewGroup[]
  theory: TheoryId[]
  /* Drawn as a rack unit with screws, or as a block on the board */
  look: 'rack' | 'block' | 'source'
}

/* cable: between devices. trace: printed inside a device or the desk. hidden: only a path for the pulses */
export type SegmentKind = 'cable' | 'trace' | 'patch' | 'hidden'

export interface Segment {
  id: string
  d: string
  kind: SegmentKind
  /* The unit the signal reaches at the end */
  to: string
  groups: ViewGroup[]
  tag?: { x: number, y: number, text: string }
}

export type PulseKind = 'dry' | 'pre' | 'post' | 'patch'

export interface Route {
  kind: PulseKind
  segments: string[]
}

/* What the person has set in the controls */
export interface RigState {
  cable: boolean
  normal: 'half' | 'full'
  mute: boolean
  fader: number
  gain: number
}

/* ---------- The editable board ---------- */

/* What a kind of unit does to the signal. The catalog and the presets both use it */
export type NodeRole =
  | 'source' /* starts a signal */
  | 'passive' /* passes the level on unchanged, like a stagebox */
  | 'patchbay' /* passive, with a normal that a patch cord can break */
  | 'process' /* takes one level in and gives one level out */
  | 'mute'
  | 'fader'
  | 'aux' /* takes a copy, pre or post fader */
  | 'wet' /* a reverb or delay: only the effect comes out */
  | 'sink' /* the signal ends here */

export interface Port { id: string, x: number, y: number, label?: string }

/* A unit on the board. x and y are the top left corner in the board's own units */
export interface BoardNode {
  id: string
  type: string
  name: string
  short: string
  x: number
  y: number
  w: number
  h: number
  look: 'rack' | 'block' | 'source'
  role: NodeRole
  /* The level the unit is built for. null takes anything */
  levelIn: Level | null
  levelOut: Level | null
  /* Extra levels the input also takes without a warning */
  accepts?: Level[]
  summary: string
  points: string[]
  theory: TheoryId[]
  groups: ViewGroup[]
  /* Settings the person can change on the unit */
  on: boolean
  muted?: boolean
  level?: number
  aux?: 'pre' | 'post'
  /* Ports in the unit's own coordinates. Default: in on the left, out on the right */
  ins?: Port[]
  outs?: Port[]
  /* Where a preset placed it. Hand-drawn cables are only used while it stays there */
  home?: { x: number, y: number }
  added?: boolean
}

export interface BoardEdge {
  id: string
  from: string
  fromPort?: string
  to: string
  toPort?: string
  kind: 'cable' | 'trace'
  groups: ViewGroup[]
  /* A hand-drawn path from a preset, in board coordinates */
  d?: string
  tag?: { x: number, y: number, text: string }
  tap?: { x: number, y: number, label: string }
}

export interface Board {
  preset: string
  nodes: BoardNode[]
  edges: BoardEdge[]
}
