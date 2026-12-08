import type { Level, TheoryId } from '~/types/signalvej'

/*
 * English texts for the data in rig.ts, catalog.ts and presets.ts.
 * The Danish lives next to the data itself. Keys are unit ids (studio preset) and catalog types.
 */

export interface UnitText { name: string, summary: string, points: string[] }

export const LEVEL_NAME_EN: Record<Level, string> = {
  mic: 'Mic level',
  inst: 'Instrument level',
  line: 'Line level',
  speaker: 'Speaker level',
  sound: 'Sound in the room',
}

export const THEORY_NAME_EN: Record<TheoryId, string> = {
  niveauer: 'Levels',
  decibel: 'Decibels and headroom',
  balanceret: 'Balanced lines and hum',
  impedans: 'Impedance and DI',
  serie: 'Series and parallel',
  fase: 'Phase and polarity',
  digital: 'Analogue and digital',
}

export const BAND_EN: Record<string, string> = {
  'Rum og rack': 'Room and rack',
  'Kanal 1 på pulten': 'Channel 1 on the desk',
  'Busser og udgange': 'Buses and outputs',
}

export const PRESET_EN: Record<string, { name: string, description: string }> = {
  studie: {
    name: 'Studio: mic to monitors',
    description: 'Mic A through stagebox, patchbay and preamp into channel 1, with a compressor on the insert, a pre-fader foldback send and a post-fader reverb send.',
  },
  tom: { name: 'Empty board', description: 'Build your own signal path from scratch.' },
}

export const GROUP_EN: Record<string, string> = {
  'Kilder': 'Sources',
  'Forbindelser': 'Connections',
  'Forstærkning': 'Amplification',
  'Kanal og effekter': 'Channel and effects',
  'Udgange': 'Outputs',
}

/* The studio preset, by unit id */
export const UNIT_EN: Record<string, UnitText> = {
  mic: {
    name: 'Mic A',
    summary: 'The microphone turns sound pressure into a very small voltage. This is where the signal path starts.',
    points: [
      'Mic level is typically a few millivolts. How much depends on the microphone and on how loud the source is.',
      'A condenser microphone needs power. It typically gets 48 V phantom power from the preamp through the cable.',
    ],
  },
  sb: {
    name: 'Stagebox',
    summary: 'The stagebox gathers the microphones in the room and sends them on down one multicore. Mic A is on channel 1.',
    points: [
      'A passive stagebox is just connectors and wire. It does not change the level.',
      'The signal is still at mic level and balanced, so it can cover the long run without picking up too much noise.',
      'A digital stagebox has its own preamps and sends the signal on digitally. That is not the one drawn here.',
    ],
  },
  pb: {
    name: 'Patchbay',
    summary: 'The patchbay brings the studio\'s inputs and outputs together in one place. The top jack is the stagebox output, the bottom jack is the preamp input.',
    points: [
      'Normalled: with no cable in, the two jacks are connected behind the panel, so the signal goes from stagebox 1 to preamp 1 on its own.',
      'Half-normalled: a plug in the top jack takes a copy and the connection behind stays. A plug in the bottom jack breaks it.',
      'Fully normalled: a plug in either jack breaks the connection.',
      'How the top jack behaves depends on the bay. This prototype follows the common convention.',
      'The patchbay is passive and does not change the level.',
    ],
  },
  pre2: {
    name: 'Preamp 2',
    summary: 'A spare preamp. It only gets signal when the patch cable runs from stagebox 1 to its input.',
    points: [
      'Its output is not connected any further in this setup, so the signal stops here.',
      'With half-normalling both preamps get the same mic signal at once.',
      '[MISSING] What splitting one mic signal between two preamps means for level and phantom power. To be checked before it is used in teaching.',
    ],
  },
  pre1: {
    name: 'Preamp 1',
    summary: 'The preamp raises the mic signal to line level so the rest of the chain can work with it.',
    points: [
      'Going from a few millivolts to around one volt is a gain of roughly 40 to 60 dB.',
      'This is often where you find 48 V phantom power and a pad, which attenuates a signal that is too hot before it is amplified.',
      'Gain is the first and most important step of gain staging. What goes wrong here cannot be fixed later.',
      'On a digital desk the A/D converter sits right after the preamp. From here on the signal is numbers.',
    ],
  },
  in: {
    name: 'Input and trim',
    summary: 'The channel input. The signal arrives here from preamp 1 at line level, and the trim sets it right.',
    points: [
      'On a desk, mic usually comes in on XLR and line on jack (TRS).',
      'If the microphone went straight into the desk, the channel\'s own preamp would do the job preamp 1 does here.',
      'Use the gain control above the diagram: too little gives noise, too much gives clipping.',
    ],
  },
  hpf: {
    name: 'High-pass filter',
    summary: 'The filter cuts low rumble and handling noise before the rest of the channel works on the signal.',
    points: ['Also called a low-cut. It lets the high frequencies through and attenuates the low ones.'],
  },
  ins: {
    name: 'Insert',
    summary: 'The insert breaks the channel. The whole signal goes out to the compressor and back again before it carries on.',
    points: [
      'It is a series connection: switch the compressor off and the rest of the channel goes silent.',
      'Where the insert sits in the channel varies from desk to desk. This prototype follows one common order.',
    ],
  },
  comp: {
    name: 'Compressor',
    summary: 'The compressor turns down the loudest parts of the signal when they go over the threshold. It sits on the channel insert.',
    points: [
      'The whole signal goes through it. That is the difference between an insert and a send.',
      'Blending a compressed and an uncompressed signal is parallel compression. Then you use a copy instead.',
    ],
  },
  eq: {
    name: 'EQ',
    summary: 'EQ shapes the frequencies: it boosts or cuts bass, mids and treble.',
    points: ['On some desks the order of EQ and dynamics can be swapped.'],
  },
  aux2: {
    name: 'Aux 2 (pre-fader)',
    summary: 'A pre-fader send takes a copy of the signal before it reaches the fader. Here it feeds the musician\'s foldback.',
    points: [
      'The fader does not change the foldback. The musician hears the same whatever the engineer does with the main mix.',
      'Whether mute also cuts pre-fader sends differs from desk to desk. Here the tap sits before the mute, so the foldback carries on.',
      'PFL (pre-fade listen) listens at the same point in the channel. It is used to check gain on headphones.',
    ],
  },
  hp: {
    name: 'Foldback',
    summary: 'The musician\'s headphones. They get aux 2 through a headphone amplifier.',
    points: ['This is where the pre-fader copy ends up.'],
  },
  mute: {
    name: 'Mute',
    summary: 'Mute cuts the signal going on through the channel.',
    points: [
      'Everything after the mute goes silent: the fader, post-fader sends and the channel\'s share of the stereo bus.',
      'Try mute above the diagram and watch the foldback carry on.',
    ],
  },
  fader: {
    name: 'Fader',
    summary: 'The fader sets how much of the channel goes on to the mix.',
    points: [
      'Post-fader sends follow the fader. Pre-fader sends do not.',
      'The fader cannot rescue a signal that is already clipping earlier in the chain.',
    ],
  },
  aux1: {
    name: 'Aux 1 (post-fader)',
    summary: 'A post-fader send takes a copy after the fader and sends it to the reverb. It is a parallel path.',
    points: [
      'Because the copy is post-fader, the amount of reverb follows the channel fader up and down.',
      'AFL (after-fade listen) listens after the fader, at the same point as this tap.',
    ],
  },
  rev: {
    name: 'Reverb',
    summary: 'The reverb is set to 100 % wet: it sends out only the reverb tail and none of the dry signal.',
    points: ['The dry signal already comes through the fader. If it also came from here, it would be added on top.'],
  },
  ret: {
    name: 'Return',
    summary: 'The return channel brings the reverb back into the desk. Its fader sets how much reverb is in the mix.',
    points: ['Effects usually come back on an aux return or on an ordinary channel.'],
  },
  pan: {
    name: 'Pan',
    summary: 'Pan places the channel between left and right in the stereo image.',
    points: [],
  },
  bus: {
    name: 'Stereo bus',
    summary: 'A bus is a summing point: the channel\'s dry signal and the reverb from the return are added together here into one stereo mix.',
    points: [
      'Adding signals together is called summing. This is where the parallel paths meet again.',
      'A subgroup is also a bus. A DCA, on the other hand, carries no audio: it only controls the faders of a group of channels.',
    ],
  },
  master: {
    name: 'Master',
    summary: 'The master fader controls the whole stereo mix before it goes out to the speakers or a recorder.',
    points: [],
  },
  spk: {
    name: 'Speakers',
    summary: 'Active monitors have the amplifier built in, so they take line level in and make sound in the room.',
    points: ['Passive speakers need speaker level from a power amplifier. That must never be sent into a mic or line input.'],
  },
}

/* The catalog, by type */
export const CATALOG_EN: Record<string, UnitText> = {
  mic: {
    name: 'Microphone',
    summary: 'The microphone turns sound pressure into a very small voltage at mic level.',
    points: ['A condenser microphone needs power, typically 48 V phantom power from the preamp.'],
  },
  guitar: {
    name: 'Electric guitar or bass',
    summary: 'The pickups give instrument level: a weak signal with a high output impedance.',
    points: ['It needs a Hi-Z input or a DI box before it can go into a mic input.'],
  },
  synth: {
    name: 'Synth or keyboard',
    summary: 'An electronic instrument typically sends out line level.',
    points: ['Many synths have unbalanced outputs. On long cables a DI box can help against hum.'],
  },
  di: {
    name: 'DI box',
    summary: 'The DI box turns an instrument or line signal into a balanced signal at mic level.',
    points: [
      'Then the signal can go into a mic input and cope with a long cable.',
      'Many DI boxes have a ground lift, which can remove hum from a ground loop.',
    ],
  },
  stagebox: {
    name: 'Stagebox',
    summary: 'A passive stagebox is connectors and wire. It passes the signal on without changing the level.',
    points: [],
  },
  preamp: {
    name: 'Preamp',
    summary: 'The preamp raises the mic signal to line level.',
    points: ['Gain is the first step of gain staging. Too little gives noise, too much gives clipping.'],
  },
  poweramp: {
    name: 'Power amplifier',
    summary: 'The power amplifier raises line level to speaker level, which can drive passive speakers.',
    points: ['Its output must never be sent into a mic or line input.'],
  },
  hpf: {
    name: 'High-pass filter',
    summary: 'The filter attenuates the low frequencies and lets the high ones through.',
    points: [],
  },
  gate: {
    name: 'Gate',
    summary: 'A gate closes when the signal is below the threshold, so noise and spill between notes are reduced.',
    points: ['It sits in series: the whole signal goes through it.'],
  },
  comp: {
    name: 'Compressor',
    summary: 'The compressor turns down the loudest parts of the signal when they go over the threshold.',
    points: ['On an insert, the whole signal goes through it.'],
  },
  eq: {
    name: 'EQ',
    summary: 'EQ shapes the frequencies: it boosts or cuts bass, mids and treble.',
    points: [],
  },
  mute: {
    name: 'Mute',
    summary: 'Mute cuts the signal going on. Everything after it goes silent.',
    points: [],
  },
  fader: {
    name: 'Fader',
    summary: 'The fader sets how much goes on. All the way down there is no signal after it.',
    points: [],
  },
  'aux-pre': {
    name: 'Aux send (pre-fader)',
    summary: 'A pre-fader send takes a copy that does not follow the channel fader. Typically used for foldback.',
    points: ['Connect it to a point before the fader, so it is a copy and not part of the main path.'],
  },
  'aux-post': {
    name: 'Aux send (post-fader)',
    summary: 'A post-fader send takes a copy after the fader. Typically used for reverb and delay.',
    points: [],
  },
  reverb: {
    name: 'Reverb',
    summary: 'On a send the reverb is set to 100 % wet, so it only sends the reverb tail back.',
    points: [],
  },
  delay: {
    name: 'Delay',
    summary: 'A delay repeats the signal after a while. On a send it is set to 100 % wet.',
    points: [],
  },
  bus: {
    name: 'Bus or subgroup',
    summary: 'A bus adds several signals together into one. Every cable going into it is summed.',
    points: [],
  },
  adc: {
    name: 'A/D converter',
    summary: 'The converter turns the voltage into numbers. From here the level is measured in dBFS, and 0 dBFS is the ceiling.',
    points: [],
  },
  monitor: {
    name: 'Active speakers',
    summary: 'Active speakers have the amplifier built in. They take line level in and make sound in the room.',
    points: [],
  },
  passive: {
    name: 'Passive speakers',
    summary: 'Passive speakers have no amplifier. They need speaker level from a power amplifier.',
    points: [],
  },
  phones: {
    name: 'Headphones',
    summary: 'The headphones get the signal through a headphone amplifier.',
    points: [],
  },
  recorder: {
    name: 'Recorder',
    summary: 'The recorder stores the signal. This is where the path ends.',
    points: [],
  },
}
