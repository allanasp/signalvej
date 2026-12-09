<script setup lang="ts">
const SPEED_OF_SOUND = 343 /* m/s at room temperature */

const { t, locale } = useI18n()
const numLocale = computed(() => locale.value === 'da' ? 'da-DK' : 'en-GB')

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
const sumDb = computed(() => sumAmp.value < 0.01 ? '−∞' : (20 * Math.log10(sumAmp.value / 2)).toLocaleString(numLocale.value, { maximumFractionDigits: 1 }))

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
  if (sumAmp.value < 0.3) return t('theory.phase.result.cancel')
  if (sumAmp.value > 1.8) return t('theory.phase.result.inPhase')
  return t('theory.phase.result.partial')
})
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <i18n-t keypath="theory.phase.p1" tag="p">
        <template #term><strong>{{ t('theory.phase.p1Term') }}</strong></template>
      </i18n-t>
      <i18n-t keypath="theory.phase.p2" tag="p">
        <template #term><strong>{{ t('theory.phase.p2Term') }}</strong></template>
      </i18n-t>
      <p>{{ t('theory.phase.p3') }}</p>
      <p>{{ t('theory.phase.p4') }}</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.phase.caption') }}</figcaption>
      <GTSlider v-model="extraCm" :min="0" :max="100" :step="1" :label="t('theory.phase.distanceLabel')" show-value />
      <GTToggle v-model="flipped" :label="t('theory.phase.flipLabel')" />
      <GTRadioGroup v-model="freq" name="phase-freq" :label="t('theory.phase.freqLabel')" :options="FREQS" />
      <svg :viewBox="`0 0 ${W} 225`" role="img" :aria-label="t('theory.phase.aria', { db: sumDb, result })">
        <text x="0" y="14" class="lbl">{{ t('theory.phase.mic1') }}</text>
        <path :d="m1" class="w" />
        <text x="0" y="79" class="lbl">{{ t('theory.phase.mic2') }}{{ flipped ? t('theory.phase.flipped') : '' }}</text>
        <path :d="m2" class="w w--2" />
        <text x="0" y="152" class="lbl">{{ t('theory.phase.sumLabel') }}</text>
        <path :d="sum" class="w w--sum" />
      </svg>
      <div class="readouts" aria-live="polite">
        <div><span class="k">{{ t('theory.phase.delay') }}</span><span class="readout">{{ t('theory.phase.ms', { v: delayMs.toLocaleString(numLocale, { maximumFractionDigits: 2 }) }) }}</span></div>
        <div><span class="k">{{ t('theory.phase.phaseDiff') }}</span><span class="readout">{{ t('theory.phase.deg', { v: Math.round(phase) }) }}</span></div>
        <div><span class="k">{{ t('theory.phase.sum') }}</span><span class="readout">{{ t('theory.phase.db', { v: sumDb }) }}</span></div>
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
  letter-spacing: 0.04em;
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
