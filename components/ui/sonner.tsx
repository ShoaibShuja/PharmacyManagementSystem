"use client"

import { Toaster as Sonner } from "sonner"
import { useTranslations } from "next-intl"
import { useTheme } from "@/components/providers/theme-provider"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme()
  const t = useTranslations()

  return (
    <Sonner
      theme={theme}
      containerAriaLabel={t("notifications")}
      className="toaster group"
      toastOptions={{
        closeButtonAriaLabel: t("close"),
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
