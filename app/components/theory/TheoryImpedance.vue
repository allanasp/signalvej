<script setup lang="ts">
/* Plain voltage divider: how much of the source voltage reaches the input */
const { t, locale } = useI18n()
const numLocale = computed(() => locale.value === 'da' ? 'da-DK' : 'en-GB')

const SOURCES = computed(() => ['200', '100'].map(value => ({ value, label: t(`theory.impedance.sources.${value}`) })))
const zOut = ref<string>('200')
/* The slider moves in powers of ten, so it spans 10 Ω to 1 MΩ */
const exp = ref(3.3)

const zIn = computed(() => 10 ** exp.value)
const share = computed(() => zIn.value / (zIn.value + Number(zOut.value)))
const ratio = computed(() => zIn.value / Number(zOut.value))

function ohm(v: number): string {
  if (v >= 1e6) return `${(v / 1e6).toLocaleString(numLocale.value, { maximumFractionDigits: 1 })} MΩ`
  if (v >= 1e3) return `${(v / 1e3).toLocaleString(numLocale.value, { maximumFractionDigits: 1 })} kΩ`
  return `${Math.round(v)} Ω`
}
const pct = computed(() => t('theory.impedance.percent', { v: (share.value * 100).toLocaleString(numLocale.value, { maximumFractionDigits: 0 }) }))
const verdict = computed(() => t(ratio.value >= 10 ? 'theory.impedance.good' : 'theory.impedance.bad'))
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <i18n-t keypath="theory.impedance.p1" tag="p">
        <template #term><strong>{{ t('theory.impedance.p1Term') }}</strong></template>
      </i18n-t>
      <p>{{ t('theory.impedance.p2') }}</p>
      <p>{{ t('theory.impedance.p3') }} Z<sub>{{ t('theory.impedance.subIn') }}</sub> / (Z<sub>{{ t('theory.impedance.subIn') }}</sub> + Z<sub>{{ t('theory.impedance.subOut') }}</sub>).</p>
      <i18n-t keypath="theory.impedance.p4" tag="p">
        <template #term><strong>{{ t('theory.impedance.p4Term') }}</strong></template>
      </i18n-t>
      <p>{{ t('theory.impedance.p5') }}</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.impedance.caption') }}</figcaption>
      <GTRadioGroup v-model="zOut" name="z-out" :label="t('theory.impedance.senderLabel')" :options="SOURCES" />
      <GTSlider v-model="exp" :min="1" :max="6" :step="0.1" :label="t('theory.impedance.sliderLabel')" />
      <div class="readouts" aria-live="polite">
        <div><span class="k">{{ t('theory.impedance.zOut') }}</span><span class="readout">{{ ohm(Number(zOut)) }}</span></div>
        <div><span class="k">{{ t('theory.impedance.zIn') }}</span><span class="readout">{{ ohm(zIn) }}</span></div>
        <div><span class="k">{{ t('theory.impedance.reaches') }}</span><span class="readout">{{ pct }}</span></div>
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
