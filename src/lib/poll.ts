/**
 * Runs `task` now and every `ms`, but only while the page is on screen. An app
 * left in the background stops asking, and catches up when it comes back.
 */
export function poll(task: () => unknown, ms: number): () => void {
  let lastRun = 0
  const run = () => {
    lastRun = Date.now()
    void task()
  }
  const onVisible = () => {
    if (!document.hidden && Date.now() - lastRun >= ms) run()
  }

  run()
  const id = setInterval(() => {
    if (!document.hidden) run()
  }, ms)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    clearInterval(id)
    document.removeEventListener('visibilitychange', onVisible)
  }
}
