import type { Component } from 'vue'
import {
  ArrowLeftRight, AudioLines, Binary, Cable, ChevronsUp, CircleDot, Disc3, FoldVertical, Funnel, Gauge,
  Guitar, Headphones, KeyboardMusic, LayoutTemplate, LogIn, Merge, Mic, MoveHorizontal, Plug, Repeat2,
  Server, SlidersHorizontal, SlidersVertical, Speaker, Split, Undo2, Volume2, VolumeX, Waves, Zap,
} from 'lucide-vue-next'

/* One line icon per kind of unit, the same set as the toolbar */
const BY_TYPE: Record<string, Component> = {
  'mic': Mic,
  'guitar': Guitar,
  'synth': KeyboardMusic,
  'di': Plug,
  'stagebox': Server,
  'patchbay': Cable,
  'preamp': ChevronsUp,
  'poweramp': Zap,
  'input': LogIn,
  'hpf': Funnel,
  'gate': CircleDot,
  'insert': ArrowLeftRight,
  'comp': FoldVertical,
  'eq': AudioLines,
  'mute': VolumeX,
  'fader': SlidersVertical,
  'aux-pre': Split,
  'aux-post': Split,
  'reverb': Waves,
  'delay': Repeat2,
  'return': Undo2,
  'pan': MoveHorizontal,
  'bus': Merge,
  'master': Gauge,
  'adc': Binary,
  'monitor': Speaker,
  'passive': Volume2,
  'phones': Headphones,
  'recorder': Disc3,
}

export function iconFor(type: string): Component {
  return BY_TYPE[type] ?? SlidersHorizontal
}

/* The toolbar's groups, in the catalog's order */
export const GROUP_ICON: Record<string, Component> = {
  'Kilder': Mic,
  'Forbindelser': Cable,
  'Forstærkning': ChevronsUp,
  'Kanal og effekter': SlidersVertical,
  'Udgange': Speaker,
}

export const PRESET_ICON = LayoutTemplate
