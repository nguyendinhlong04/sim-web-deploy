import { NextResponse } from "next/server";
import {
  isSqlServerConfigured,
  querySqlServer,
} from "@/lib/sql-server";

/**
 * GET /api/external-data
 *
 * Example endpoint that reads from the external SQL Server.
 * - If SQL Server is not configured: returns { configured: false }.
 * - If configured: runs a simple test query and returns the result.
 *
 * For your own data, use querySqlServer() or callSqlServerProcedure() in
 * your API routes or server components with parameterized queries.
 */
export async function GET() {
  if (!isSqlServerConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        message:
          "SQL Server not configured. Set SQL_SERVER_SERVER, SQL_SERVER_DATABASE, SQL_SERVER_USER, SQL_SERVER_PASSWORD in .env",
      },
      { status: 200 }
    );
  }

  // Example: simple query to verify connection (replace with your own query)
  const result = await querySqlServer<{ test: number }>("SELECT 1 AS test");

  if (!result.ok) {
    return NextResponse.json(
      { configured: true, connected: false, error: result.error },
      { status: 502 }
    );
  }

  return NextResponse.json({
    configured: true,
    connected: true,
    data: result.data,
  });
}
