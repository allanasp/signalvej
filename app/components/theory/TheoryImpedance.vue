<script setup lang="ts">
/* Plain voltage divider: how much of the source voltage reaches the input */
const SOURCES = [
  { value: '200', label: 'Mikrofon, 200 Ω (eksempel)' },
  { value: '100', label: 'Line-udgang, 100 Ω (eksempel)' },
]
const zOut = ref<string>('200')
/* The slider moves in powers of ten, so it spans 10 Ω to 1 MΩ */
const exp = ref(3.3)

const zIn = computed(() => 10 ** exp.value)
const share = computed(() => zIn.value / (zIn.value + Number(zOut.value)))
const ratio = computed(() => zIn.value / Number(zOut.value))

function ohm(v: number): string {
  if (v >= 1e6) return `${(v / 1e6).toLocaleString('da-DK', { maximumFractionDigits: 1 })} MΩ`
  if (v >= 1e3) return `${(v / 1e3).toLocaleString('da-DK', { maximumFractionDigits: 1 })} kΩ`
  return `${Math.round(v)} Ω`
}
const pct = computed(() => `${(share.value * 100).toLocaleString('da-DK', { maximumFractionDigits: 0 })} %`)
const verdict = computed(() => ratio.value >= 10
  ? 'Indgangen er mindst ti gange udgangen. Næsten hele spændingen når frem.'
  : 'Indgangen er under ti gange udgangen. En mærkbar del af spændingen går tabt.')
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p><strong>Impedans</strong> er vekselstrømsmodstand, målt i ohm (Ω).</p>
      <p>I lydudstyr vil man have så meget af spændingen frem som muligt. Derfor skal modtagerens indgangsimpedans være meget højere end afsenderens udgangsimpedans. Tommelfingerreglen er mindst ti gange. Det kaldes bridging eller spændingstilpasning.</p>
      <p>Udgangen og indgangen virker som en spændingsdeler: andelen, der når frem, er Z<sub>ind</sub> / (Z<sub>ind</sub> + Z<sub>ud</sub>).</p>
      <p><strong>Passive pickupper</strong> har høj udgangsimpedans. Møder de en for lav indgang, mister de både niveau og diskant. Derfor bruger man en Hi-Z-indgang eller en DI-boks.</p>
      <p>Regnestykket her ser bort fra, at impedans ændrer sig med frekvensen. Det er netop det, der koster diskant på guitaren.</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: skru på indgangsimpedansen</figcaption>
      <GTRadioGroup v-model="zOut" name="z-out" label="Afsender" :options="SOURCES" />
      <GTSlider v-model="exp" :min="1" :max="6" :step="0.1" label="Indgangsimpedans (10 Ω til 1 MΩ)" />
      <div class="readouts" aria-live="polite">
        <div><span class="k">Z ud</span><span class="readout">{{ ohm(Number(zOut)) }}</span></div>
        <div><span class="k">Z ind</span><span class="readout">{{ ohm(zIn) }}</span></div>
        <div><span class="k">Når frem</span><span class="readout">{{ pct }}</span></div>
      </div>
      <div class="bar" aria-hidden="true"><span class="fill" :style="{ width: `${share * 100}%` }" /><span class="ten" /></div>
      <p class="result">{{ verdict }}</p>
    </figure>
  </div>
</template>

<style scoped>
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

.bar {
  position: relative;
  height: 1rem;
  background: var(--sv-line);
}

.fill {
  display: block;
  height: 100%;
  background: var(--sv-signal);
  transition: width 0.15s ease-out;
}

/* 10:1 gives about 91 % */
.ten {
  position: absolute;
  left: 90.9%;
  top: -0.25rem;
  bottom: -0.25rem;
  border-left: 2px dashed var(--sv-ink);
}

.result {
  margin: 0;
  line-height: 1.5;
}

@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
