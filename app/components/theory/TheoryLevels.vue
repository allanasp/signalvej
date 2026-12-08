<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()
const bars = ref<HTMLElement | null>(null)

type Src = 'mic' | 'inst' | 'line' | 'speaker'
type Inp = 'mic' | 'hiz' | 'line'

/* Widths only show the order of the levels. They are not to scale */
const LEVELS: { id: Src, name: string, width: number, text: string }[] = [
  { id: 'speaker', name: 'Højttalerniveau', width: 100, text: 'Fra en effektforstærker til passive højttalere. Høj spænding og rigtig strøm.' },
  { id: 'line', name: 'Line-niveau', width: 70, text: 'Professionelt omkring +4 dBu (cirka 1,23 V), forbrugerudstyr omkring −10 dBV (cirka 0,32 V).' },
  { id: 'inst', name: 'Instrumentniveau', width: 42, text: 'Fra en passiv elguitar eller elbas. Højere end mic, lavere end line.' },
  { id: 'mic', name: 'Mic-niveau', width: 18, text: 'Nogle få millivolt.' },
]

const SOURCES = [
  { value: 'mic', label: 'Mikrofon' },
  { value: 'inst', label: 'Passiv elguitar' },
  { value: 'line', label: 'Synth eller lydkort (line ud)' },
  { value: 'speaker', label: 'Effektforstærkerens højttalerudgang' },
]
const INPUTS = [
  { value: 'mic', label: 'Mic-indgang (XLR med preamp)' },
  { value: 'hiz', label: 'Hi-Z-indgang eller DI-boks' },
  { value: 'line', label: 'Line-indgang' },
]

const src = ref<string>('mic')
const inp = ref<string>('line')

type Verdict = { ok: 'ja' | 'nej' | 'fare', text: string }

const VERDICTS: Record<Src, Record<Inp, Verdict>> = {
  mic: {
    mic: { ok: 'ja', text: 'Passer. Preampen løfter de få millivolt op til line-niveau.' },
    hiz: { ok: 'nej', text: 'Forkert indgang. Mikrofonen skal have en preamp med nok gain og eventuelt fantomføde.' },
    line: { ok: 'nej', text: 'For svagt. Line-indgangen forventer omkring en volt, så du får næsten intet og masser af støj, når du skruer op.' },
  },
  inst: {
    mic: { ok: 'nej', text: 'Virker dårligt. Indgangsimpedansen er for lav til en passiv pickup, så diskanten forsvinder. Brug en DI-boks.' },
    hiz: { ok: 'ja', text: 'Passer. Den høje indgangsimpedans belaster ikke pickuppen.' },
    line: { ok: 'nej', text: 'For svagt og for lav impedans. Guitaren lyder mat og svag.' },
  },
  line: {
    mic: { ok: 'nej', text: 'For kraftigt til en mic-indgang uden pad. Preampen klipper. Brug line-indgangen eller en pad.' },
    hiz: { ok: 'nej', text: 'Det kan virke, men en DI er bygget til instrumenter. Line-indgangen er det rigtige sted.' },
    line: { ok: 'ja', text: 'Passer. Begge ender taler line-niveau.' },
  },
  speaker: {
    mic: { ok: 'fare', text: 'Aldrig. Højttalerniveau kan ødelægge indgangen.' },
    hiz: { ok: 'fare', text: 'Aldrig. Højttalerniveau kan ødelægge indgangen.' },
    line: { ok: 'fare', text: 'Aldrig. Højttalerniveau kan ødelægge indgangen.' },
  },
}

const verdict = computed(() => VERDICTS[src.value as Src][inp.value as Inp])
const MARK = { ja: '✓ Passer', nej: '✗ Passer ikke', fare: '⚠ Farligt' }

watch(src, () => highlight())
function highlight() {
  if (!bars.value) return
  const rows = bars.value.querySelectorAll<HTMLElement>('li')
  rows.forEach((row) => {
    const on = row.dataset.id === src.value
    gsap.to(row, { opacity: on ? 1 : 0.8, duration: reduced.value ? 0 : 0.3 })
  })
}

onMounted(() => {
  highlight()
  if (reduced.value || !bars.value) return
  gsap.from(bars.value.querySelectorAll('.fill'), { scaleX: 0, transformOrigin: '0 50%', duration: 0.8, stagger: 0.12, ease: 'power3.out' })
})
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p>Før signalet kan behandles i pulten, skal alle kilder op på samme arbejdsniveau. Det er preampens og gain-knappens job.</p>
      <p>Niveau handler her om elektrisk spænding i kablet. Det er ikke det samme som, hvor højt det lyder i rummet.</p>
      <ol ref="bars" class="ladder" aria-label="Niveaustigen, fra kraftigst til svagest. Bjælkerne viser rækkefølgen, ikke målene">
        <li v-for="l in LEVELS" :key="l.id" :data-id="l.id">
          <span class="name">{{ l.name }}</span>
          <span class="bar" aria-hidden="true"><span class="fill" :style="{ width: `${l.width}%` }" /></span>
          <span class="desc">{{ l.text }}</span>
        </li>
      </ol>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: hvad passer sammen?</figcaption>
      <GTRadioGroup v-model="src" name="lvl-src" label="Kilde" :options="SOURCES" />
      <GTRadioGroup v-model="inp" name="lvl-inp" label="Indgang" :options="INPUTS" />
      <p :class="['verdict', `verdict--${verdict.ok}`]" aria-live="polite">
        <span class="readout">{{ MARK[verdict.ok] }}</span>
        <span>{{ verdict.text }}</span>
      </p>
    </figure>
  </div>
</template>

<style scoped>
.ladder {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.ladder li {
  display: grid;
  grid-template-columns: 9.5rem 1fr;
  gap: var(--space-xs) var(--space-md);
  align-items: center;
}

.name {
  font-family: 'Staatliches', sans-serif;
  font-size: 1.125rem;
  letter-spacing: 0.04em;
  color: var(--sv-ink);
}

.bar {
  height: 0.75rem;
  background: var(--sv-line);
}

.fill {
  display: block;
  height: 100%;
  background: var(--sv-signal);
}

.desc {
  grid-column: 2;
  font-size: 0.9375rem;
  line-height: 1.5;
}

.verdict {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 1px solid var(--sv-line-2);
  line-height: 1.5;
}

/* Border style changes with the verdict, so it is never colour alone */
.verdict--ja {
  border-color: var(--sv-signal);
}

.verdict--nej {
  border-style: dashed;
}

.verdict--fare {
  border: 2px solid var(--sv-warn);
}
</style>
