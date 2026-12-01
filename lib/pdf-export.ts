"use client"

import { jsPDF } from "jspdf"

export interface PdfReportInput {
  username: string
  walletAddress?: string
  isDemoMode: boolean
  piBalance: number
  piUsdPrice: number | null
  transactions: Array<{
    date: string
    type: string
    amount: number
    currency: string
    counterparty?: string
    status: string
    reference: string
  }>
}

export function downloadMonthlyFinancialPdf(input: PdfReportInput): void {
  const doc = new jsPDF()
  const modeLabel = input.isDemoMode ? "DEMO - NOT REAL MONEY" : "LIVE PI WALLET STATEMENT"

  doc.setFillColor(11, 26, 58)
  doc.rect(0, 0, 210, 32, "F")
  doc.setTextColor(251, 191, 36)
  doc.setFontSize(18)
  doc.text("TEOS BANKCHAIN — MONTHLY STATEMENT", 14, 15)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(10)
  doc.text(`Account: @${input.username} | Mode: ${modeLabel}`, 14, 24)

  doc.setTextColor(30, 41, 59)
  doc.setFontSize(11)
  let y = 44
  doc.text(`Generated: ${new Date().toISOString()}`, 14, y)
  y += 7
  doc.text(`Pi Wallet Address: ${input.walletAddress || "Not connected"}`, 14, y)
  y += 7
  const usdEq =
    input.piUsdPrice !== null
      ? `$${(input.piBalance * input.piUsdPrice).toFixed(2)} USD (@ $${input.piUsdPrice}/Pi)`
      : "Live Pi/USD price unavailable"
  doc.text(`Current Balance: ${input.piBalance.toLocaleString()} Pi (${usdEq})`, 14, y)
  y += 10

  doc.setDrawColor(200, 200, 210)
  doc.line(14, y, 196, y)
  y += 8

  doc.setFontSize(12)
  doc.text(`Ledger Transactions (${input.transactions.length})`, 14, y)
  y += 8
  doc.setFontSize(9)

  if (input.transactions.length === 0) {
    doc.text("No transactions recorded for this period.", 14, y)
    y += 8
  } else {
    for (const tx of input.transactions.slice(0, 28)) {
      if (y > 272) {
        doc.addPage()
        y = 20
      }
      const line = `${tx.date.slice(0, 10)} | ${tx.type.toUpperCase()} | ${tx.amount} ${tx.currency} | ${tx.counterparty || "-"} | ${tx.status} | ${tx.reference}`
      doc.text(line.slice(0, 105), 14, y)
      y += 6
    }
  }

  y = Math.min(282, y + 8)
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(
    "Disclaimer: TEOS is not a bank. Pi is not fiat. Past performance does not guarantee future results.",
    14,
    y,
  )

  doc.save(`teos-statement-${input.username}-${new Date().toISOString().slice(0, 10)}.pdf`)
}

export function downloadBusinessInvoicePdf(input: {
  invoiceNumber: string
  merchantHandle: string
  customerHandle: string
  description: string
  amountPi: number
  isDemoMode: boolean
}): void {
  const doc = new jsPDF()
  doc.setFillColor(89, 59, 139)
  doc.rect(0, 0, 210, 30, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.text(`TEOS BUSINESS INVOICE #${input.invoiceNumber}`, 14, 18)

  doc.setTextColor(20, 20, 20)
  doc.setFontSize(11)
  doc.text(`Status Mode: ${input.isDemoMode ? "DEMO - NOT REAL MONEY" : "LIVE PI SETTLEMENT"}`, 14, 42)
  doc.text(`Merchant: @${input.merchantHandle}`, 14, 52)
  doc.text(`Bill To: ${input.customerHandle}`, 14, 60)
  doc.text(`Description: ${input.description}`, 14, 68)
  doc.setFontSize(14)
  doc.text(`Total Due: ${input.amountPi.toLocaleString()} Pi`, 14, 82)
  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text(`Issued: ${new Date().toISOString()} | TEOS BankChain Merchant Suite`, 14, 96)

  doc.save(`teos-invoice-${input.invoiceNumber}.pdf`)
}
