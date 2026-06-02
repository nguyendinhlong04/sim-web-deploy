/**
 * SQL Server client for reading data from an external/internal system
 * that uses Microsoft SQL Server. Use for read-only queries only.
 *
 * Required env: SQL_SERVER_SERVER, SQL_SERVER_DATABASE, SQL_SERVER_USER, SQL_SERVER_PASSWORD
 * Optional: SQL_SERVER_PORT (default 1433), SQL_SERVER_ENCRYPT (default true)
 */
import sql from "mssql";

let pool: sql.ConnectionPool | null = null;

export type SqlServerConfig = {
  server: string;
  database: string;
  user: string;
  password: string;
  port?: number;
  encrypt?: boolean;
  trustServerCertificate?: boolean;
};

function getConfig(): SqlServerConfig | null {
  const server = process.env.SQL_SERVER_SERVER;
  const database = process.env.SQL_SERVER_DATABASE;
  const user = process.env.SQL_SERVER_USER;
  const password = process.env.SQL_SERVER_PASSWORD;
  if (!server || !database || !user || !password) {
    return null;
  }
  const port = process.env.SQL_SERVER_PORT
    ? parseInt(process.env.SQL_SERVER_PORT, 10)
    : 1433;
  const encrypt = process.env.SQL_SERVER_ENCRYPT !== "false";
  // Default true so internal SQL Server with self-signed cert works; set to "false" to disable
  const trustServerCertificate =
    process.env.SQL_SERVER_TRUST_CERTIFICATE !== "false";

  return {
    server,
    database,
    user,
    password,
    port: Number.isNaN(port) ? 1433 : port,
    encrypt,
    trustServerCertificate,
  };
}

/**
 * Get a connection pool to the external SQL Server. Returns null if config is missing.
 * On connection failure, throws with message so caller can expose it.
 */
export async function getSqlServerPool(): Promise<sql.ConnectionPool | null> {
  const config = getConfig();
  if (!config) return null;

  if (pool) return pool;

  try {
    pool = await sql.connect({
      server: config.server,
      database: config.database,
      user: config.user,
      password: config.password,
      port: config.port,
      connectionTimeout: 8000,
      requestTimeout: 12000,
      options: {
        encrypt: config.encrypt,
        trustServerCertificate: config.trustServerCertificate ?? true,
        enableArithAbort: true,
      },
      pool: {
        max: 3,
        min: 0,
        idleTimeoutMillis: 20000,
        acquireTimeoutMillis: 8000,
      },
    });
    return pool;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sql-server] Connection failed:", message);
    pool = null;
    throw new Error(`SQL Server connection: ${message}`);
  }
}

export type QueryResult<T> =
  | { ok: true; data: T[] }
  | { ok: false; error: string };

/**
 * Execute a read-only query on the external SQL Server.
 * @param query - Raw SQL (use parameters to avoid injection)
 * @returns { ok, data } or { ok: false, error } so caller can show the real error
 */
export async function querySqlServer<T = unknown>(
  query: string,
  params?: { name: string; type: sql.ISqlType; value: unknown }[]
): Promise<QueryResult<T>> {
  let poolInstance: sql.ConnectionPool | null = null;
  try {
    poolInstance = await getSqlServerPool();
  } catch (connErr) {
    const msg = connErr instanceof Error ? connErr.message : String(connErr);
    return { ok: false, error: msg };
  }
  if (!poolInstance) {
    return { ok: false, error: "SQL Server not configured (missing env)" };
  }

  try {
    const request = poolInstance.request();
    if (params?.length) {
      for (const p of params) {
        request.input(p.name, p.type, p.value);
      }
    }
    const result = await request.query<T>(query);
    return { ok: true, data: result.recordset ?? [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sql-server] Query error:", message);
    return { ok: false, error: message };
  }
}

/**
 * Call stored procedure on the external SQL Server (read-only usage).
 */
export async function callSqlServerProcedure<T = unknown>(
  procedureName: string,
  params?: { name: string; type: sql.ISqlType; value: unknown }[]
): Promise<T[] | null> {
  let poolInstance: sql.ConnectionPool | null = null;
  try {
    poolInstance = await getSqlServerPool();
  } catch {
    return null;
  }
  if (!poolInstance) return null;

  try {
    const request = poolInstance.request();
    if (params?.length) {
      for (const p of params) {
        request.input(p.name, p.type, p.value);
      }
    }
    const result = await request.execute(procedureName);
    const sets = result.recordsets as sql.IRecordSet<T>[] | undefined;
    const set = sets?.[0];
    return Array.isArray(set) ? (set as T[]) : null;
  } catch (err) {
    console.error("[sql-server] Procedure error:", err);
    return null;
  }
}

/**
 * Check if SQL Server integration is configured.
 */
export function isSqlServerConfigured(): boolean {
  return getConfig() !== null;
}
