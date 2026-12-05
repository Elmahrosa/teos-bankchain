"use client"

import { Check, Languages } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useI18n } from "@/components/i18n-provider"
import { APP_LANGUAGES } from "@/lib/i18n"

type LanguageSwitcherProps = {
  compact?: boolean
  className?: string
}

export function LanguageSwitcher({ compact = false, className }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useI18n()
  const activeLanguage = APP_LANGUAGES.find((item) => item.code === language) ?? APP_LANGUAGES[0]
  const changeLanguageLabel = t("Change language")

  return (
    <div data-i18n-ignore className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={
              compact
                ? "h-9 gap-1.5 px-2 text-[0.65rem] font-semibold uppercase tracking-[0.12em]"
                : "h-10 w-full justify-between gap-3 px-3 text-xs font-semibold uppercase tracking-[0.12em]"
            }
            aria-label={changeLanguageLabel}
            title={changeLanguageLabel}
          >
            <span className="inline-flex items-center gap-2">
              <Languages className="h-4 w-4" aria-hidden="true" />
              {!compact && <span className="normal-case tracking-normal">{activeLanguage.nativeLabel}</span>}
            </span>
            <span className="font-mono text-[0.65rem] text-muted-foreground">{language.toUpperCase()}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" data-i18n-ignore className="w-56">
          {APP_LANGUAGES.map((item) => (
            <DropdownMenuItem
              key={item.code}
              onClick={() => setLanguage(item.code)}
              className="flex items-center justify-between gap-3"
            >
              <span className="flex flex-col">
                <span>{item.nativeLabel}</span>
                <span className="text-[0.65rem] text-muted-foreground">{item.label}</span>
              </span>
              {language === item.code && <Check className="h-4 w-4 text-accent" aria-hidden="true" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
