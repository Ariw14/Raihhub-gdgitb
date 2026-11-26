import "server-only";

export function measure(label, run) {
  if (process.env.RAIHHUB_PERF_TRACE !== "1") return run();

  const start = performance.now();
  return Promise.resolve()
    .then(run)
    .finally(() => console.info(`[raihhub:perf] ${label} ${Math.round(performance.now() - start)}ms`));
}
