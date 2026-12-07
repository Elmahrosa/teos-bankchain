import Link from "next/link"
import { TeosPageShell } from "@/components/teos-page-shell"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Lock } from "lucide-react"

export function AltAssetsUnavailable({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <TeosPageShell>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        <p className="text-xs text-muted-foreground">
          This build accepts Pi only. Non-Pi assets are disabled.
        </p>
        <Button asChild variant="outline" className="mt-2 min-h-11">
          <Link href="/">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    </TeosPageShell>
  )
}
