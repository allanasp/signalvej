import type { BoardNode, Level, NodeRole, TheoryId } from '~/types/signalvej'

/* A kind of unit the person can put on the board */
export interface CatalogItem {
  type: string
  group: string
  name: string
  short: string
  w: number
  h: number
  look: BoardNode['look']
  role: NodeRole
  levelIn: Level | null
  levelOut: Level | null
  accepts?: Level[]
  aux?: 'pre' | 'post'
  summary: string
  points: string[]
  theory: TheoryId[]
}

export const CATALOG: CatalogItem[] = [
  /* Kilder */
  {
    type: 'mic', group: 'Kilder', name: 'Mikrofon', short: 'MIC', w: 130, h: 80, look: 'source', role: 'source',
    levelIn: 'sound', levelOut: 'mic',
    summary: 'Mikrofonen omsætter lydtryk til en meget lille spænding på mic-niveau.',
    points: ['En kondensatormikrofon skal have strøm, typisk 48 V fantomføde fra preampen.'],
    theory: ['niveauer', 'balanceret'],
  },
  {
    type: 'guitar', group: 'Kilder', name: 'Elguitar eller bas', short: 'GUITAR', w: 130, h: 80, look: 'source', role: 'source',
    levelIn: null, levelOut: 'inst',
    summary: 'Pickupperne giver instrumentniveau: et svagt signal med høj udgangsimpedans.',
    points: ['Skal ind i en Hi-Z-indgang eller gennem en DI-boks, før det kan gå i en mic-indgang.'],
    theory: ['niveauer', 'impedans'],
  },
  {
    type: 'synth', group: 'Kilder', name: 'Synth eller keyboard', short: 'SYNTH', w: 130, h: 80, look: 'source', role: 'source',
    levelIn: null, levelOut: 'line',
    summary: 'Et elektronisk instrument sender typisk line-niveau ud.',
    points: ['Mange synths har ubalancerede udgange. På lange kabler kan en DI-boks hjælpe mod brum.'],
    theory: ['niveauer', 'balanceret'],
  },

  /* Forbindelser */
  {
    type: 'di', group: 'Forbindelser', name: 'DI-boks', short: 'DI', w: 110, h: 64, look: 'rack', role: 'process',
    levelIn: 'inst', levelOut: 'mic', accepts: ['line'],
    summary: 'DI-boksen gør et instrument- eller line-signal til et balanceret signal på mic-niveau.',
    points: [
      'Så kan signalet gå ind i en mic-indgang og klare et langt kabel.',
      'Mange DI-bokse har ground lift, som kan fjerne brum fra en jordsløjfe.',
    ],
    theory: ['impedans', 'balanceret'],
  },
  {
    type: 'stagebox', group: 'Forbindelser', name: 'Stageboks', short: 'STGBX', w: 140, h: 80, look: 'rack', role: 'passive',
    levelIn: null, levelOut: null,
    summary: 'En passiv stageboks er stik og ledninger. Den sender signalet videre uden at ændre niveauet.',
    points: [],
    theory: ['balanceret'],
  },

  /* Forstærkning */
  {
    type: 'preamp', group: 'Forstærkning', name: 'Preamp', short: 'PRE', w: 150, h: 72, look: 'rack', role: 'process',
    levelIn: 'mic', levelOut: 'line',
    summary: 'Preampen løfter mic-signalet op til line-niveau.',
    points: ['Gain er første trin i gain-staging. For lidt giver støj, for meget giver klip.'],
    theory: ['niveauer', 'decibel'],
  },
  {
    type: 'poweramp', group: 'Forstærkning', name: 'Effektforstærker', short: 'POWER', w: 150, h: 72, look: 'rack', role: 'process',
    levelIn: 'line', levelOut: 'speaker',
    summary: 'Effektforstærkeren løfter line-niveau op til højttalerniveau, som kan drive passive højttalere.',
    points: ['Udgangen må aldrig sendes ind i en mic- eller line-indgang.'],
    theory: ['niveauer'],
  },

  /* Kanal */
  {
    type: 'hpf', group: 'Kanal og effekter', name: 'High-pass filter', short: 'HPF', w: 100, h: 64, look: 'block', role: 'process',
    levelIn: 'line', levelOut: 'line',
    summary: 'Filteret dæmper de dybe frekvenser og lader de høje passere.',
    points: [], theory: ['serie'],
  },
  {
    type: 'gate', group: 'Kanal og effekter', name: 'Gate', short: 'GATE', w: 100, h: 64, look: 'rack', role: 'process',
    levelIn: 'line', levelOut: 'line',
    summary: 'En gate lukker for signalet, når det er under threshold, så støj og overhør mellem toner bliver dæmpet.',
    points: ['Den sidder i serie: hele signalet går igennem den.'], theory: ['serie'],
  },
  {
    type: 'comp', group: 'Kanal og effekter', name: 'Kompressor', short: 'COMP', w: 120, h: 64, look: 'rack', role: 'process',
    levelIn: 'line', levelOut: 'line',
    summary: 'Kompressoren dæmper de kraftigste dele af signalet, når de går over threshold.',
    points: ['Sidder den på et insert, går hele signalet igennem den.'], theory: ['serie'],
  },
  {
    type: 'eq', group: 'Kanal og effekter', name: 'EQ', short: 'EQ', w: 100, h: 64, look: 'block', role: 'process',
    levelIn: 'line', levelOut: 'line',
    summary: 'EQ former frekvenserne: den løfter eller sænker bas, mellemtone og diskant.',
    points: [], theory: ['serie'],
  },
  {
    type: 'mute', group: 'Kanal og effekter', name: 'Mute', short: 'MUTE', w: 80, h: 64, look: 'block', role: 'mute',
    levelIn: 'line', levelOut: 'line',
    summary: 'Mute afbryder signalet videre. Alt efter den bliver tavst.',
    points: [], theory: ['serie'],
  },
  {
    type: 'fader', group: 'Kanal og effekter', name: 'Fader', short: 'FADER', w: 120, h: 64, look: 'block', role: 'fader',
    levelIn: 'line', levelOut: 'line',
    summary: 'Faderen styrer, hvor meget der går videre. Helt nede er der intet signal efter den.',
    points: [], theory: ['decibel'],
  },
  {
    type: 'aux-pre', group: 'Kanal og effekter', name: 'Aux send (pre-fader)', short: 'AUX PRE', w: 120, h: 60, look: 'block', role: 'aux', aux: 'pre',
    levelIn: 'line', levelOut: 'line',
    summary: 'Et pre-fader send tager en kopi, der ikke følger kanalens fader. Typisk til medhør.',
    points: ['Forbind det til et sted før faderen, så det er en kopi og ikke en del af hovedvejen.'], theory: ['serie'],
  },
  {
    type: 'aux-post', group: 'Kanal og effekter', name: 'Aux send (post-fader)', short: 'AUX POST', w: 120, h: 60, look: 'block', role: 'aux', aux: 'post',
    levelIn: 'line', levelOut: 'line',
    summary: 'Et post-fader send tager en kopi efter faderen. Typisk til rumklang og delay.',
    points: [], theory: ['serie'],
  },
  {
    type: 'reverb', group: 'Kanal og effekter', name: 'Rumklang', short: 'REVERB', w: 120, h: 60, look: 'rack', role: 'wet',
    levelIn: 'line', levelOut: 'line',
    summary: 'På et send står rumklangen på 100 % wet, så den kun sender efterklang tilbage.',
    points: [], theory: ['serie'],
  },
  {
    type: 'delay', group: 'Kanal og effekter', name: 'Delay', short: 'DELAY', w: 120, h: 60, look: 'rack', role: 'wet',
    levelIn: 'line', levelOut: 'line',
    summary: 'Et delay gentager signalet efter et stykke tid. På et send står det på 100 % wet.',
    points: [], theory: ['serie'],
  },
  {
    type: 'bus', group: 'Kanal og effekter', name: 'Bus eller subgruppe', short: 'BUS', w: 120, h: 64, look: 'block', role: 'process',
    levelIn: 'line', levelOut: 'line',
    summary: 'En bus lægger flere signaler sammen til ét. Alle kabler, der går ind i den, bliver summeret.',
    points: [], theory: ['serie', 'decibel'],
  },
  {
    type: 'adc', group: 'Kanal og effekter', name: 'A/D-konverter', short: 'A/D', w: 110, h: 64, look: 'rack', role: 'process',
    levelIn: 'line', levelOut: 'line',
    summary: 'Konverteren gør spændingen om til tal. Herfra måles niveauet i dBFS, og 0 dBFS er loftet.',
    points: [], theory: ['digital'],
  },

  /* Udgange */
  {
    type: 'monitor', group: 'Udgange', name: 'Aktive højttalere', short: 'MONITOR', w: 120, h: 72, look: 'rack', role: 'sink',
    levelIn: 'line', levelOut: 'sound',
    summary: 'Aktive højttalere har forstærkeren indbygget. De tager line-niveau ind og laver lyd i rummet.',
    points: [], theory: ['niveauer'],
  },
  {
    type: 'passive', group: 'Udgange', name: 'Passive højttalere', short: 'PASSIV', w: 120, h: 72, look: 'rack', role: 'sink',
    levelIn: 'speaker', levelOut: 'sound',
    summary: 'Passive højttalere har ingen forstærker. De skal have højttalerniveau fra en effektforstærker.',
    points: [], theory: ['niveauer'],
  },
  {
    type: 'phones', group: 'Udgange', name: 'Hovedtelefoner', short: 'PHONES', w: 120, h: 60, look: 'rack', role: 'sink',
    levelIn: 'line', levelOut: 'sound',
    summary: 'Hovedtelefonerne får signalet gennem en hovedtelefonforstærker.',
    points: [], theory: ['niveauer'],
  },
  {
    type: 'recorder', group: 'Udgange', name: 'Optager', short: 'REC', w: 120, h: 60, look: 'rack', role: 'sink',
    levelIn: 'line', levelOut: null,
    summary: 'Optageren gemmer signalet. Her ender vejen.',
    points: [], theory: ['digital'],
  },
]

export function catalogItem(type: string): CatalogItem | undefined {
  return CATALOG.find(c => c.type === type)
}

/* A fresh unit of a kind, ready to put on the board */
export function nodeFromCatalog(item: CatalogItem, id: string, x: number, y: number): BoardNode {
  return {
    id, type: item.type, name: item.name, short: item.short,
    x, y, w: item.w, h: item.h, look: item.look, role: item.role,
    levelIn: item.levelIn, levelOut: item.levelOut, accepts: item.accepts,
    summary: item.summary, points: [...item.points], theory: [...item.theory],
    groups: [], on: true,
    level: item.role === 'fader' ? 75 : undefined,
    muted: item.role === 'mute' ? false : undefined,
    aux: item.aux,
    added: true,
  }
}
