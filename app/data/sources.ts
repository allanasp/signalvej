import type { TheoryId } from '~/types/signalvej'

/* Sources for the theory tabs. Every link was opened and read on 13 December 2026, except the
   standards marked paywall. Those link to the standard's page at AES or IEC; aes.org shows a bot check first. Titles stay in their original language.
   `backs` points to a short text in the locale files that says which claim the source supports. */
export interface Source {
  title: string
  by: string
  year?: string
  url: string
  backs: string
  paywall?: boolean
}

const SOS = 'Sound On Sound'

export const SOURCES: Record<TheoryId, Source[]> = {
  niveauer: [
    { title: 'What\'s the difference between line and mic levels?', by: 'Shure, Justin Boller', year: '2016', url: 'https://www.shure.com/en-US/insights/whats-the-difference-between-line-and-mic-levels', backs: 'ladder' },
    { title: 'Q. Can you explain audio interface input sensitivity?', by: `${SOS}, Hugh Robjohns`, year: '2011', url: 'https://www.soundonsound.com/sound-advice/q-can-you-explain-audio-interface-input-sensitivity', backs: 'lineVolts' },
    { title: 'Calculator dB–volt', by: 'sengpielaudio', url: 'https://sengpielaudio.com/calculator-db-volt.htm', backs: 'lineVolts' },
    { title: 'Q. What are the correct input impedances for guitars and mics?', by: `${SOS}, Hugh Robjohns`, year: '2004', url: 'https://www.soundonsound.com/sound-advice/q-what-are-correct-input-impedances-guitars-and-mics', backs: 'hiz' },
    { title: 'The Direct Path', by: 'Yamaha, Steve La Cerra', year: '2019', url: 'https://hub.yamaha.com/proaudio/livesound/the-direct-path', backs: 'di' },
  ],
  decibel: [
    { title: 'Q. Are all decibels equal?', by: `${SOS}, Hugh Robjohns`, year: '2003', url: 'https://www.soundonsound.com/sound-advice/q-are-all-decibels-equal', backs: 'refs' },
    { title: 'Calculator dB–volt', by: 'sengpielaudio', url: 'https://sengpielaudio.com/calculator-db-volt.htm', backs: 'refs' },
    { title: 'Calculator level change / loudness', by: 'sengpielaudio', url: 'https://sengpielaudio.com/calculator-levelchange.htm', backs: 'ratios' },
    { title: 'RaneNote 135: Setting Sound System Level Controls', by: 'Rane, Dennis Bohn', year: '1997, rev. 2005', url: 'https://www.ranecommercial.com/legacy/note135.html', backs: 'headroom' },
    { title: 'AES17-2020: Measurement of digital audio equipment', by: 'Audio Engineering Society', year: '2020', url: 'https://aes.org/publications/standards-store/?id=21', backs: 'dbfs', paywall: true },
  ],
  balanceret: [
    { title: 'RaneNote 102: Analog I/O Standards', by: 'Rane, Dennis Bohn', url: 'https://www.ranecommercial.com/legacy/pdf/old/note102.pdf', backs: 'pins' },
    { title: 'AES14-1992: Application of connectors, part 1, XLR-type polarity and gender', by: 'Audio Engineering Society', url: 'https://aes.org/standards/', backs: 'pins', paywall: true },
    { title: 'Ground Loops Explained', by: `${SOS}, Paul White`, year: '1994', url: 'https://www.soundonsound.com/techniques/ground-loops-explained', backs: 'cmr' },
    { title: 'RaneNote 110: Sound System Interconnection', by: 'Rane', year: '1985, rev. 2015', url: 'https://www.ranecommercial.com/legacy/note110.html', backs: 'cmr' },
    { title: 'The Direct Path', by: 'Yamaha, Steve La Cerra', year: '2019', url: 'https://hub.yamaha.com/proaudio/livesound/the-direct-path', backs: 'lift' },
    { title: 'Phantom power vs bias voltage', by: 'Shure', year: '2007', url: 'https://www.shure.com/en-gb/insights/shure-tech-tip-phantom-power-vs-bias-voltage', backs: 'phantom' },
    { title: 'Phantom power', by: SOS, url: 'https://www.soundonsound.com/glossary/phantom-power', backs: 'phantom' },
    { title: 'IEC 61938: Multimedia systems. Guide to the recommended characteristics of analogue interfaces', by: 'IEC', year: '2018', url: 'https://webstore.iec.ch/en/publication/6142', backs: 'phantomStd', paywall: true },
  ],
  impedans: [
    { title: 'The Importance of Impedance', by: `${SOS}, Paul White`, year: '1994', url: 'https://www.soundonsound.com/sound-advice/importance-impedance', backs: 'ohm' },
    { title: 'Calculator: bridging', by: 'sengpielaudio', url: 'https://sengpielaudio.com/calculator-bridging.htm', backs: 'bridging' },
    { title: 'RaneNote 124: Unity Gain & Impedance Matching', by: 'Rane, Dennis Bohn', year: '1991, rev. 1997', url: 'https://www.ranecommercial.com/legacy/note124.html', backs: 'lowHigh' },
    { title: 'Tackling Tone Suck', by: `${SOS}, Paul White`, year: '2021', url: 'https://www.soundonsound.com/techniques/tackling-tone-suck', backs: 'pickup' },
    { title: 'Q. What are the correct input impedances for guitars and mics?', by: `${SOS}, Hugh Robjohns`, year: '2004', url: 'https://www.soundonsound.com/sound-advice/q-what-are-correct-input-impedances-guitars-and-mics', backs: 'hiz' },
  ],
  serie: [
    { title: 'Making the Most of Your Mixer', by: `${SOS}, Paul White`, year: '1996', url: 'https://www.soundonsound.com/techniques/making-most-your-mixer', backs: 'insertAux' },
    { title: 'Parallel Compression: The Real Benefits', by: `${SOS}, Hugh Robjohns`, year: '2013', url: 'https://www.soundonsound.com/techniques/parallel-compression', backs: 'parallel' },
    { title: 'Pro Tools: Using VCAs', by: `${SOS}, Julian Rodgers`, url: 'https://www.soundonsound.com/techniques/pro-tools-using-vcas', backs: 'dca' },
  ],
  fase: [
    { title: 'Phase Demystified', by: `${SOS}, Mike Senior`, year: '2008', url: 'https://www.soundonsound.com/techniques/phase-demystified', backs: 'phase' },
    { title: 'Q. Why should a snare bottom mic be polarity inverted?', by: `${SOS}, Hugh Robjohns`, year: '2017', url: 'https://www.soundonsound.com/sound-advice/q-why-should-snare-bottom-mic-be-polarity-inverted', backs: 'snare' },
    { title: 'Calculator: speed of sound', by: 'sengpielaudio', url: 'https://sengpielaudio.com/calculator-speedsound.htm', backs: 'speed' },
  ],
  digital: [
    { title: 'Recommendation ITU-R BS.1726: Signal level of digital audio accompanying television', by: 'ITU-R', year: '2005', url: 'https://www.itu.int/dms_pubrec/itu-r/rec/bs/R-REC-BS.1726-0-200504-I!!PDF-E.pdf', backs: 'ceiling' },
    { title: 'EBU R68: Alignment level in digital audio production equipment', by: 'EBU', year: '2000', url: 'https://tech.ebu.ch/docs/r/r068.pdf', backs: 'r68' },
    { title: 'Q. What are reference levels in digital audio systems?', by: `${SOS}, Hugh Robjohns`, year: '2007', url: 'https://www.soundonsound.com/sound-advice/q-what-are-reference-levels-digital-audio-systems', backs: 'r68' },
    { title: 'Living With Latency', by: `${SOS}, Sam Inglis`, year: '2007', url: 'https://www.soundonsound.com/techniques/living-latency', backs: 'latency' },
  ],
}
