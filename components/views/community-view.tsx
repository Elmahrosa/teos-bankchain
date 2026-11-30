"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Heart, MessageCircle, Share2, Users, Sparkles, Send } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const TOP_PIONEERS = [
  { handle: "@cairo_whale", bio: "Gold RWA & AI Trading Pioneer", followers: "14.2k" },
  { handle: "@elena_pi", bio: "Global Pi Travel & Merchant Lead", followers: "8.9k" },
  { handle: "@dubai_quant", bio: "DeFi Staking & Napa Vineyard Collector", followers: "6.4k" },
]

export function CommunityView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [content, setContent] = useState("")
  const [hashtagsRaw, setHashtagsRaw] = useState("#PiToTheMoon #TEOSBank")
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({})

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return
    const tags = hashtagsRaw
      .split(/\s+/)
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
      .filter((t) => t.length > 1)
    bankingStore.createCommunityPost(content, tags)
    setContent("")
    toast({ title: "Posted to TEOS Pioneer Feed!", description: "+5 XP earned" })
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Users className="w-6 h-6 text-[#593B8B]" />
              TEOS Community — Global Pioneer Social Feed
            </h1>
            <Badge className="bg-emerald-600 text-white">100,000+ Pioneers</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Share RWA milestones, staking yields, travel tips, and connect with verified Pi citizens.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Feed Column */}
          <div className="lg:col-span-8 space-y-4">
            <Card className="border-[#593B8B]/25">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Broadcast to Pioneers</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePost} className="space-y-3">
                  <Textarea
                    rows={3}
                    placeholder="Share your latest Pi Wallet transaction, RWA purchase, or AI Banker insight..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    required
                  />
                  <div className="flex flex-wrap gap-2 items-center">
                    <Input
                      className="flex-1 text-xs"
                      value={hashtagsRaw}
                      onChange={(e) => setHashtagsRaw(e.target.value)}
                      placeholder="#PiToTheMoon #TEOSBank"
                    />
                    <Button type="submit" className="bg-[#593B8B] hover:bg-[#492e75] text-white">
                      <Sparkles className="w-4 h-4 mr-1.5" /> Publish Post
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {state.v3.communityPosts.map((post) => (
              <Card key={post.id}>
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#593B8B] text-white flex items-center justify-center text-xs font-bold">
                        {post.avatarSeed}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{post.author}</p>
                        <p className="text-xs font-mono text-muted-foreground">{post.handle}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>

                  <p className="text-sm leading-relaxed">{post.content}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {post.hashtags.map((h) => (
                      <Badge key={h} variant="secondary" className="text-[11px]">
                        {h}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 pt-2 border-t text-xs">
                    <Button size="sm" variant="ghost" onClick={() => bankingStore.toggleLikePost(post.id)}>
                      <Heart className={`w-4 h-4 mr-1 ${post.likedByMe ? "fill-rose-500 text-rose-500" : ""}`} />
                      {post.likes}
                    </Button>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <MessageCircle className="w-4 h-4" /> {post.comments.length}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${post.author}: ${post.content}`)
                        toast({ title: "Post Link Copied!" })
                      }}
                    >
                      <Share2 className="w-4 h-4 mr-1" /> Share
                    </Button>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-1.5 rounded-lg bg-muted/40 p-2.5 text-xs">
                      {post.comments.map((c) => (
                        <p key={c.id}>
                          <strong className="font-mono">{c.author}:</strong> {c.text}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Input
                      className="h-8 text-xs"
                      placeholder="Write a comment..."
                      value={commentInputs[post.id] || ""}
                      onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8"
                      onClick={() => {
                        const txt = commentInputs[post.id] || ""
                        if (!txt.trim()) return
                        bankingStore.addPostComment(post.id, txt)
                        setCommentInputs((prev) => ({ ...prev, [post.id]: "" }))
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Top Pioneers Follow Sidebar */}
          <Card className="lg:col-span-4 h-fit">
            <CardHeader>
              <CardTitle className="text-base">Top Pioneers to Follow</CardTitle>
              <CardDescription>Verified RWA &amp; Treasury Leaders</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {TOP_PIONEERS.map((tp) => {
                const following = state.v3.followedHandles.includes(tp.handle)
                return (
                  <div key={tp.handle} className="rounded-lg border p-3 text-xs flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-bold text-sm">{tp.handle}</p>
                      <p className="text-muted-foreground">{tp.bio} · {tp.followers}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={following ? "secondary" : "default"}
                      className={!following ? "bg-[#593B8B] text-white" : ""}
                      onClick={() => bankingStore.toggleFollowHandle(tp.handle)}
                    >
                      {following ? "Following" : "Follow"}
                    </Button>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </TeosPageShell>
  )
}
