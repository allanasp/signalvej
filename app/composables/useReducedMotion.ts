/* True when the person has asked the system for less motion. False on the server */
export function useReducedMotion() {
  const reduced = useState('reduced-motion', () => false)
  onMounted(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reduced.value = mq.matches
    const onChange = (e: MediaQueryListEvent) => { reduced.value = e.matches }
    mq.addEventListener('change', onChange)
    onBeforeUnmount(() => mq.removeEventListener('change', onChange))
  })
  return reduced
}
