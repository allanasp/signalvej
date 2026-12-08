import type { Board, BoardEdge, BoardNode, NodeRole, Port } from '~/types/signalvej'
import { UNITS } from '~/data/rig'

export interface Preset {
  id: string
  name: string
  description: string
  bands: { y: number, label: string }[]
  strips: { x: number, y: number, w: number, h: number }[]
  build: () => Board
}

/* What each unit in the studio preset does to the signal */
const ROLE: Record<string, NodeRole> = {
  mic: 'source', sb: 'passive', pb: 'patchbay', pre2: 'process', pre1: 'process',
  in: 'process', hpf: 'process', ins: 'passive', comp: 'process', eq: 'process',
  aux2: 'aux', hp: 'sink', mute: 'mute', fader: 'fader', aux1: 'aux', rev: 'wet',
  ret: 'process', pan: 'process', bus: 'process', master: 'process', spk: 'sink',
}

const TYPE: Record<string, string> = {
  mic: 'mic', sb: 'stagebox', pb: 'patchbay', pre2: 'preamp', pre1: 'preamp', in: 'input',
  hpf: 'hpf', ins: 'insert', comp: 'comp', eq: 'eq', aux2: 'aux-pre', hp: 'phones', mute: 'mute',
  fader: 'fader', aux1: 'aux-post', rev: 'reverb', ret: 'return', pan: 'pan', bus: 'bus',
  master: 'master', spk: 'monitor',
}

/* Ports in each unit's own coordinates. The channel blocks take the signal through their middle */
function mid(w: number, h: number): { ins: Port[], outs: Port[] } {
  return { ins: [{ id: 'in', x: w / 2, y: h / 2 }], outs: [{ id: 'out', x: w / 2, y: h / 2 }] }
}

const PORTS: Record<string, { ins: Port[], outs: Port[] }> = {
  mic: { ins: [], outs: [{ id: 'out', x: 130, y: 55 }] },
  sb: { ins: [{ id: 'in', x: 0, y: 65 }], outs: [{ id: 'out', x: 170, y: 65 }] },
  pb: {
    ins: [{ id: 'in', x: 0, y: 105 }],
    outs: [{ id: 'out1', x: 240, y: 188, label: 'Til preamp 1' }, { id: 'out2', x: 240, y: 165, label: 'Til preamp 2' }],
  },
  pre2: { ins: [{ id: 'in', x: 0, y: 45 }], outs: [{ id: 'out', x: 180, y: 45 }] },
  pre1: { ins: [{ id: 'in', x: 0, y: 40 }], outs: [{ id: 'out', x: 180, y: 40 }] },
  in: { ins: [{ id: 'in', x: 65, y: 0 }], outs: [{ id: 'out', x: 65, y: 32 }] },
  hpf: mid(100, 64),
  ins: { ins: [{ id: 'in', x: 40, y: 32 }], outs: [{ id: 'out', x: 40, y: 32 }] },
  comp: mid(140, 66),
  eq: mid(100, 64),
  aux2: mid(120, 60),
  hp: { ins: [{ id: 'in', x: 60, y: 30 }], outs: [] },
  mute: mid(80, 64),
  fader: mid(120, 64),
  aux1: mid(120, 60),
  rev: mid(120, 60),
  ret: mid(120, 60),
  pan: mid(90, 64),
  bus: mid(120, 64),
  master: mid(110, 64),
  spk: { ins: [{ id: 'in', x: 60, y: 40 }], outs: [] },
}

/* The order the guided walk follows. pre2 comes last, it is a side road */
const ORDER = ['mic', 'sb', 'pb', 'pre1', 'in', 'hpf', 'ins', 'comp', 'eq', 'aux2', 'hp', 'mute', 'fader', 'aux1', 'rev', 'ret', 'pan', 'bus', 'master', 'spk', 'pre2']

function studioNodes(): BoardNode[] {
  return ORDER.map((id) => {
    const u = UNITS.find(x => x.id === id)!
    const role = ROLE[id]!
    const ports = PORTS[id]!
    return {
      id, type: TYPE[id]!, name: u.name, short: u.short,
      x: u.box.x, y: u.box.y, w: u.box.w, h: u.box.h, look: u.look, role,
      levelIn: u.levelIn, levelOut: u.levelOut,
      summary: u.summary, points: [...u.points], theory: [...u.theory], groups: [...u.groups],
      on: true,
      muted: role === 'mute' ? false : undefined,
      level: role === 'fader' ? 75 : undefined,
      aux: id === 'aux2' ? 'pre' : id === 'aux1' ? 'post' : undefined,
      ins: ports.ins.map(p => ({ ...p })),
      outs: ports.outs.map(p => ({ ...p })),
      home: { x: u.box.x, y: u.box.y },
    }
  })
}

function studioEdges(): BoardEdge[] {
  const e = (id: string, from: string, to: string, d: string, kind: BoardEdge['kind'], extra: Partial<BoardEdge> = {}): BoardEdge =>
    ({ id, from, to, d, kind, groups: [], ...extra })
  return [
    e('mic-sb', 'mic', 'sb', 'M170,145 C200,145 200,145 230,145', 'cable', { tag: { x: 200, y: 128, text: 'MIC' } }),
    e('sb-pb', 'sb', 'pb', 'M400,145 C435,145 435,145 470,145', 'cable', { tag: { x: 435, y: 128, text: 'MIC' } }),
    e('pb-pre1', 'pb', 'pre1', 'M710,228 C750,228 750,205 790,205', 'cable', { fromPort: 'out1' }),
    e('pb-pre2', 'pb', 'pre2', 'M710,205 C750,205 750,95 790,95', 'cable', { fromPort: 'out2' }),
    e('pre1-in', 'pre1', 'in', 'M970,205 C1060,205 1060,285 960,285 L200,285 C125,285 125,300 125,353', 'cable', { tag: { x: 1010, y: 268, text: 'LINE' } }),
    e('in-hpf', 'in', 'hpf', 'M125,385 H280', 'trace'),
    e('hpf-ins', 'hpf', 'ins', 'M280,385 H410', 'trace', { groups: ['insert'] }),
    e('ins-comp', 'ins', 'comp', 'M410,385 V545 H430', 'cable', { groups: ['insert'], tag: { x: 380, y: 470, text: 'SEND' } }),
    e('comp-eq', 'comp', 'eq', 'M430,545 H450 V385 H580', 'cable', { groups: ['insert'], tag: { x: 484, y: 470, text: 'RETUR' } }),
    e('eq-aux2', 'eq', 'aux2', 'M580,385 H670 V550', 'trace', { groups: ['send'], tag: { x: 670, y: 470, text: 'PRE' }, tap: { x: 670, y: 385, label: 'PRE' } }),
    e('aux2-hp', 'aux2', 'hp', 'M670,550 V660', 'cable', { groups: ['send'] }),
    e('eq-mute', 'eq', 'mute', 'M580,385 H750', 'trace'),
    e('mute-fader', 'mute', 'fader', 'M750,385 H890', 'trace'),
    e('fader-aux1', 'fader', 'aux1', 'M890,385 H990 V550', 'trace', { groups: ['send'], tag: { x: 990, y: 470, text: 'POST' }, tap: { x: 990, y: 385, label: 'POST' } }),
    e('aux1-rev', 'aux1', 'rev', 'M990,550 V660', 'cable', { groups: ['send'] }),
    e('rev-ret', 'rev', 'ret', 'M990,660 H1220', 'cable', { groups: ['send'], tag: { x: 1105, y: 643, text: 'WET' } }),
    e('ret-bus', 'ret', 'bus', 'M1220,660 V385', 'trace', { groups: ['send'] }),
    e('fader-pan', 'fader', 'pan', 'M890,385 H1075', 'trace'),
    e('pan-bus', 'pan', 'bus', 'M1075,385 H1220', 'trace'),
    e('bus-master', 'bus', 'master', 'M1220,385 H1375', 'trace'),
    e('master-spk', 'master', 'spk', 'M1375,385 H1530', 'cable'),
  ]
}

export const PRESETS: Preset[] = [
  {
    id: 'studie',
    name: 'Studie: mic til monitor',
    description: 'Mic A gennem stageboks, patchbay og preamp ind i kanal 1, med kompressor på insert, medhør pre-fader og rumklang post-fader.',
    bands: [
      { y: 18, label: 'Rum og rack' },
      { y: 318, label: 'Kanal 1 på pulten' },
      { y: 492, label: 'Busser og udgange' },
    ],
    strips: [{ x: 30, y: 335, w: 1575, h: 100 }],
    build: () => ({ preset: 'studie', nodes: studioNodes(), edges: studioEdges() }),
  },
  {
    id: 'tom',
    name: 'Tom tavle',
    description: 'Byg din egen signalvej fra bunden.',
    bands: [],
    strips: [],
    build: () => ({ preset: 'tom', nodes: [], edges: [] }),
  },
]

export function presetById(id: string): Preset {
  return PRESETS.find(p => p.id === id) ?? PRESETS[0]!
}

/* Local paths inside the studio patchbay, drawn from its top left corner */
export const BAY = {
  jacks: { top: [{ x: 75, y: 65 }, { x: 170, y: 65 }], btm: [{ x: 75, y: 135 }, { x: 170, y: 135 }] },
  inToTop: 'M0,105 H35 V65 H75',
  normal: 'M75,65 V135',
  out1: 'M75,135 V188 H240',
  cord: 'M75,65 C90,132 155,100 170,135',
  out2: 'M170,135 V165 H240',
}
