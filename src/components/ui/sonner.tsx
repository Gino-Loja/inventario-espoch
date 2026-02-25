"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { IconCircleCheck, IconInfoCircle, IconAlertTriangle, IconAlertOctagon, IconLoader } from "@tabler/icons-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <IconCircleCheck className="size-5 text-green-600" />
        ),
        info: (
          <IconInfoCircle className="size-5 text-blue-600" />
        ),
        warning: (
          <IconAlertTriangle className="size-5 text-yellow-600" />
        ),
        error: (
          <IconAlertOctagon className="size-5 text-red-600" />
        ),
        loading: (
          <IconLoader className="size-5 animate-spin text-primary" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          title: "text-foreground",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
          success: "border-green-600 bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-100 dark:border-green-800 [&_svg]:text-green-600",
          error: "border-red-600 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100 dark:border-red-800 [&_svg]:text-red-600",
          warning: "border-yellow-600 bg-yellow-50 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-100 dark:border-yellow-800 [&_svg]:text-yellow-600",
          info: "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100 dark:border-blue-800 [&_svg]:text-blue-600",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
