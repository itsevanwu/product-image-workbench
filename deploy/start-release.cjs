// Keep server.js as the stable systemd entry point across releases.
(async () => {
  const { migrate } = await import("./scripts/migrate.mjs");
  await migrate();
  process.env.WORKBENCH_QUEUE_SWEEP ??= "1";
  require("./next-server.cjs");
})().catch((error) => {
  console.error(
    "Workbench release could not start.",
    error.code ?? error.message,
  );
  process.exitCode = 1;
});
