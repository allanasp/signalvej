<script setup lang="ts">
import type { TheoryId } from '~/types/signalvej'
import { SOURCES } from '~/data/sources'

const props = defineProps<{ topic: TheoryId }>()

const { t } = useI18n()
const list = computed(() => SOURCES[props.topic])
</script>

<template>
  <section class="sources" :aria-labelledby="`kilder-${topic}`">
    <h3 :id="`kilder-${topic}`" class="sources-title">{{ t('sources.title') }}</h3>
    <ol class="sources-list">
      <li v-for="s in list" :key="s.url">
        <a :href="s.url" target="_blank" rel="noopener"><span lang="en">{{ s.title }}</span><span class="sr-only"> ({{ t('sources.newTab') }})</span></a>
        <span class="by">{{ s.by }}<template v-if="s.year">, {{ s.year }}</template></span>
        <span v-if="s.paywall" class="flag">{{ t('sources.paywall') }}</span>
        <span class="backs">{{ t(`sources.backs.${s.backs}`) }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.sources {
  margin-top: var(--space-xl);
  padding-top: var(--space-md);
  border-top: 1px solid var(--sv-line);
}

.sources-title {
  margin: 0 0 var(--space-sm);
  font-family: 'Alata', sans-serif;
  font-size: 1rem;
  color: var(--sv-ink);
}

.sources-list {
  margin: 0;
  padding-left: 1.5rem;
  display: grid;
  gap: var(--space-sm);
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--sv-ink-2);
}

.sources-list a {
  color: var(--sv-ink);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.sources-list a:focus-visible {
  outline: 2px solid var(--sv-signal);
  outline-offset: 2px;
}

.by {
  margin-left: 0.35em;
}

.by::before {
  content: '· ';
}

.flag {
  margin-left: 0.5em;
  padding: 0 0.35em;
  border: 1px solid var(--sv-line-2);
  font-size: 0.8125rem;
}

/* What the source backs, so a reader can find the claim it belongs to */
.backs {
  display: block;
  color: var(--sv-ink-3);
}
</style>
