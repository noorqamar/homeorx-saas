import type * as net from "node:net";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { PGlite } from "@electric-sql/pglite";
import { createServer, LogLevel } from "pglite-server";

const execAsync = promisify(exec);

export interface EphemeralPostgresServer {
  databaseUrl: string;
  pg: PGlite;
  server: net.Server;
  stop: () => Promise<void>;
}

/**
 * Launches a real in-process PostgreSQL wire-protocol server backed by PGlite,
 * applies the repository's Prisma migrations asynchronously so the event loop
 * remains free to serve PG wire connections, and returns `databaseUrl` + `stop()`.
 */
export async function startEphemeralPostgres(): Promise<EphemeralPostgresServer> {
  const pg = new PGlite();
  await pg.waitReady;

  const server = createServer(pg, { logLevel: LogLevel.Error });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address();
  if (!addr || typeof addr === "string") {
    throw new Error("Failed to bind ephemeral PostgreSQL test port.");
  }

  const databaseUrl = `postgresql://postgres:postgres@127.0.0.1:${addr.port}/postgres?sslmode=disable&connection_limit=1&pool_timeout=30`;

  await execAsync("npx prisma migrate deploy", {
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
    },
  });

  return {
    databaseUrl,
    pg,
    server,
    stop: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await pg.close();
    },
  };
}
