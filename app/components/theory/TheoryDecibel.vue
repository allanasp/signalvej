<script setup lang="ts">
/* A mic signal of 2 mV through a gain stage. The clip point is an example, real gear differs */
const MIC_V = 0.002
const CLIP_DBU = 20

const gainDb = ref(40)

const volts = computed(() => MIC_V * 10 ** (gainDb.value / 20))
const dbu = computed(() => 20 * Math.log10(volts.value / 0.775))
const headroom = computed(() => CLIP_DBU - dbu.value)
const state = computed(() => {
  if (headroom.value <= 0) return 'klip'
  if (dbu.value < -10) return 'lav'
  return 'sund'
})

const fmt = (n: number, d = 1) => n.toLocaleString('da-DK', { minimumFractionDigits: d, maximumFractionDigits: d })
const voltText = computed(() => volts.value < 1 ? `${fmt(volts.value * 1000, 0)} mV` : `${fmt(volts.value, 2)} V`)
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))}`

/* Position on a meter from −60 to +24 dBu */
const meterPos = (v: number) => `${Math.min(100, Math.max(0, ((v + 60) / 84) * 100))}%`

const STATE_TEXT = {
  lav: 'For lidt gain. Signalet ligger lavt, og når du senere skruer op, kommer støjen med op.',
  sund: 'Sundt. Signalet ligger omkring line-niveau med plads til toppe.',
  klip: 'Klip. Signalet rammer loftet og forvrænger. Det kan ingen fader senere fjerne.',
}
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p><strong>dB er et forhold.</strong> Det siger, hvor meget større eller mindre noget er end noget andet. Først med et bogstav bag får det en fast reference.</p>
      <ul>
        <li><strong>dBu:</strong> spænding målt mod 0,775 V.</li>
        <li><strong>dBV:</strong> spænding målt mod 1 V.</li>
        <li><strong>dBFS:</strong> digital skala, hvor 0 dBFS er loftet. Alt ligger derunder, så tallene er negative.</li>
      </ul>
      <p>+6 dB er cirka dobbelt spænding. +20 dB er ti gange spændingen. +10 dB opleves groft sagt som dobbelt så højt.</p>
      <p><strong>Headroom</strong> er afstanden i dB fra arbejdsniveauet op til der, hvor signalet klipper. <strong>Gain-staging</strong> er at sætte hvert trin, så signalet hverken drukner i støj eller rammer loftet.</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: løft et mic-signal på 2 mV</figcaption>
      <GTSlider v-model="gainDb" :min="0" :max="80" :step="1" label="Gain i dB" show-value />
      <div class="readouts" aria-live="polite">
        <div><span class="k">Gain</span><span class="readout">{{ gainDb }} dB</span></div>
        <div><span class="k">Spænding ud</span><span class="readout">{{ voltText }}</span></div>
        <div><span class="k">Niveau</span><span class="readout">{{ signed(dbu) }} dBu</span></div>
        <div><span class="k">Headroom</span><span class="readout">{{ headroom > 0 ? `${fmt(headroom)} dB` : 'Ingen' }}</span></div>
      </div>
      <div class="meter" aria-hidden="true">
        <span class="zone" />
        <span class="mark mark--line" :style="{ left: meterPos(4) }"><i>+4 dBu</i></span>
        <span class="mark mark--clip" :style="{ left: meterPos(CLIP_DBU) }"><i>Klip</i></span>
        <span class="needle" :style="{ left: meterPos(dbu) }" />
      </div>
      <p :class="['state', `state--${state}`]">
        <span class="readout">{{ state === 'lav' ? 'For lavt' : state === 'klip' ? 'Klipper' : 'Sundt' }}</span>
        {{ STATE_TEXT[state] }}
      </p>
      <p class="note">Udstyret i eksemplet klipper ved +{{ CLIP_DBU }} dBu. Det tal er forskelligt fra apparat til apparat.</p>
    </figure>
  </div>
</template>

<style scoped>
.readouts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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

.meter {
  position: relative;
  height: 2.5rem;
  margin-top: var(--space-md);
  border-bottom: 2px solid var(--sv-line-2);
}

.zone {
  position: absolute;
  left: 50%;
  right: 4.8%;
  bottom: 0;
  height: 0.5rem;
  background: var(--sv-line-2);
}

.mark {
  position: absolute;
  bottom: 0;
  height: 100%;
  border-left: 1px dashed var(--sv-ink-3);
}

.mark i {
  position: absolute;
  top: -1.2rem;
  left: 0.25rem;
  font-style: normal;
  font-size: 0.75rem;
  color: var(--sv-ink-2);
  white-space: nowrap;
}

.mark--clip {
  border-left: 2px solid var(--sv-warn);
}

.needle {
  position: absolute;
  bottom: 0;
  width: 4px;
  height: 100%;
  margin-left: -2px;
  background: var(--sv-signal);
  transition: left 0.15s ease-out;
}

.state {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 1px solid var(--sv-signal);
  line-height: 1.5;
}

.state--lav {
  border-style: dashed;
  border-color: var(--sv-line-2);
}

.state--klip {
  border: 2px solid var(--sv-warn);
}

.note {
  margin: 0;
  font-size: 0.875rem;
  color: var(--sv-ink-3);
}

@media (prefers-reduced-motion: reduce) {
  .needle {
    transition: none;
  }
}
</style>
