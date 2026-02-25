import { getAuditLogs } from "@/audit/audit.service";
import { requireAuth } from "@/data/auth";
import { AuditLogList } from "@/components/audit/audit-log-list";

export const dynamic = "force-dynamic";

type LogsPageProps = {
  searchParams: Promise<{
    page?: string;
    action?: string;
    entityType?: string;
    search?: string;
    success?: string;
    startDate?: string;
    endDate?: string;
  }>;
};

const DEFAULT_PAGE_SIZE = 20;

export default async function LogsPage({ searchParams }: LogsPageProps) {
  await requireAuth();

  const params = await searchParams;
  const page = params.page ? parseInt(params.page) : 1;
  const action = params.action;
  const entityType = params.entityType;
  const search = params.search ?? "";
  const success = params.success;
  const startDate = params.startDate ? new Date(params.startDate) : undefined;
  const endDate = params.endDate ? new Date(params.endDate) : undefined;

  const result = await getAuditLogs(
    {
      action: action as "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "MOVE" | "ACCESS" | "EXPORT" | "IMPORT" | "RESTORE" | undefined,
      entityType: entityType as "item" | "category" | "location" | "user" | "session" | "file" | undefined,
      search,
      success: success === "true" ? true : success === "false" ? false : undefined,
      startDate,
      endDate,
    },
    page,
    DEFAULT_PAGE_SIZE
  );

  return (
    <AuditLogList
      data={result.items}
      pagination={{
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      }}
      currentFilters={{
        action: action ?? "",
        entityType: entityType ?? "",
        search,
        success: success ?? "",
        startDate: params.startDate ?? "",
        endDate: params.endDate ?? "",
      }}
    />
  );
}
