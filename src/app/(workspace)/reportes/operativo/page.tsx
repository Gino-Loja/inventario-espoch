import { getAuditLogs } from "@/audit/audit.service"
import { OperativoReport } from "@/components/reports/operativo-report"
import { requireAuth } from "@/data/auth"
import { getDataQualityCounts, getInventoryByLocationReport, listItemsWithDataGaps } from "@/data/item-dto"
import { isOk } from "@/lib/result"

export const dynamic = "force-dynamic"

type OperativoReportPageProps = {
  searchParams: Promise<{
    startDate?: string
    endDate?: string
  }>
}

const DATA_GAPS_LIMIT = 50
const MOVE_LOG_LIMIT = 50

export default async function OperativoReportPage({ searchParams }: OperativoReportPageProps) {
  await requireAuth()

  const params = await searchParams
  const startDate = params.startDate ? new Date(params.startDate) : undefined
  const endDate = params.endDate ? new Date(params.endDate) : undefined

  const [inventoryResult, dataQualityResult, dataGapsResult, moveLogsResult] = await Promise.all([
    getInventoryByLocationReport(),
    getDataQualityCounts(),
    listItemsWithDataGaps(DATA_GAPS_LIMIT),
    getAuditLogs(
      {
        action: "MOVE",
        entityType: "item",
        startDate,
        endDate,
      },
      1,
      MOVE_LOG_LIMIT
    ),
  ])

  const inventoryByLocation = isOk(inventoryResult) ? inventoryResult.data : []
  const dataQuality = isOk(dataQualityResult)
    ? dataQualityResult.data
    : { total: 0, missingLocation: 0, missingCategory: 0, missingResponsible: 0 }
  const dataGaps = isOk(dataGapsResult) ? dataGapsResult.data : []

  return (
    <OperativoReport
      inventoryByLocation={inventoryByLocation}
      dataQuality={dataQuality}
      dataGaps={dataGaps}
      moveLogs={moveLogsResult.items}
      moveLogFilters={{
        startDate: params.startDate ?? "",
        endDate: params.endDate ?? "",
      }}
    />
  )
}
