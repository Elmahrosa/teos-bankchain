"use client"

import type React from "react"
import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface SupportTicketDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  language?: "en" | "ar"
  conversationHistory?: unknown[]
}

export function SupportTicketDialog({
  open,
  onOpenChange,
  language = "en",
  conversationHistory,
}: SupportTicketDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [ticketId, setTicketId] = useState<string>("")
  const [error, setError] = useState<string>("")
  const [formData, setFormData] = useState({
    name: "",
    piUsername: "",
    priority: "medium",
    category: "general",
    subject: "",
    description: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/v1/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          language,
          conversationHistory,
        }),
      })

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || "Failed to submit support ticket")
      }

      await fetch("/api/v1/compliance/audit-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "support_ticket_created",
          action: "create_ticket",
          resource_type: "support_ticket",
          details: { ticketId: data.ticket?.id, category: formData.category, priority: formData.priority },
        }),
      }).catch(() => undefined)

      const newTicketId = data.ticket?.id || `TKT-${Date.now().toString().slice(-8)}`
      setTicketId(newTicketId)
      setSubmitted(true)

      toast({
        title: language === "ar" ? "تم إنشاء التذكرة" : "Support Ticket Created",
        description: `Reference ${newTicketId}`,
      })

      setTimeout(() => {
        setSubmitted(false)
        onOpenChange(false)
        setFormData({
          name: "",
          piUsername: "",
          priority: "medium",
          category: "general",
          subject: "",
          description: "",
        })
      }, 3500)
    } catch (err: any) {
      setError(err.message || "Failed to create support ticket")
    } finally {
      setIsSubmitting(false)
    }
  }

  const isArabic = language === "ar"

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">
                {isArabic ? "تم إنشاء التذكرة بنجاح" : "Ticket Created Successfully"}
              </h3>
              <p className="text-sm text-muted-foreground font-mono">
                {isArabic ? `رقم التذكرة: ${ticketId}` : `Ticket ID: ${ticketId}`}
              </p>
              <p className="text-sm text-muted-foreground">
                {isArabic
                  ? "سيتواصل معك فريق الدعم خلال 4 ساعات عمل"
                  : "Our support team will contact you within 4 business hours"}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isArabic ? "إنشاء تذكرة دعم" : "Create Support Ticket"}</DialogTitle>
          <DialogDescription>
            {isArabic
              ? "املأ النموذج أدناه وسيتواصل معك فريق الدعم قريباً"
              : "Fill out the form below and our support team will get back to you soon"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">{isArabic ? "الاسم" : "Name"}</Label>
              <Input
                id="name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={isArabic ? "الاسم الكامل" : "Full name"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="piUsername">{isArabic ? "اسم مستخدم Pi" : "Pi Username"}</Label>
              <Input
                id="piUsername"
                type="text"
                required
                value={formData.piUsername}
                onChange={(e) => setFormData({ ...formData, piUsername: e.target.value })}
                placeholder="@pioneer_username"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">{isArabic ? "الأولوية" : "Priority"}</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData({ ...formData, priority: value })}
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{isArabic ? "منخفضة" : "Low"}</SelectItem>
                  <SelectItem value="medium">{isArabic ? "متوسطة" : "Medium"}</SelectItem>
                  <SelectItem value="high">{isArabic ? "عالية" : "High"}</SelectItem>
                  <SelectItem value="critical">{isArabic ? "حرجة" : "Critical"}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">{isArabic ? "الفئة" : "Category"}</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">{isArabic ? "عام" : "General"}</SelectItem>
                  <SelectItem value="technical">{isArabic ? "تقني" : "Technical"}</SelectItem>
                  <SelectItem value="compliance">{isArabic ? "الامتثال" : "Compliance"}</SelectItem>
                  <SelectItem value="billing">{isArabic ? "الفوترة" : "Billing"}</SelectItem>
                  <SelectItem value="security">{isArabic ? "الأمان" : "Security"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject">{isArabic ? "الموضوع" : "Subject"}</Label>
            <Input
              id="subject"
              required
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder={isArabic ? "موضوع المشكلة" : "Brief description of the issue"}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">{isArabic ? "الوصف" : "Description"}</Label>
            <Textarea
              id="description"
              required
              rows={5}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={isArabic ? "يرجى تقديم تفاصيل حول مشكلتك..." : "Please provide details about your issue..."}
            />
          </div>

          {conversationHistory && conversationHistory.length > 0 && (
            <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/20">
              <AlertCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">
                {isArabic
                  ? "سيتم تضمين محادثتك مع المساعد الذكي للسياق"
                  : "Your AI assistant conversation will be included for context"}
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              {isArabic ? "إلغاء" : "Cancel"}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {isArabic ? "جارٍ الإرسال..." : "Submitting..."}
                </>
              ) : (
                <>{isArabic ? "إرسال التذكرة" : "Submit Ticket"}</>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
