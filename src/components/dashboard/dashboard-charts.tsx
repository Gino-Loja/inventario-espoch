"use client"

import * as React from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

type StatusDatum = {
  key: "bueno" | "regular" | "malo"
  label: string
  value: number
}

type ActivityDatum = {
  location: string
  moves: number
}

type DashboardChartsProps = {
  statusData: StatusDatum[]
  activityData: ActivityDatum[]
}

const statusConfig = {
  bueno: { label: "Bueno", color: "hsl(142 71% 45%)" },
  regular: { label: "Regular", color: "hsl(45 93% 47%)" },
  malo: { label: "Malo", color: "hsl(0 84% 60%)" },
} satisfies ChartConfig

const activityConfig = {
  moves: { label: "Movimientos", color: "var(--primary)" },
} satisfies ChartConfig

export default function DashboardCharts({ statusData, activityData }: DashboardChartsProps) {
  const totalStatus = React.useMemo(
    () => statusData.reduce((acc, item) => acc + item.value, 0),
    [statusData]
  )

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle>Movimientos por ubicación</CardTitle>
          <CardDescription>Ultimos 30 dias</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={activityConfig} className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activityData}
                margin={{ left: 8, right: 8, top: 8, bottom: 8 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="location"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  className="text-muted-foreground"
                  interval={0}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  className="text-muted-foreground"
                  allowDecimals={false}
                  domain={[0, "dataMax"]}
                  tickFormatter={(value) => Math.round(value as number).toString()}
                  tick={{ fontSize: 11 }}
                  width={32}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar dataKey="moves" fill="var(--color-moves)" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Estado de Items</CardTitle>
          <CardDescription>Distribucion actual</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ChartContainer config={statusConfig} className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={60}
                  outerRadius={90}
                  strokeWidth={0}
                >
                  {statusData.map((item) => (
                    <Cell key={item.key} fill={`var(--color-${item.key})`} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
          <div className="space-y-2 text-sm">
            {statusData.map((item) => (
              <div key={item.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: `var(--color-${item.key})` }}
                  />
                  <span>{item.label}</span>
                </div>
                <span className="font-semibold">
                  {item.value.toLocaleString("es-EC")}
                </span>
              </div>
            ))}
          </div>
          <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Total items: <span className="font-semibold text-foreground">{totalStatus}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
