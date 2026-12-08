<script setup lang="ts">
const reduced = useReducedMotion()
</script>

<template>
  <!-- Decoration only: everything it shows is explained in the board below -->
  <div class="hero3d" aria-hidden="true">
    <TresCanvas :clear-alpha="0" alpha :antialias="true">
      <RackScene :reduced="reduced" />
    </TresCanvas>
  </div>
</template>

<style scoped>
.hero3d {
  width: 100%;
  height: 100%;
  min-height: 15rem;
}
</style>
