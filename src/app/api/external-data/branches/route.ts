import { NextResponse } from "next/server";
import { querySqlServer, isSqlServerConfigured } from "@/lib/sql-server";

/**
 * GET /api/external-data/branches
 *
 * Reads all columns from the Branches table on the external SQL Server.
 * Connection uses .env: SQL_SERVER_*
 */
export async function GET() {
  if (!isSqlServerConfigured()) {
    return NextResponse.json(
      {
        error: "SQL Server not configured",
        message:
          "Set SQL_SERVER_SERVER, SQL_SERVER_DATABASE, SQL_SERVER_USER, SQL_SERVER_PASSWORD in .env",
      },
      { status: 503 }
    );
  }

  // Try dbo.Branches first (common schema), then Branches
  let result = await querySqlServer("SELECT * FROM dbo.Branches");
  if (!result.ok && result.error.includes("Invalid object name")) {
    result = await querySqlServer("SELECT * FROM Branches");
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: 502 }
    );
  }

  return NextResponse.json({ items: result.data });
}
