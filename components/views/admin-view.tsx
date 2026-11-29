"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ROLE_PERMISSIONS, APPROVAL_TIERS, TRANSACTION_LIMITS, type UserRole, type User } from "@/lib/auth"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Users, Shield, CheckCircle2, XCircle, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const INITIAL_USERS: User[] = [
  {
    id: "user_001",
    piUid: "pi_uid_admin_001",
    piUsername: "teos_admin",
    piWalletAddress: "GTEOSADMIN777777777777777777777777777777777777777777777",
    kycStatus: "verified",
    name: "Mohamed Ahmed",
    role: "bank_admin",
    permissions: ROLE_PERMISSIONS.bank_admin,
    approvalTier: APPROVAL_TIERS.bank_admin,
    walletIds: ["wallet_egp_001"],
    primaryWalletId: "wallet_egp_001",
  },
  {
    id: "user_002",
    piUid: "pi_uid_compliance_002",
    piUsername: "teos_compliance",
    piWalletAddress: "GTEOSCOMPL777777777777777777777777777777777777777777777",
    kycStatus: "verified",
    name: "Fatima Hassan",
    role: "compliance_officer",
    permissions: ROLE_PERMISSIONS.compliance_officer,
    approvalTier: APPROVAL_TIERS.compliance_officer,
    walletIds: ["wallet_egp_001"],
    primaryWalletId: "wallet_egp_001",
  },
  {
    id: "user_003",
    piUid: "pi_uid_ops_003",
    piUsername: "teos_ops",
    piWalletAddress: "GTEOSOPS77777777777777777777777777777777777777777777777",
    kycStatus: "verified",
    name: "Ahmed Ali",
    role: "operations",
    permissions: ROLE_PERMISSIONS.operations,
    approvalTier: APPROVAL_TIERS.operations,
    walletIds: ["wallet_egp_001"],
    primaryWalletId: "wallet_egp_001",
  },
  {
    id: "user_004",
    piUid: "pi_uid_biz_004",
    piUsername: "cairo_merchant",
    piWalletAddress: "GTEOSBIZ77777777777777777777777777777777777777777777777",
    kycStatus: "verified",
    name: "Sarah Ibrahim",
    role: "business",
    permissions: ROLE_PERMISSIONS.business,
    approvalTier: APPROVAL_TIERS.business,
    walletIds: ["wallet_usd_001"],
    primaryWalletId: "wallet_usd_001",
  },
]

export function AdminView() {
  const { isAuthenticated, isLoading, user, hasPermission } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [users, setUsers] = useState<User[]>(INITIAL_USERS)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [editedRole, setEditedRole] = useState<UserRole>("individual")
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
      return
    }
    if (!isLoading && isAuthenticated && !hasPermission("manage_users")) {
      router.push("/dashboard")
    }
  }, [isAuthenticated, isLoading, router, hasPermission])

  const pendingApprovals = state.transactions.filter((t) => t.status === "pending")

  const handleApprove = (transactionId: string) => {
    bankingStore.approveTransaction(transactionId, user?.role || "bank_admin", user?.piUsername || "teos_admin")
    toast({ title: "Transaction Approved", description: `Transaction ${transactionId} settled and logged.` })
  }

  const handleReject = (transactionId: string) => {
    bankingStore.rejectTransaction(transactionId, user?.role || "bank_admin", user?.piUsername || "teos_admin")
    toast({ title: "Transaction Rejected", description: `Reserved funds released for ${transactionId}.` })
  }

  const handleEditUser = (target: User) => {
    setSelectedUser(target)
    setEditedRole(target.role)
    setIsEditDialogOpen(true)
  }

  const handleSaveUserRole = () => {
    if (!selectedUser) return
    setUsers((prev) =>
      prev.map((u) =>
        u.id === selectedUser.id
          ? {
              ...u,
              role: editedRole,
              permissions: ROLE_PERMISSIONS[editedRole],
              approvalTier: APPROVAL_TIERS[editedRole],
            }
          : u,
      ),
    )
    toast({
      title: "User Role Updated",
      description: `${selectedUser.name} is now ${editedRole.replace("_", " ")} (Tier ${APPROVAL_TIERS[editedRole]}).`,
    })
    setIsEditDialogOpen(false)
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Approvals &amp; Governance</h1>
          <p className="text-sm text-muted-foreground">Tiered transaction authorization, RBAC roles, and staff administration</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{users.length}</p>
                <p className="text-xs text-muted-foreground">Managed Accounts</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">{pendingApprovals.length}</p>
                <p className="text-xs text-muted-foreground">Pending Approvals</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="approvals" className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="approvals">Approvals ({pendingApprovals.length})</TabsTrigger>
            <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
            <TabsTrigger value="roles">RBAC Matrix</TabsTrigger>
          </TabsList>

          <TabsContent value="approvals" className="space-y-3">
            {pendingApprovals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="text-sm text-muted-foreground">All queued transactions have been reconciled.</p>
                </CardContent>
              </Card>
            ) : (
              pendingApprovals.map((tx) => {
                const canSign = (user?.approvalTier ?? 0) >= tx.requiredTierNumber || user?.role === "founder"
                return (
                  <Card key={tx.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold capitalize">
                            {tx.type.replace("_", " ")} · {tx.reference}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {tx.amount.toLocaleString()} {tx.currency} — {tx.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={tx.riskScore >= 70 ? "destructive" : "secondary"}>
                            Risk {tx.riskScore}
                          </Badge>
                          <Badge variant="outline">Tier {tx.requiredTierNumber}</Badge>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3 text-xs">
                        {[1, 2, 3].slice(0, tx.requiredTierNumber).map((tierNum) => {
                          const hit = tx.approvals.find((a) => a.tier === tierNum && a.approved)
                          return (
                            <div key={tierNum} className="flex items-center gap-1.5">
                              {hit ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Clock className="w-4 h-4 text-amber-600" />
                              )}
                              <span>
                                Tier {tierNum}: {hit ? `Approved (${hit.approverRole})` : "Pending"}
                              </span>
                            </div>
                          )
                        })}
                      </div>

                      {canSign ? (
                        <div className="flex gap-2 pt-1">
                          <Button size="sm" onClick={() => handleApprove(tx.id)} className="flex-1">
                            <CheckCircle2 className="w-4 h-4 mr-1.5" />
                            Approve &amp; Settle
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReject(tx.id)}
                            className="flex-1"
                          >
                            <XCircle className="w-4 h-4 mr-1.5" />
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Requires Tier {tx.requiredTierNumber} authority to finalize.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </TabsContent>

          <TabsContent value="users" className="space-y-3">
            {users.map((u) => (
              <Card key={u.id}>
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{u.name}</h3>
                    <p className="text-sm text-muted-foreground font-mono truncate">@{u.piUsername}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="outline" className="text-xs capitalize">
                        {u.role.replace("_", " ")}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        Tier {u.approvalTier}
                      </Badge>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleEditUser(u)}>
                    Edit Role
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="roles" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => (
              <Card key={role}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base capitalize">{role.replace("_", " ")}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Approval Tier {APPROVAL_TIERS[role as UserRole]}
                      </CardDescription>
                    </div>
                    <Shield className="w-5 h-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    <div>
                      <p className="text-muted-foreground">Single Limit</p>
                      <p className="font-semibold">
                        {TRANSACTION_LIMITS[role as UserRole].single.toLocaleString()} EGP
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Daily Limit</p>
                      <p className="font-semibold">
                        {TRANSACTION_LIMITS[role as UserRole].daily.toLocaleString()} EGP
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {permissions.map((perm) => (
                      <Badge key={perm} variant="secondary" className="text-[11px]">
                        {perm.replace(/_/g, " ")}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Account Role</DialogTitle>
            <DialogDescription>Update RBAC permissions and approval tier</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={selectedUser.name} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Pi Username</Label>
                <Input value={`@${selectedUser.piUsername}`} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={editedRole} onValueChange={(v) => setEditedRole(v as UserRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_admin">Bank Admin</SelectItem>
                    <SelectItem value="compliance_officer">Compliance Officer</SelectItem>
                    <SelectItem value="operations">Operations</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="individual">Individual</SelectItem>
                    <SelectItem value="agent">Agent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveUserRole}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
