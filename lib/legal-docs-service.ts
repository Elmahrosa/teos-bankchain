import { apiClient } from "./api-client"

export interface LegalDocument {
  id: string
  type: "terms" | "privacy" | "compliance" | "license"
  title: string
  version: string
  effectiveDate: string
  lastUpdated: string
  nextReview: string
  status: "current" | "archived" | "draft"
  content: string
  changelog: ChangelogEntry[]
}

export interface ChangelogEntry {
  version: string
  date: string
  author: string
  changes: string[]
  impactLevel: "major" | "minor" | "patch"
}

export class LegalDocsService {
  // Fetch all legal documents
  static async getAllDocuments(): Promise<LegalDocument[]> {
    return this.getMockDocuments()
  }

  // Get document by type
  static async getDocument(type: string): Promise<LegalDocument | null> {
    const docs = this.getMockDocuments()
    return docs.find((doc) => doc.type === type || doc.id === type) || null
  }

  // Export document as PDF/Text bundle
  static async exportToPDF(documentId: string): Promise<Blob> {
    const doc = await this.getDocument(documentId)
    const content = doc
      ? `${doc.title} (v${doc.version})\nUpdated: ${doc.lastUpdated}\nStatus: ${doc.status}\n\nChangelog:\n${doc.changelog
          .map((c) => `- v${c.version} (${c.date}): ${c.changes.join("; ")}`)
          .join("\n")}`
      : `TEOS BankChain Legal Document: ${documentId}`
    return new Blob([content], { type: "application/pdf" })
  }

  // Export document as CSV (for regulators)
  static async exportToCSV(documentId: string): Promise<Blob> {
    const doc = await this.getDocument(documentId)
    if (doc) {
      const csvContent = this.generateCSV(doc)
      return new Blob([csvContent], { type: "text/csv" })
    }
    return new Blob([""], { type: "text/csv" })
  }

  // Generate CSV content for regulatory export
  private static generateCSV(doc: LegalDocument): string {
    let csv = "Field,Value\n"
    csv += `Document Type,${doc.type}\n`
    csv += `Title,${doc.title}\n`
    csv += `Version,${doc.version}\n`
    csv += `Effective Date,${doc.effectiveDate}\n`
    csv += `Last Updated,${doc.lastUpdated}\n`
    csv += `Status,${doc.status}\n`
    csv += "\nChangelog\n"
    csv += "Version,Date,Author,Impact Level,Changes\n"
    doc.changelog.forEach((entry) => {
      const changes = entry.changes.join("; ")
      csv += `${entry.version},${entry.date},${entry.author},${entry.impactLevel},"${changes}"\n`
    })
    return csv
  }

  // Download file helper
  static downloadFile(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  // Create legal escalation ticket
  static async createLegalTicket(issue: {
    documentType: string
    issue: string
    userRole: string
    urgency: "low" | "medium" | "high" | "critical"
  }): Promise<any> {
    const response = await fetch("/api/v1/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: issue.userRole,
        email: "legal@teosegypt.com",
        category: "compliance",
        priority: issue.urgency,
        subject: `Legal Document Issue: ${issue.documentType}`,
        description: issue.issue,
      }),
    })
    if (!response.ok) {
      throw new Error("Failed to create legal support ticket")
    }
    return response.json()
  }

  // Mock data for development
  private static getMockDocuments(): LegalDocument[] {
    return [
      {
        id: "terms-v1",
        type: "terms",
        title: "Terms of Service",
        version: "1.0",
        effectiveDate: "December 2025",
        lastUpdated: "December 2025",
        nextReview: "June 2026",
        status: "current",
        content: "",
        changelog: [
          {
            version: "1.0",
            date: "December 2025",
            author: "TEOS Legal Team",
            impactLevel: "major",
            changes: [
              "Initial release of Terms of Service",
              "Added Pi Network integration clauses",
              "Defined user eligibility requirements",
              "Established KYC/AML compliance requirements",
            ],
          },
        ],
      },
      {
        id: "privacy-v1",
        type: "privacy",
        title: "Privacy Policy",
        version: "1.0",
        effectiveDate: "December 2025",
        lastUpdated: "December 2025",
        nextReview: "June 2026",
        status: "current",
        content: "",
        changelog: [
          {
            version: "1.0",
            date: "December 2025",
            author: "TEOS Legal Team",
            impactLevel: "major",
            changes: [
              "Initial Privacy Policy release",
              "GDPR compliance measures",
              "Data retention policies defined",
              "User rights and data protection outlined",
            ],
          },
        ],
      },
      {
        id: "compliance-v1",
        type: "compliance",
        title: "Compliance Documents",
        version: "1.0",
        effectiveDate: "December 2025",
        lastUpdated: "December 2025",
        nextReview: "March 2026",
        status: "current",
        content: "",
        changelog: [
          {
            version: "1.0",
            date: "December 2025",
            author: "TEOS Compliance Team",
            impactLevel: "major",
            changes: [
              "KYC/AML procedures documented",
              "Sanctions screening protocols established",
              "Audit log requirements defined",
              "Regulatory reporting framework created",
            ],
          },
        ],
      },
      {
        id: "license-v1",
        type: "license",
        title: "Software License",
        version: "1.0",
        effectiveDate: "December 2025",
        lastUpdated: "December 2025",
        nextReview: "December 2026",
        status: "current",
        content: "",
        changelog: [
          {
            version: "1.0",
            date: "December 2025",
            author: "TEOS Legal Team",
            impactLevel: "major",
            changes: [
              "Proprietary software license defined",
              "NDA clauses established",
              "Usage restrictions documented",
              "Intellectual property rights protected",
            ],
          },
        ],
      },
    ]
  }
}
