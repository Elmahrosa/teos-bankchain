"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { AppShell } from "@/components/app-shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Shield, FileText, Lock, Download, History, AlertTriangle, CheckCircle } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { LegalDocsService, type LegalDocument } from "@/lib/legal-docs-service"
import { useToast } from "@/hooks/use-toast"

export function TermsDashboardView() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [documents, setDocuments] = useState<LegalDocument[]>([])
  const [selectedDoc, setSelectedDoc] = useState<LegalDocument | null>(null)
  const [escalationOpen, setEscalationOpen] = useState(false)
  const [escalationIssue, setEscalationIssue] = useState("")
  const [escalationUrgency, setEscalationUrgency] = useState<"low" | "medium" | "high" | "critical">("medium")

  const isFounderOrCompliance =
    user?.role === "founder" || user?.role === "bank_admin" || user?.role === "compliance_officer"

  useEffect(() => {
    LegalDocsService.getAllDocuments()
      .then(setDocuments)
      .catch(() => {
        toast({ title: "Error", description: "Failed to load legal documents", variant: "destructive" })
      })
  }, [toast])

  const handleExportPDF = async (doc: LegalDocument) => {
    try {
      const blob = await LegalDocsService.exportToPDF(doc.id)
      LegalDocsService.downloadFile(blob, `${doc.type}-${doc.version}.pdf`)
      toast({ title: "Export Complete", description: `${doc.title} exported.` })
    } catch {
      toast({ title: "Export Failed", description: "Could not export document", variant: "destructive" })
    }
  }

  const handleExportCSV = async (doc: LegalDocument) => {
    try {
      const blob = await LegalDocsService.exportToCSV(doc.id)
      LegalDocsService.downloadFile(blob, `${doc.type}-${doc.version}.csv`)
      toast({ title: "Export Complete", description: `${doc.title} CSV downloaded.` })
    } catch {
      toast({ title: "Export Failed", description: "Could not export document", variant: "destructive" })
    }
  }

  const handleCreateTicket = async () => {
    if (!escalationIssue.trim()) {
      toast({ title: "Required", description: "Please describe the legal or compliance issue", variant: "destructive" })
      return
    }
    try {
      await LegalDocsService.createLegalTicket({
        documentType: selectedDoc?.type || "general",
        issue: escalationIssue,
        userRole: user?.role || "individual",
        urgency: escalationUrgency,
      })
      toast({
        title: "Ticket Created",
        description: "Your legal inquiry has been escalated to the compliance team.",
      })
      setEscalationOpen(false)
      setEscalationIssue("")
      setEscalationUrgency("medium")
    } catch {
      toast({ title: "Error", description: "Failed to create support ticket", variant: "destructive" })
    }
  }

  const visibleDocuments = isFounderOrCompliance
    ? documents
    : documents.filter((doc) => doc.type !== "license" && doc.type !== "compliance")

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {isFounderOrCompliance ? "Legal & Regulatory Documents" : "Terms & Legal Documentation"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isFounderOrCompliance
                ? "Track policy versions, audit changelogs, and export for regulators"
                : "TEOS BankChain terms, privacy policies, and compliance disclosures"}
            </p>
          </div>
          {isFounderOrCompliance && <Badge variant="secondary">Compliance View</Badge>}
        </div>

        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              Platform Regulatory Notice &amp; Risk Disclosure
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1.5 text-muted-foreground">
            <p className="font-medium text-foreground">
              Pi is not a security. TEOS is a technology platform, not a licensed bank. All Pi transactions are subject
              to Pi Network Terms.
            </p>
            <p>
              We do NOT collect Google data, Email addresses, or passwords. We only store Pi UID, Pi Username, Pi Wallet
              Address as provided by Pi Network with user consent.
            </p>
            <p>
              Covers Terms of Service, Privacy Policy (Pi KYC &amp; ZK-KYC compliant), AML Policy (CBE/FIU/OFAC), and Risk
              Disclosure for RWA &amp; digital settlement rails.
            </p>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleDocuments.map((doc) => (
            <Card key={doc.id}>
              <CardHeader>
                {doc.type === "terms" && <Shield className="h-7 w-7 text-primary mb-1" />}
                {doc.type === "privacy" && <Lock className="h-7 w-7 text-amber-500 mb-1" />}
                {doc.type === "compliance" && <CheckCircle className="h-7 w-7 text-emerald-600 mb-1" />}
                {doc.type === "license" && <FileText className="h-7 w-7 text-primary mb-1" />}
                <CardTitle className="text-base">{doc.title}</CardTitle>
                <CardDescription>
                  Version {doc.version} · {doc.status}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>Updated: {doc.lastUpdated}</p>
                  <p>Next Review: {doc.nextReview}</p>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => setSelectedDoc(doc)}>
                    <History className="mr-1.5 h-3.5 w-3.5" />
                    Changelog
                  </Button>
                  {isFounderOrCompliance && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => handleExportPDF(doc)} title="Export PDF">
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleExportCSV(doc)}>
                        CSV
                      </Button>
                    </>
                  )}
                </div>

                {(doc.type === "terms" || doc.type === "privacy") && (
                  <Button asChild variant="ghost" size="sm" className="w-full">
                    <Link href={`/${doc.type}`}>Read Full Document</Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Legal &amp; Compliance Escalation
            </CardTitle>
            <CardDescription>Open a formal ticket with TEOS legal &amp; compliance officers</CardDescription>
          </CardHeader>
          <CardContent>
            <Dialog open={escalationOpen} onOpenChange={setEscalationOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">Escalate to Legal Team</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Legal Support Ticket</DialogTitle>
                  <DialogDescription>
                    Routed directly to legal@teosegypt.com and compliance officers.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-2">
                  <div>
                    <label className="text-xs font-medium mb-1.5 block">Urgency Level</label>
                    <Select value={escalationUrgency} onValueChange={(v) => setEscalationUrgency(v as any)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low — General inquiry</SelectItem>
                        <SelectItem value="medium">Medium — Clarification needed</SelectItem>
                        <SelectItem value="high">High — Compliance concern</SelectItem>
                        <SelectItem value="critical">Critical — Regulatory issue</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1.5 block">Describe Your Issue</label>
                    <Textarea
                      placeholder="Provide details about your legal or compliance question..."
                      value={escalationIssue}
                      onChange={(e) => setEscalationIssue(e.target.value)}
                      rows={4}
                    />
                  </div>
                  <Button onClick={handleCreateTicket} className="w-full">
                    Submit Ticket
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selectedDoc} onOpenChange={() => setSelectedDoc(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedDoc?.title} — Version History</DialogTitle>
            <DialogDescription>Complete changelog and regulatory sign-off log</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            {selectedDoc?.changelog.map((entry, index) => (
              <Card key={index}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm">Version {entry.version}</CardTitle>
                      <CardDescription className="text-xs">
                        {entry.date} · {entry.author}
                      </CardDescription>
                    </div>
                    <Badge
                      variant={
                        entry.impactLevel === "major"
                          ? "destructive"
                          : entry.impactLevel === "minor"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {entry.impactLevel}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc list-inside space-y-1 text-xs text-muted-foreground">
                    {entry.changes.map((change, i) => (
                      <li key={i}>{change}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
