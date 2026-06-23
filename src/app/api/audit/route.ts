import { NextRequest, NextResponse } from "next/server";
import { getAuditLogs, AuditLogFilter } from "@/audit/audit.service";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  
  if (!session?.user) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Debe iniciar sesión para acceder a los logs" },
      { status: 401 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") ?? "20")));
  const action = searchParams.get("action") ?? undefined;
  const entityType = searchParams.get("entityType") ?? undefined;
  const userId = searchParams.get("userId") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const success = searchParams.get("success") ?? undefined;
  const startDate = searchParams.get("startDate") ?? undefined;
  const endDate = searchParams.get("endDate") ?? undefined;

  const parseDate = (value: string | undefined) => {
    if (!value) return undefined;
    const d = new Date(value);
    if (isNaN(d.getTime())) return undefined;
    return d;
  };

  const filter: AuditLogFilter = {
    action: action as AuditLogFilter["action"],
    entityType: entityType as AuditLogFilter["entityType"],
    userId,
    search,
    success: success === "true" ? true : success === "false" ? false : undefined,
    startDate: parseDate(startDate),
    endDate: parseDate(endDate),
  };

  try {
    const result = await getAuditLogs(filter, page, pageSize);
    
    return NextResponse.json({
      data: result.items,
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
        hasNext: result.page < result.totalPages,
        hasPrev: result.page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching audit logs:", error);
    return NextResponse.json(
      { error: "InternalError", message: "Error al obtener los logs de auditoría" },
      { status: 500 }
    );
  }
}
