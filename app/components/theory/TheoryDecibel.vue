<script setup lang="ts">
/* A mic signal of 2 mV through a gain stage. The clip point is an example, real gear differs */
const MIC_V = 0.002
const CLIP_DBU = 20

const { t, locale } = useI18n()

const gainDb = ref(40)

const volts = computed(() => MIC_V * 10 ** (gainDb.value / 20))
const dbu = computed(() => 20 * Math.log10(volts.value / 0.775))
const headroom = computed(() => CLIP_DBU - dbu.value)
const state = computed(() => {
  if (headroom.value <= 0) return 'klip'
  if (dbu.value < -10) return 'lav'
  return 'sund'
})

const numLocale = computed(() => locale.value === 'da' ? 'da-DK' : 'en-GB')
const fmt = (n: number, d = 1) => n.toLocaleString(numLocale.value, { minimumFractionDigits: d, maximumFractionDigits: d })
const voltText = computed(() => volts.value < 1
  ? t('theory.decibel.mv', { v: fmt(volts.value * 1000, 0) })
  : t('theory.decibel.volts', { v: fmt(volts.value, 2) }))
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))}`

/* Position on a meter from −60 to +24 dBu */
const meterPos = (v: number) => `${Math.min(100, Math.max(0, ((v + 60) / 84) * 100))}%`
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p><strong>{{ t('theory.decibel.p1Strong') }}</strong> {{ t('theory.decibel.p1') }}</p>
      <ul>
        <li><strong>dBu:</strong> {{ t('theory.decibel.refs.dbu') }}</li>
        <li><strong>dBV:</strong> {{ t('theory.decibel.refs.dbv') }}</li>
        <li><strong>dBFS:</strong> {{ t('theory.decibel.refs.dbfs') }}</li>
      </ul>
      <p>{{ t('theory.decibel.p3') }}</p>
      <i18n-t keypath="theory.decibel.p4" tag="p">
        <template #headroom><strong>{{ t('theory.decibel.headroomTerm') }}</strong></template>
        <template #gainStaging><strong>{{ t('theory.decibel.gainStagingTerm') }}</strong></template>
      </i18n-t>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.decibel.caption') }}</figcaption>
      <GTSlider v-model="gainDb" :min="0" :max="80" :step="1" :label="t('theory.decibel.sliderLabel')" show-value />
      <div class="readouts" aria-live="polite">
        <div><span class="k">{{ t('theory.decibel.gain') }}</span><span class="readout">{{ t('theory.decibel.db', { v: gainDb }) }}</span></div>
        <div><span class="k">{{ t('theory.decibel.voltageOut') }}</span><span class="readout">{{ voltText }}</span></div>
        <div><span class="k">{{ t('theory.decibel.level') }}</span><span class="readout">{{ t('theory.decibel.dbu', { v: signed(dbu) }) }}</span></div>
        <div><span class="k">{{ t('theory.decibel.headroom') }}</span><span class="readout">{{ headroom > 0 ? t('theory.decibel.db', { v: fmt(headroom) }) : t('theory.decibel.none') }}</span></div>
      </div>
      <div class="meter" aria-hidden="true">
        <span class="zone" />
        <span class="mark mark--line" :style="{ left: meterPos(4) }"><i>+4 dBu</i></span>
        <span class="mark mark--clip" :style="{ left: meterPos(CLIP_DBU) }"><i>{{ t('theory.decibel.clipMark') }}</i></span>
        <span class="needle" :style="{ left: meterPos(dbu) }" />
      </div>
      <p :class="['state', `state--${state}`]">
        <span class="readout">{{ t(`theory.decibel.stateLabel.${state}`) }}</span>
        {{ t(`theory.decibel.stateText.${state}`) }}
      </p>
      <p class="note">{{ t('theory.decibel.note', { clip: CLIP_DBU }) }}</p>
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
