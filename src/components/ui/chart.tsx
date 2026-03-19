import * as React from "react"
import { Tooltip, type TooltipProps } from "recharts"

import { cn } from "@/lib/utils"

export type ChartConfig = Record<
  string,
  {
    label?: string
    color?: string
    icon?: React.ComponentType<{ className?: string }>
  }
>

type ChartContextValue = {
  config: ChartConfig
}

const ChartContext = React.createContext<ChartContextValue | null>(null)

function useChartContext() {
  const context = React.useContext(ChartContext)
  if (!context) {
    throw new Error("Chart components must be used within <ChartContainer />")
  }
  return context
}

function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  const colorConfig = Object.entries(config).filter(([, item]) => item.color)
  if (!colorConfig.length) return null

  const safeId = CSS.escape(id)

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: colorConfig
          .map(([key, item]) => `[data-chart="${safeId}"] { --color-${key}: ${item.color}; }`)
          .join("\n"),
      }}
    />
  )
}

export const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    config: ChartConfig
  }
>(({ id, className, children, config, ...props }, ref) => {
  const chartId = id ?? React.useId()

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        ref={ref}
        data-chart={chartId}
        className={cn("flex h-[260px] w-full items-center justify-center text-xs", className)}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        {children}
      </div>
    </ChartContext.Provider>
  )
})
ChartContainer.displayName = "ChartContainer"

export const ChartTooltip = Tooltip

type ChartTooltipContentProps = TooltipProps<number, string> &
  React.HTMLAttributes<HTMLDivElement> & {
    indicator?: "dot" | "line"
    hideLabel?: boolean
    hideIndicator?: boolean
    labelFormatter?: (label: string, payload: TooltipProps<number, string>["payload"]) => string
    nameKey?: string
  }

export const ChartTooltipContent = React.forwardRef<HTMLDivElement, ChartTooltipContentProps>(
  (
    {
      active,
      payload,
      label,
      className,
      indicator = "dot",
      hideLabel,
      hideIndicator,
      labelFormatter,
      nameKey,
      ...props
    },
    ref
  ) => {
    if (!active || !payload?.length) {
      return null
    }

    const { config } = useChartContext()
    const formattedLabel = label
      ? labelFormatter
        ? labelFormatter(label, payload)
        : label
      : ""

    return (
      <div
        ref={ref}
        className={cn(
          "min-w-[180px] rounded-lg border bg-background px-3 py-2 shadow-md",
          className
        )}
        {...props}
      >
        {!hideLabel && formattedLabel ? (
          <p className="mb-2 text-xs font-semibold text-foreground">{formattedLabel}</p>
        ) : null}
        <div className="space-y-1">
          {payload.map((item) => {
            const key = (nameKey ? item.payload?.[nameKey] : item.dataKey) ?? item.name
            const keyString = String(key)
            const chartItem = config[keyString]
            const labelText = chartItem?.label ?? item.name ?? keyString
            const color = `var(--color-${keyString})`

            return (
              <div key={`${item.dataKey}-${item.value}`} className="flex items-center gap-2">
                {!hideIndicator ? (
                  <span
                    className={cn(
                      "inline-block h-2.5 w-2.5 rounded-full",
                      indicator === "line" && "h-0.5 w-3 rounded-none"
                    )}
                    style={{ background: color }}
                  />
                ) : null}
                <span className="text-xs text-muted-foreground">{labelText}</span>
                <span className="ml-auto text-xs font-semibold text-foreground">
                  {item.value?.toLocaleString("es-EC")}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
)
ChartTooltipContent.displayName = "ChartTooltipContent"
