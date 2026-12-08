import type { BayPoint, Level, RigState, TheoryId, Unit } from '~/types/signalvej'

/* The studio preset is laid out in this viewBox. The board grows when units are added below it */
export const VIEW = { w: 1620, h: 715 }

/* Text for each level, as it is said in class */
export const LEVEL_NAME: Record<Level, string> = {
  mic: 'Mic-niveau',
  inst: 'Instrumentniveau',
  line: 'Line-niveau',
  speaker: 'Højttalerniveau',
  sound: 'Lyd i rummet',
}

export const THEORY_NAME: Record<TheoryId, string> = {
  niveauer: 'Niveauer',
  decibel: 'Decibel og headroom',
  balanceret: 'Balanceret og brum',
  impedans: 'Impedans og DI',
  serie: 'Serie og parallel',
  fase: 'Fase og polaritet',
  digital: 'Analog og digital',
}

/* Bands on the board, top to bottom */
export const BANDS = [
  { y: 18, label: 'Rum og rack' },
  { y: 318, label: 'Kanal 1 på pulten' },
  { y: 492, label: 'Busser og udgange' },
]

const C = '#8c9099' /* Patchbay's grå, used as the device colour where none is needed */

export const UNITS: Unit[] = [
  {
    id: 'mic', name: 'Mic A', short: 'MIC A', kind: 'kilde', color: C, notes: '',
    look: 'source', box: { x: 40, y: 90, w: 130, h: 110 },
    levelIn: 'sound', levelOut: 'mic',
    summary: 'Mikrofonen omsætter lydtryk til en meget lille spænding. Her starter signalvejen.',
    points: [
      'Mic-niveau er typisk nogle få millivolt. Hvor meget afhænger af mikrofonen og af, hvor kraftig kilden er.',
      'En kondensatormikrofon skal have strøm. Den får typisk 48 V fantomføde fra preampen gennem kablet.',
    ],
    groups: [], theory: ['niveauer', 'balanceret'],
  },
  {
    id: 'sb', name: 'Stageboks', short: 'STGBX', kind: 'stageboks', color: C, notes: '',
    look: 'rack', box: { x: 230, y: 80, w: 170, h: 130 },
    levelIn: 'mic', levelOut: 'mic',
    summary: 'Stageboksen samler mikrofonerne i rummet og sender dem videre i ét multikabel. Mic A sidder i kanal 1.',
    points: [
      'En passiv stageboks er bare stik og ledninger. Den ændrer ikke niveauet.',
      'Signalet er stadig på mic-niveau og balanceret, så det kan klare den lange vej uden at samle for meget støj op.',
      'En digital stageboks har sine egne preamps og sender signalet videre digitalt. Det er ikke den, der er tegnet her.',
    ],
    groups: [], theory: ['balanceret'],
  },
  {
    id: 'pb', name: 'Patchbay', short: 'PATCH', kind: 'patchbay', color: C, notes: '',
    look: 'rack', box: { x: 470, y: 40, w: 240, h: 205 },
    levelIn: 'mic', levelOut: 'mic',
    summary: 'Patchbayen samler studiets ind- og udgange ét sted. Øverste jack er stageboksens udgang, nederste er preampens indgang.',
    points: [
      'Normalled: uden kabel er de to jacks forbundet bag panelet, så signalet går fra stageboks 1 til preamp 1 af sig selv.',
      'Half-normalled: et stik i øverste jack tager en kopi, og forbindelsen bagved bevares. Et stik i nederste jack bryder den.',
      'Fuldt normalled: et stik i en af de to jacks bryder forbindelsen.',
      'Hvordan den øverste jack opfører sig, afhænger af bayen. Prototypen følger den almindelige konvention.',
      'Patchbayen er passiv og ændrer ikke niveauet.',
    ],
    groups: [], theory: ['serie'],
  },
  {
    id: 'pre2', name: 'Preamp 2', short: 'PRE 2', kind: 'preamp', color: C, notes: '',
    look: 'rack', box: { x: 790, y: 50, w: 180, h: 90 },
    levelIn: 'mic', levelOut: 'line',
    summary: 'En ekstra preamp. Den får kun signal, når patchkablet går fra stageboks 1 til dens indgang.',
    points: [
      'Udgangen er ikke forbundet videre i denne opstilling, så signalet stopper her.',
      'Med half-normalled får begge preamps det samme mic-signal på én gang.',
      '[MANGLER] Hvad det betyder for niveau og fantomføde at dele ét mic-signal mellem to preamps. Skal tjekkes, før det bruges i undervisningen.',
    ],
    groups: [], theory: ['impedans'],
  },
  {
    id: 'pre1', name: 'Preamp 1', short: 'PRE 1', kind: 'preamp', color: C, notes: '',
    look: 'rack', box: { x: 790, y: 165, w: 180, h: 80 },
    levelIn: 'mic', levelOut: 'line',
    summary: 'Preampen løfter mic-signalet op til line-niveau, så resten af kæden kan arbejde med det.',
    points: [
      'Fra nogle få millivolt til omkring en volt svarer til en forstærkning på cirka 40 til 60 dB.',
      'Her sidder ofte 48 V fantomføde og en pad, som dæmper et for kraftigt signal, før det forstærkes.',
      'Gain er første og vigtigste trin i gain-staging. Det, der går galt her, kan ikke rettes senere.',
      'På en digital pult sidder A/D-konverteren lige efter preampen. Herfra er signalet tal.',
    ],
    groups: [], theory: ['niveauer', 'decibel', 'impedans', 'digital'],
  },
  {
    id: 'in', name: 'Indgang og trim', short: 'INPUT', kind: 'kanal', color: C, notes: '',
    look: 'block', box: { x: 60, y: 353, w: 130, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Kanalens indgang. Her kommer signalet ind fra preamp 1 på line-niveau, og trim justerer det på plads.',
    points: [
      'På en pult kommer mic typisk ind på XLR og line på jack (TRS).',
      'Hvis mikrofonen gik direkte ind i pulten, ville kanalens egen preamp gøre det arbejde, preamp 1 gør her.',
      'Brug gain-knappen over diagrammet: for lidt giver støj, for meget giver klip.',
    ],
    groups: [], theory: ['niveauer', 'decibel', 'fase'],
  },
  {
    id: 'hpf', name: 'High-pass filter', short: 'HPF', kind: 'filter', color: C, notes: '',
    look: 'block', box: { x: 230, y: 353, w: 100, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Filteret skærer dyb rumlen og håndteringsstøj væk i bunden, før resten af kanalen arbejder med signalet.',
    points: ['Kaldes også low-cut. Det lader de høje frekvenser passere og dæmper de dybe.'],
    groups: [], theory: ['serie'],
  },
  {
    id: 'ins', name: 'Insert', short: 'INSERT', kind: 'insert', color: C, notes: '',
    look: 'block', box: { x: 370, y: 353, w: 120, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Insertet bryder kanalen. Hele signalet går ud til kompressoren og tilbage igen, før det løber videre.',
    points: [
      'Det er en seriekobling: slukker du kompressoren, bliver resten af kanalen tavs.',
      'Hvor insertet sidder i kanalen, varierer fra pult til pult. Prototypen følger én almindelig rækkefølge.',
    ],
    groups: ['insert'], theory: ['serie'],
  },
  {
    id: 'comp', name: 'Kompressor', short: 'COMP', kind: 'effekt', color: C, notes: '',
    look: 'rack', box: { x: 360, y: 512, w: 140, h: 66 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Kompressoren dæmper de kraftigste dele af signalet, når de går over threshold. Den sidder på kanalens insert.',
    points: [
      'Hele signalet går igennem den. Det er forskellen på et insert og et send.',
      'Vil man blande et komprimeret og et ukomprimeret signal, er det parallel kompression. Så bruger man en kopi i stedet.',
    ],
    groups: ['insert'], theory: ['serie'],
  },
  {
    id: 'eq', name: 'EQ', short: 'EQ', kind: 'eq', color: C, notes: '',
    look: 'block', box: { x: 530, y: 353, w: 100, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'EQ former frekvenserne: den løfter eller sænker bas, mellemtone og diskant.',
    points: ['På nogle pulte kan rækkefølgen af EQ og dynamik byttes om.'],
    groups: [], theory: ['serie'],
  },
  {
    id: 'aux2', name: 'Aux 2 (pre-fader)', short: 'AUX 2', kind: 'bus', color: C, notes: '',
    look: 'block', box: { x: 610, y: 520, w: 120, h: 60 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Et pre-fader send tager en kopi af signalet, før det når faderen. Her bruges det til musikerens medhør.',
    points: [
      'Faderen ændrer ikke medhøret. Musikeren hører det samme, uanset hvad teknikeren gør med hovedmixet.',
      'Om mute også lukker pre-fader sends, er forskelligt fra pult til pult. Her sidder tappet før mute, så medhøret fortsætter.',
      'PFL (pre-fader listen) lytter på samme sted i kanalen. Det bruges til at tjekke gain i hovedtelefonerne.',
    ],
    groups: ['send'], theory: ['serie'],
  },
  {
    id: 'hp', name: 'Medhør', short: 'PHONES', kind: 'udgang', color: C, notes: '',
    look: 'rack', box: { x: 610, y: 630, w: 120, h: 60 },
    levelIn: 'line', levelOut: 'sound',
    summary: 'Musikerens hovedtelefoner. De får aux 2 gennem en hovedtelefonforstærker.',
    points: ['Her ender pre-fader kopien.'],
    groups: ['send'], theory: ['niveauer'],
  },
  {
    id: 'mute', name: 'Mute', short: 'MUTE', kind: 'kanal', color: C, notes: '',
    look: 'block', box: { x: 710, y: 353, w: 80, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Mute afbryder signalet videre i kanalen.',
    points: [
      'Alt efter mute bliver tavst: fader, post-fader sends og kanalens bidrag til stereobussen.',
      'Prøv mute over diagrammet, og se medhøret fortsætte.',
    ],
    groups: [], theory: ['serie'],
  },
  {
    id: 'fader', name: 'Fader', short: 'FADER', kind: 'kanal', color: C, notes: '',
    look: 'block', box: { x: 830, y: 353, w: 120, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Faderen styrer, hvor meget af kanalen der går videre til mixet.',
    points: [
      'Post-fader sends følger faderen. Pre-fader sends gør ikke.',
      'Faderen kan ikke redde et signal, der allerede klipper tidligere i kæden.',
    ],
    groups: [], theory: ['decibel'],
  },
  {
    id: 'aux1', name: 'Aux 1 (post-fader)', short: 'AUX 1', kind: 'bus', color: C, notes: '',
    look: 'block', box: { x: 930, y: 520, w: 120, h: 60 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Et post-fader send tager en kopi efter faderen og sender den til rumklangen. Det er en parallel vej.',
    points: [
      'Fordi kopien er post-fader, følger mængden af rumklang kanalens fader op og ned.',
      'AFL (after-fader listen) lytter efter faderen, samme sted som dette tap.',
    ],
    groups: ['send'], theory: ['serie'],
  },
  {
    id: 'rev', name: 'Rumklang', short: 'REVERB', kind: 'effekt', color: C, notes: '',
    look: 'rack', box: { x: 930, y: 630, w: 120, h: 60 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Rumklangen står på 100 % wet: den sender kun efterklang ud og intet af det tørre signal.',
    points: ['Det tørre signal kommer allerede gennem faderen. Kom det også herfra, ville det blive lagt oveni.'],
    groups: ['send'], theory: ['serie'],
  },
  {
    id: 'ret', name: 'Return', short: 'RETURN', kind: 'bus', color: C, notes: '',
    look: 'block', box: { x: 1160, y: 630, w: 120, h: 60 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Returkanalen tager efterklangen tilbage ind i pulten. Dens fader bestemmer, hvor meget rumklang der kommer i mixet.',
    points: ['Effekter kommer typisk tilbage på en aux return eller på en almindelig kanal.'],
    groups: ['send'], theory: ['serie'],
  },
  {
    id: 'pan', name: 'Pan', short: 'PAN', kind: 'kanal', color: C, notes: '',
    look: 'block', box: { x: 1030, y: 353, w: 90, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Pan fordeler kanalen mellem venstre og højre i stereobilledet.',
    points: [],
    groups: [], theory: [],
  },
  {
    id: 'bus', name: 'Stereobus', short: 'ST BUS', kind: 'bus', color: C, notes: '',
    look: 'block', box: { x: 1160, y: 353, w: 120, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Bussen er en samleskinne: her lægges kanalens tørre signal og efterklangen fra returen sammen til ét stereomix.',
    points: [
      'At lægge signaler sammen kaldes at summere. Det er det sted, hvor de parallelle veje mødes igen.',
      'En subgruppe er også en bus. En DCA flytter derimod ikke lyd, den styrer kun faderne på en gruppe kanaler.',
    ],
    groups: ['send'], theory: ['serie', 'decibel'],
  },
  {
    id: 'master', name: 'Master', short: 'MASTER', kind: 'bus', color: C, notes: '',
    look: 'block', box: { x: 1320, y: 353, w: 110, h: 64 },
    levelIn: 'line', levelOut: 'line',
    summary: 'Masterfaderen styrer hele stereomixet, før det går ud til højttalere eller optager.',
    points: [],
    groups: [], theory: ['decibel'],
  },
  {
    id: 'spk', name: 'Højttalere', short: 'MONITOR', kind: 'udgang', color: C, notes: '',
    look: 'rack', box: { x: 1470, y: 345, w: 120, h: 80 },
    levelIn: 'line', levelOut: 'sound',
    summary: 'Aktive monitorer har forstærkeren indbygget, så de tager line-niveau ind og laver lyd i rummet.',
    points: ['Passive højttalere skal have højttalerniveau fra en effektforstærker. Det må aldrig sendes ind i en mic- eller line-indgang.'],
    groups: [], theory: ['niveauer'],
  },
]

/* The bay's first two columns, in Patchbay's PatchPoint shape */
export const BAY_POINTS: BayPoint[] = [
  { id: 'top-1', label: 'Stageboks kanal 1', shorthand: 'STGBX 1', sig: 'mic', norm: 'half', deviceId: 'sb', port: 'OUT 1', dir: 'out' },
  { id: 'top-2', label: 'Stageboks kanal 2', shorthand: 'STGBX 2', sig: 'mic', norm: 'half', deviceId: 'sb', port: 'OUT 2', dir: 'out' },
  { id: 'btm-1', label: 'Preamp 1 indgang', shorthand: 'PRE 1', sig: 'mic', norm: 'half', deviceId: 'pre1', port: 'IN', dir: 'in' },
  { id: 'btm-2', label: 'Preamp 2 indgang', shorthand: 'PRE 2', sig: 'mic', norm: 'half', deviceId: 'pre2', port: 'IN', dir: 'in' },
]

export const DEFAULT_RIG: RigState = { cable: false, normal: 'half', mute: false, fader: 75, gain: 55 }

/* Below this the noise takes over, above it the input clips */
export const GAIN_LOW = 30
export const GAIN_HIGH = 80

export type GainState = 'lav' | 'sund' | 'klip'

export function gainState(gain: number): GainState {
  if (gain < GAIN_LOW) return 'lav'
  if (gain > GAIN_HIGH) return 'klip'
  return 'sund'
}

