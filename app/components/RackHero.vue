<script setup lang="ts">
const reduced = useReducedMotion()

/* The rack is decoration. Without WebGL it is left out, so the page still works */
const canDraw = ref(false)

const hasWebGL = () => {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

onMounted(() => {
  canDraw.value = hasWebGL()
})

/* If three.js still fails to start, hide the rack and stop the error here instead of showing an error page */
onErrorCaptured(() => {
  canDraw.value = false
  return false
})
</script>

<template>
  <!-- Decoration only: everything it shows is explained in the board below -->
  <div class="hero3d" aria-hidden="true">
    <TresCanvas v-if="canDraw" :clear-alpha="0" alpha :antialias="true">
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
