<script setup lang="ts">
const SPEED_OF_SOUND = 343 /* m/s at room temperature */

const extraCm = ref(0)
const flipped = ref(false)
const freq = ref<string>('500')
const FREQS = [
  { value: '100', label: '100 Hz' },
  { value: '500', label: '500 Hz' },
  { value: '1000', label: '1000 Hz' },
]

const delayMs = computed(() => (extraCm.value / 100) / SPEED_OF_SOUND * 1000)
/* Phase difference in degrees at the chosen frequency, plus 180 if the polarity is flipped */
const phase = computed(() => {
  const p = 360 * Number(freq.value) * (delayMs.value / 1000) + (flipped.value ? 180 : 0)
  return ((p % 360) + 360) % 360
})
const sumAmp = computed(() => Math.abs(2 * Math.cos((phase.value * Math.PI / 180) / 2)))
const sumDb = computed(() => sumAmp.value < 0.01 ? '−∞' : (20 * Math.log10(sumAmp.value / 2)).toLocaleString('da-DK', { maximumFractionDigits: 1 }))

const W = 520
function wave(amp: number, shiftDeg: number, y0: number): string {
  let d = ''
  for (let i = 0; i <= 120; i++) {
    const x = (i / 120) * W
    const y = y0 - amp * Math.sin((x / W) * Math.PI * 6 - shiftDeg * Math.PI / 180)
    d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`
  }
  return d
}

const m1 = computed(() => wave(14, 0, 40))
const m2 = computed(() => wave(14, phase.value, 105))
/* The sum of two equal sines is one sine with amplitude 2·cos(φ/2) */
const sum = computed(() => wave(14 * sumAmp.value, phase.value / 2, 185))

const result = computed(() => {
  if (sumAmp.value < 0.3) return 'De to mikrofoner udligner næsten hinanden ved denne frekvens. Lyden bliver tynd eller forsvinder.'
  if (sumAmp.value > 1.8) return 'De to mikrofoner er i fase ved denne frekvens og lægges sammen.'
  return 'Delvis udligning. Nogle frekvenser forstærkes, andre dæmpes. Det kaldes kamfilter.'
})
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p><strong>Polaritet</strong> er en øjeblikkelig vending af signalet: plus bliver minus. Knappen (Ø) sidder øverst på de fleste kanalstrips.</p>
      <p><strong>Fase</strong> handler om tid. Står to mikrofoner i forskellig afstand til kilden, kommer lyden frem på forskellige tidspunkter, og bølgerne er forskudt i forhold til hinanden.</p>
      <p>Når to forskudte signaler lægges sammen, kan nogle frekvenser forstærkes og andre udlignes. Polaritetsknappen kan hjælpe, fx med en mikrofon over og under en lilletromme, der ellers peger hver sin vej.</p>
      <p>Lyd bevæger sig cirka 343 meter i sekundet. 1 meter ekstra afstand giver omkring 3 millisekunders forsinkelse.</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: to mikrofoner på samme kilde</figcaption>
      <GTSlider v-model="extraCm" :min="0" :max="100" :step="1" label="Mic 2 længere væk (cm)" show-value />
      <GTToggle v-model="flipped" label="Vend polariteten på mic 2" />
      <GTRadioGroup v-model="freq" name="phase-freq" label="Frekvens" :options="FREQS" />
      <svg :viewBox="`0 0 ${W} 225`" role="img" :aria-label="`Summen er ${sumDb} dB i forhold til to signaler i fase. ${result}`">
        <text x="0" y="14" class="lbl">MIC 1</text>
        <path :d="m1" class="w" />
        <text x="0" y="79" class="lbl">MIC 2{{ flipped ? ', POLARITET VENDT' : '' }}</text>
        <path :d="m2" class="w w--2" />
        <text x="0" y="152" class="lbl">SUM I BUSSEN</text>
        <path :d="sum" class="w w--sum" />
      </svg>
      <div class="readouts" aria-live="polite">
        <div><span class="k">Forsinkelse</span><span class="readout">{{ delayMs.toLocaleString('da-DK', { maximumFractionDigits: 2 }) }} ms</span></div>
        <div><span class="k">Faseforskel</span><span class="readout">{{ Math.round(phase) }}°</span></div>
        <div><span class="k">Sum</span><span class="readout">{{ sumDb }} dB</span></div>
      </div>
      <p class="result">{{ result }}</p>
    </figure>
  </div>
</template>

<style scoped>
svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.lbl {
  font-family: 'Staatliches', sans-serif;
  font-size: 13px;
  letter-spacing: 0.1em;
  fill: var(--sv-ink-2);
}

.w {
  fill: none;
  stroke: var(--sv-ink);
  stroke-width: 2;
}

.w--2 {
  stroke-dasharray: 5 3;
}

.w--sum {
  stroke: var(--sv-signal);
  stroke-width: 3;
}

.readouts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-md);
}

.readouts > div {
  display: flex;
  flex-direction: column;
}

.k {
  font-size: 0.8125rem;
  color: var(--sv-ink-3);
}

.result {
  margin: 0;
  line-height: 1.5;
}
</style>
