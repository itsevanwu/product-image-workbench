// The project ships as a long-running Node service. Skip worker startup during
// static builds and on runtimes that cannot host a persistent background timer.
export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.WORKBENCH_QUEUE_SWEEP === "1" &&
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    process.env.DATABASE_URL
  ) {
    const { startWorkflowSweep } = await import(
      "./features/projects/server/sweep"
    );
    startWorkflowSweep();
  }
}
