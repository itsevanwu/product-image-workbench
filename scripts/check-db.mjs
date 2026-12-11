import { Client } from "pg";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required.");
  process.exitCode = 1;
} else {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();
    const { rows } = await client.query("SELECT current_database() AS name");
    console.log(`PostgreSQL connection verified: ${rows[0].name}`);
  } catch (error) {
    console.error(`Could not connect to PostgreSQL (${error.code ?? "connection error"}).`);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
