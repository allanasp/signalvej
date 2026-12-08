<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()
const digital = ref(true)
const peak = ref(-12)

const chain = computed(() => digital.value
  ? ['Mic', 'Preamp', 'A/D', 'Kanal og bus', 'D/A', 'Højttaler']
  : ['Mic', 'Preamp', 'Kanal og bus', 'Højttaler'])
const isConv = (s: string) => s === 'A/D' || s === 'D/A'

const list = ref<HTMLElement | null>(null)
watch(digital, async () => {
  await nextTick()
  if (reduced.value || !list.value) return
  gsap.from(list.value.querySelectorAll('.conv'), { scale: 0.4, opacity: 0, duration: 0.4, ease: 'back.out(2)', stagger: 0.1 })
})

const clipped = computed(() => peak.value > 0)
const pos = (v: number) => `${((Math.min(v, 0) + 60) / 66) * 100}%`
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p>På en digital pult bliver signalet til tal lige efter den analoge preamp. Det sker i <strong>A/D-konverteren</strong>. Ved de fysiske udgange bliver det til spænding igen i <strong>D/A-konverteren</strong>.</p>
      <p>Digitalt er 0 dBFS loftet. Der findes ingen værdier over. Et signal, der skulle være højere, bliver skåret af, og det lyder grimt med det samme. Derfor holder man god afstand. En almindelig tommelfingerregel er at ligge omkring −18 dBFS i gennemsnit.</p>
      <p>Konvertering og digital behandling tager lidt tid. Den forsinkelse kaldes <strong>latency</strong>, og den kan mærkes i en musikers medhør.</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: analog eller digital kæde</figcaption>
      <GTToggle v-model="digital" label="Digital pult" />
      <ol ref="list" class="chain" aria-label="Kæden fra mikrofon til højttaler">
        <li v-for="s in chain" :key="s" :class="{ conv: isConv(s) }">{{ s }}</li>
      </ol>
      <GTSlider v-model="peak" :min="-60" :max="6" :step="1" label="Toppen af signalet i dBFS" show-value />
      <div class="meter" aria-hidden="true">
        <span class="fill" :style="{ width: pos(peak) }" />
        <span class="mark" :style="{ left: pos(-18) }"><i>−18</i></span>
        <span class="ceil"><i>0 dBFS</i></span>
      </div>
      <p :class="['result', { clip: clipped }]" aria-live="polite">
        <span class="readout">{{ clipped ? 'Klip' : `${peak} dBFS` }}</span>
        {{ clipped ? 'Over 0 dBFS findes ikke. Toppen bliver skåret flad, og forvrængningen er hørbar.' : 'Under loftet. Afstanden op til 0 dBFS er dit digitale headroom.' }}
      </p>
    </figure>
  </div>
</template>

<style scoped>
.chain {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.chain li {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--sv-line-2);
  font-family: 'Staatliches', sans-serif;
  letter-spacing: 0.06em;
}

.chain li:not(:last-child)::after {
  content: ' →';
  color: var(--sv-ink-3);
}

.chain .conv {
  border: 2px solid var(--sv-signal);
}

.meter {
  position: relative;
  height: 1rem;
  margin-top: var(--space-md);
  background: var(--sv-line);
}

.fill {
  display: block;
  height: 100%;
  background: var(--sv-signal);
  transition: width 0.12s ease-out;
}

.mark,
.ceil {
  position: absolute;
  top: -0.4rem;
  bottom: -0.4rem;
  border-left: 1px dashed var(--sv-ink-3);
}

.ceil {
  left: 90.9%;
  border-left: 2px solid var(--sv-warn);
}

.mark i,
.ceil i {
  position: absolute;
  top: -1.2rem;
  left: 0.25rem;
  font-style: normal;
  font-size: 0.75rem;
  white-space: nowrap;
  color: var(--sv-ink-2);
}

.result {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 1px solid var(--sv-signal);
  line-height: 1.5;
}

.result.clip {
  border: 2px solid var(--sv-warn);
}

@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
