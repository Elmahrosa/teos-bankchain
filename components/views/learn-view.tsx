"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type AcademyCourseProgress } from "@/lib/banking-store"
import { SiteFooter } from "@/components/site-footer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { GraduationCap, Award, CheckCircle2, ArrowLeft, Coins } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const COURSE_QUIZZES: Record<
  string,
  { question: string; options: string[]; correctIndex: number; lessonSummary: string }
> = {
  "what-is-pi": {
    lessonSummary:
      "Pi Network enables everyday smartphone Pioneers to participate in low-energy Stellar Consensus transactions settled sub-3 seconds on TEOS BankChain.",
    question: "Why can TEOS settle Pi Network cross-border transfers under 3 seconds with near-zero carbon footprint?",
    options: [
      "It relies on energy-intensive Bitcoin Proof-of-Work",
      "It bridges Stellar Consensus Protocol finality without mining",
      "It routes through legacy 5-day SWIFT correspondents",
    ],
    correctIndex: 1,
  },
  "use-pi-safely": {
    lessonSummary:
      "Never share your 24-word Pi passphrase. Enable Passkey + TOTP 2FA, verify ZK-KYC privately, and use One-Time Virtual Cards for untrusted e-commerce.",
    question: "How does TEOS ZK-KYC protect your national ID privacy?",
    options: [
      "It broadcasts your National ID publicly on-chain",
      "It stores a cryptographic commitment proving Age > 18 without exposing your ID number",
      "It disables two-factor authentication",
    ],
    correctIndex: 1,
  },
  "become-merchant": {
    lessonSummary:
      "Generate a free Developer API key (/developers) with 10,000 monthly calls and accept instant Pi payments converted to EGP, USD, or SAR via /api/pi/pay.",
    question: "How much does a TEOS cross-border EGP → Pi → SAR settlement fee cost merchants?",
    options: ["Less than $0.01 USD", "$45 SWIFT wire fee", "15% fixed commission"],
    correctIndex: 0,
  },
}

export function LearnView() {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()

  const [activeCourse, setActiveCourse] = useState<AcademyCourseProgress | null>(null)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)

  const handleSubmitQuiz = () => {
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Connect your Pi Wallet to claim Pi learning rewards and mint your NFT certificate.",
      })
      router.push("/login")
      return
    }
    if (!activeCourse || selectedOption === null) return
    const quiz = COURSE_QUIZZES[activeCourse.slug]
    const passed = selectedOption === quiz.correctIndex
    if (!passed) {
      toast({
        title: "Try Again",
        description: "Review the lesson summary above and pick the accurate answer.",
        variant: "destructive",
      })
      return
    }
    const updated = bankingStore.completeAcademyCourse(activeCourse.slug, 100)
    toast({
      title: `Completed & Earned +${activeCourse.piReward} π!`,
      description: `NFT Certificate minted: ${updated?.certificateHash}`,
    })
    setActiveCourse(null)
    setSelectedOption(null)
  }

  const completedCount = state.academyCourses.filter((c) => c.completed).length
  const totalPiEarned = state.academyCourses.filter((c) => c.completed).reduce((s, c) => s + c.piReward, 0)

  const content = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            Pi University &amp; Banking Academy
          </h1>
          <p className="text-sm text-muted-foreground">
            Learn Pi security &amp; merchant rails, pass quizzes, earn Pi rewards, and mint NFT certificates
          </p>
        </div>
        {!isAuthenticated && (
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back Home
            </Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Courses Completed</p>
            <p className="text-2xl font-bold tabular-nums mt-1">
              {completedCount} / {state.academyCourses.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Pi Rewards Credited</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-primary">{totalPiEarned} π</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">NFT Certificates Minted</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-600">{completedCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {state.academyCourses.map((course) => (
          <Card key={course.slug} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant={course.completed ? "secondary" : "outline"} className="text-xs">
                  {course.completed ? "Completed" : "Interactive Quiz"}
                </Badge>
                <Badge className="bg-primary/15 text-primary border-primary/30 text-xs">
                  <Coins className="w-3 h-3 mr-1" />+{course.piReward} π
                </Badge>
              </div>
              <CardTitle className="text-base pt-2">{course.title}</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                {COURSE_QUIZZES[course.slug]?.lessonSummary}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {course.certificateHash && (
                <div className="rounded-lg border bg-emerald-500/10 p-2.5 text-xs flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-mono truncate">NFT: {course.certificateHash}</span>
                </div>
              )}
              <Button
                className="w-full"
                variant={course.completed ? "outline" : "default"}
                onClick={() => {
                  setSelectedOption(null)
                  setActiveCourse(course)
                }}
              >
                {course.completed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
                    Review &amp; Certificate
                  </>
                ) : (
                  "Start Lesson & Earn Pi"
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!activeCourse} onOpenChange={() => setActiveCourse(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeCourse?.title}</DialogTitle>
            <DialogDescription>Complete the quick verification quiz to claim +{activeCourse?.piReward} π</DialogDescription>
          </DialogHeader>
          {activeCourse && COURSE_QUIZZES[activeCourse.slug] && (
            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed">
                {COURSE_QUIZZES[activeCourse.slug].lessonSummary}
              </div>
              <p className="font-semibold">{COURSE_QUIZZES[activeCourse.slug].question}</p>
              <div className="space-y-2">
                {COURSE_QUIZZES[activeCourse.slug].options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-colors ${
                      selectedOption === idx ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <Button onClick={handleSubmitQuiz} disabled={selectedOption === null} className="w-full">
                Submit Answer &amp; Claim {activeCourse.piReward} π
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )

  if (isAuthenticated) {
    return <AppShell>{content}</AppShell>
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">{content}</main>
      <SiteFooter />
    </div>
  )
}
