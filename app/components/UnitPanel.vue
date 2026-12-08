<script setup lang="ts">
import { gsap } from 'gsap'
import type { TheoryId, Unit } from '~/types/signalvej'
import { LEVEL_NAME, STEPS, THEORY_NAME } from '~/data/rig'

const props = defineProps<{
  unit: Unit
  live: boolean
  reduced: boolean
}>()

const emit = defineEmits<{
  step: [delta: number]
  theory: [id: TheoryId]
}>()

const stepIndex = computed(() => STEPS.indexOf(props.unit.id))
const body = ref<HTMLElement | null>(null)

/* A short slide when the unit changes, so the eye follows the new text */
watch(() => props.unit.id, () => {
  if (props.reduced || !body.value) return
  gsap.fromTo(body.value, { opacity: 0, x: 12 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' })
})

function isMissing(text: string): boolean {
  return text.startsWith('[MANGLER]')
}
</script>

<template>
  <section class="panel" aria-labelledby="panel-title">
    <p class="kicker">
      <span v-if="stepIndex >= 0">Trin {{ stepIndex + 1 }} af {{ STEPS.length }}</span>
      <span v-else>Uden for gennemgangen</span>
      <span aria-hidden="true">·</span>
      <span>{{ live ? 'Har signal' : 'Tavs lige nu' }}</span>
    </p>

    <div ref="body" class="body">
      <h2 id="panel-title" class="title">{{ unit.name }}</h2>

      <dl class="levels">
        <div>
          <dt>Før</dt>
          <dd>{{ unit.levelIn ? LEVEL_NAME[unit.levelIn] : 'Ingen' }}</dd>
        </div>
        <div aria-hidden="true" class="arrow">→</div>
        <div>
          <dt>Efter</dt>
          <dd>{{ unit.levelOut ? LEVEL_NAME[unit.levelOut] : 'Ingen' }}</dd>
        </div>
      </dl>

      <p class="summary">{{ unit.summary }}</p>

      <ul v-if="unit.points.length" class="points">
        <li v-for="p in unit.points" :key="p" :class="{ missing: isMissing(p) }">{{ p }}</li>
      </ul>

      <div v-if="unit.theory.length" class="theory">
        <span class="theory-label">Teori her</span>
        <GTButton
          v-for="t in unit.theory"
          :key="t"
          variant="outlined"
          size="sm"
          @click="emit('theory', t)"
        >
          {{ THEORY_NAME[t] }}
        </GTButton>
      </div>
    </div>

    <div class="nav">
      <GTButton variant="outlined" :disabled="stepIndex <= 0" @click="emit('step', -1)">
        Forrige trin
      </GTButton>
      <GTButton variant="primary" :disabled="stepIndex >= STEPS.length - 1" @click="emit('step', 1)">
        Næste trin
      </GTButton>
    </div>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--color-surface, #141412);
  border: 1px solid var(--sv-line-2);
  min-height: 100%;
  box-sizing: border-box;
}

.kicker {
  margin: 0;
  display: flex;
  gap: var(--space-sm);
  font-family: 'Staatliches', sans-serif;
  font-size: 0.875rem;
  letter-spacing: 0.12em;
  color: var(--sv-ink-3);
  text-transform: uppercase;
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.title {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 2.5rem;
  line-height: 1;
}

.levels {
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.levels > div:not(.arrow) {
  border: 1px solid var(--sv-line-2);
  padding: var(--space-xs) var(--space-sm);
}

.levels dt {
  font-size: 0.75rem;
  color: var(--sv-ink-3);
}

.levels dd {
  margin: 0;
  font-size: 0.9375rem;
}

.arrow {
  color: var(--sv-ink-3);
}

.summary {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.55;
}

.points {
  margin: 0;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  color: var(--sv-ink-2);
  line-height: 1.5;
}

/* Open questions are marked in text and with a border, not by colour alone */
.points .missing {
  list-style: none;
  margin-left: -1.1rem;
  padding: var(--space-sm);
  border: 1px dashed var(--sv-warn);
  color: var(--sv-ink);
}

.theory {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
}

.theory-label {
  font-size: 0.875rem;
  color: var(--sv-ink-3);
}

.nav {
  margin-top: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}
</style>
