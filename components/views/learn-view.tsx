"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type AcademyCourseProgress } from "@/lib/banking-store"
import { SiteFooter } from "@/components/site-footer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { GraduationCap, Award, CheckCircle2, ArrowLeft, Coins, Trophy, BookOpen } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const COURSE_QUIZZES: Record<
  string,
  { question: string; options: string[]; correctIndex: number; lessonSummary: string }
> = {
  "what-is-pi": {
    lessonSummary:
      "Pi Network enables everyday smartphone Pioneers to participate in low-energy Stellar Consensus transactions settled sub-3 seconds on TEOS BankChain.",
    question: "Why can TEOS settle Pi Network cross-border transfers under 3 seconds?",
    options: [
      "It relies on energy-intensive Bitcoin Proof-of-Work",
      "It bridges Stellar Consensus Protocol finality without mining",
      "It routes through legacy 5-day SWIFT correspondents",
    ],
    correctIndex: 1,
  },
  "use-pi-safely": {
    lessonSummary:
      "Never share your 24-word Pi passphrase. Enable Passkey + TOTP 2FA, verify ZK-KYC privately, and use One-Time Virtual Cards.",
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
      "Generate a free Developer API key (/developers) and accept instant Pi payments converted via /api/pi/pay.",
    question: "How much does a TEOS cross-border Pi settlement fee cost merchants?",
    options: ["Less than $0.01 USD", "$45 SWIFT wire fee", "15% fixed commission"],
    correctIndex: 0,
  },
}

const V4_ACADEMY_TRACKS = [
  {
    slug: "pi-basics",
    level: "Beginner",
    title: "Pi Basics",
    rewardPi: 2,
    lessons: [
      "1. Understanding Pi Network Mainnet & Pioneer Wallets",
      "2. How Zero-Fee Peer Transfers Work Inside TEOS",
      "3. Setting Up Your Pi Auth & Recovery Guard",
    ],
    question: "What is the ONLY official identity method for TEOS BankChain?",
    options: ["Email + Password", "Pi Network Authentication (Pi Wallet)", "Third-party Social Sign-In"],
    correctIndex: 1,
  },
  {
    slug: "rwa-investing",
    level: "Intermediate",
    title: "RWA Investing",
    rewardPi: 2,
    lessons: [
      "1. What Are Foreign Real-World Assets (Napa Valley, Egypt Gold, Nile Solar, Dubai Marina)?",
      "2. Calculating 7.8% - 13.2% Annual APY Yield",
      "3. Fractional Equity: 1 Pi = 0.1% Ownership",
    ],
    question: "How much equity does 1 RWA token equal in TEOS Foreign RWA Pools?",
    options: ["0.1% fractional ownership", "100% sole ownership", "0% non-equity points"],
    correctIndex: 0,
  },
  {
    slug: "crypto-security",
    level: "Intermediate",
    title: "Crypto Security",
    rewardPi: 2,
    lessons: [
      "1. Protecting Your 24-Word Passphrase From Phishing",
      "2. Using TEOS Shield 24h Emergency Freeze",
      "3. Checking Login History & Revoking Unknown Devices",
    ],
    question: "Should you ever type your 24-word Pi passphrase into an unverified website?",
    options: ["Yes, for airdrops", "No, NEVER share your passphrase", "Only on weekends"],
    correctIndex: 1,
  },
  {
    slug: "earn-with-teos",
    level: "Expert",
    title: "How to Earn with TEOS",
    rewardPi: 2,
    lessons: [
      "1. Staking Pi up to 22% APY in 365-Day Vaults",
      "2. Earning Referral Commissions & DAO Voting XP",
      "3. Automating Returns with Conservative AI Bots",
    ],
    question: "What is the maximum annual yield on TEOS 365-Day Pi Staking?",
    options: ["2% APY", "22% APY", "0.5% APY"],
    correctIndex: 1,
  },
]

export function LearnView() {
  const { isAuthenticated, isDemoMode } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()

  const [activeCourse, setActiveCourse] = useState<AcademyCourseProgress | null>(null)
  const [activeTrackSlug, setActiveTrackSlug] = useState<string | null>(null)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const completedSlugs = state.v3?.completedAcademySlugs || ["pi-basics"]

  const handleSubmitQuiz = () => {
    if (!isAuthenticated) {
      router.push("/login")
      return
    }
    if (!activeCourse || selectedOption === null) return
    const quiz = COURSE_QUIZZES[activeCourse.slug]
    if (selectedOption !== quiz.correctIndex) {
      toast({ title: "Try Again", description: "Pick the accurate answer.", variant: "destructive" })
      return
    }
    const updated = bankingStore.completeAcademyCourse(activeCourse.slug, 100)
    setShowConfetti(true)
    setTimeout(() => setShowConfetti(false), 2800)
    toast({
      title: isDemoMode ? "Demo Transaction Successful" : `Completed & Earned +${activeCourse.piReward} π!`,
      description: `NFT Certificate minted: ${updated?.certificateHash}`,
    })
    setActiveCourse(null)
    setSelectedOption(null)
  }

  const handleCompleteTrack = () => {
    if (!isAuthenticated) {
      router.push("/login")
      return
    }
    const track = V4_ACADEMY_TRACKS.find((t) => t.slug === activeTrackSlug)
    if (!track || selectedOption === null) return
    if (selectedOption !== track.correctIndex) {
      toast({ title: "Try Again", description: "Review the 3 lessons above and try again.", variant: "destructive" })
      return
    }
    bankingStore.completeAcademyPathCourse(track.slug, track.rewardPi)
    setShowConfetti(true)
    setTimeout(() => setShowConfetti(false), 3000)
    toast({
      title: `[TEOS Graduate] +${track.rewardPi} π Rewarded!`,
      description: `Badge & NFT Certificate unlocked for ${track.title}.`,
    })
    setActiveTrackSlug(null)
    setSelectedOption(null)
  }

  const overallPct = Math.round((completedSlugs.length / V4_ACADEMY_TRACKS.length) * 100)
  const activeTrack = V4_ACADEMY_TRACKS.find((t) => t.slug === activeTrackSlug) || null

  const content = (
    <div className="space-y-6">
      <ConfettiCelebration active={showConfetti} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-accent" />
            TEOS Academy &amp; Pi University
          </h1>
          <p className="text-sm text-muted-foreground">
            Beginner · Intermediate · Expert learning paths — finish lessons, pass quizzes, earn +2 Pi &amp; NFT Certificates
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

      {/* Academy Progress + Graduate Badge */}
      <Card className="border-accent/30 bg-accent/5">
        <CardContent className="pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge className="bg-primary text-primary-foreground">Progress: {overallPct}%</Badge>
              {overallPct === 100 && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">TEOS Graduate</Badge>}
            </div>
            <span className="text-xs font-semibold tabular-nums">
              {completedSlugs.length} / {V4_ACADEMY_TRACKS.length} Paths Completed
            </span>
          </div>
          <Progress value={overallPct} className="h-2.5" />
        </CardContent>
      </Card>

      {/* 4 V4/V11.3.1 Learning Paths */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {V4_ACADEMY_TRACKS.map((track) => {
          const done = completedSlugs.includes(track.slug)
          return (
            <Card key={track.slug} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[11px]">{track.level}</Badge>
                  <Badge className="bg-emerald-600 text-white text-[11px]">+{track.rewardPi} π</Badge>
                </div>
                <CardTitle className="text-base pt-2">{track.title}</CardTitle>
                <CardDescription className="text-xs">3 Lessons + Quiz</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Progress value={done ? 100 : 0} className="h-1.5" />
                {done && (
                  <div className="rounded-md bg-emerald-500/10 border border-emerald-500/30 p-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    TEOS Graduate Certificate
                  </div>
                )}
                <Button
                  className="w-full min-h-11 bg-primary text-primary-foreground"
                  variant={done ? "outline" : "default"}
                  onClick={() => {
                    setSelectedOption(null)
                    setActiveTrackSlug(track.slug)
                  }}
                >
                  <BookOpen className="w-4 h-4 mr-1.5" />
                  {done ? "Review Lessons" : "Start Track"}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Original Core Certification Courses */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {state.academyCourses.map((course) => (
          <Card key={course.slug} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant={course.completed ? "secondary" : "outline"} className="text-xs">
                  {course.completed ? "Completed" : "Certification Quiz"}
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
                className="w-full min-h-11"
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

      {/* Learners Leaderboard */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            Academy Learners Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            { rank: 1, handle: "@nadia_scholar", score: "4/4 Paths · +8 Pi" },
            { rank: 2, handle: "@cairo_pioneer", score: "4/4 Paths · +8 Pi" },
            { rank: 3, handle: "@demo_user", score: `${completedSlugs.length}/4 Paths · +${completedSlugs.length * 2} Pi` },
          ].map((l) => (
            <div key={l.rank} className="rounded-lg border p-3 flex items-center justify-between">
              <span className="font-bold">#{l.rank} {l.handle}</span>
              <Badge variant="secondary">{l.score}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Core Course Dialog */}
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
              <Button onClick={handleSubmitQuiz} disabled={selectedOption === null} className="w-full min-h-12">
                Submit Answer &amp; Claim {activeCourse.piReward} π
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Track 3-Lesson Dialog */}
      <Dialog open={!!activeTrack} onOpenChange={() => setActiveTrackSlug(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeTrack?.title} ({activeTrack?.level})</DialogTitle>
            <DialogDescription>Complete 3 lessons + quiz to earn +{activeTrack?.rewardPi} π</DialogDescription>
          </DialogHeader>
          {activeTrack && (
            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-lg border bg-muted/40 p-3 space-y-1.5 text-xs">
                {activeTrack.lessons.map((l) => (
                  <p key={l} className="font-medium">{l}</p>
                ))}
              </div>
              <p className="font-semibold text-xs sm:text-sm">{activeTrack.question}</p>
              <div className="space-y-2">
                {activeTrack.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-colors ${
                      selectedOption === idx ? "border-accent bg-accent/10 font-semibold" : "hover:bg-muted"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <Button onClick={handleCompleteTrack} disabled={selectedOption === null} className="w-full min-h-12 bg-primary text-primary-foreground">
                Pass Quiz &amp; Claim +{activeTrack.rewardPi} π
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
