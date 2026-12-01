import { AlertTriangle } from "lucide-react"

export function FinancialDisclaimer({ extraText }: { extraText?: string }) {
  return (
    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
      <div className="space-y-0.5 leading-relaxed">
        <p className="font-semibold">
          Trading involves risk. Past performance does not guarantee future results. TEOS is not a bank. Pi is not fiat.
        </p>
        {extraText && <p className="text-[11px] opacity-90">{extraText}</p>}
      </div>
    </div>
  )
}
