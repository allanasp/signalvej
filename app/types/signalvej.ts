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
