/** Runs small painting jobs a few milliseconds per frame, so that a tap is never kept waiting. */
export function runChores(jobs: readonly (() => void)[], budgetMs = 5): () => void {
  let next = 0;
  let raf = 0;
  const work = () => {
    const start = performance.now();
    while (next < jobs.length && performance.now() - start < budgetMs) jobs[next++]();
    raf = next < jobs.length ? requestAnimationFrame(work) : 0;
  };
  work();
  return () => cancelAnimationFrame(raf);
}
