export type NotificationType = "system_health" | "transaction" | "compliance" | "security"
export type NotificationPriority = "low" | "medium" | "high" | "critical"

export interface Notification {
  id: string
  type: NotificationType
  priority: NotificationPriority
  title: string
  message: string
  timestamp: Date
  read: boolean
  actionUrl?: string
}

const DEFAULT_SEED_NOTIFICATIONS: Notification[] = [
  {
    id: "notif_seed_1",
    type: "transaction",
    priority: "medium",
    title: "Incoming Pi Transfer",
    message: "You received 5 Pi from @alex_pioneer",
    timestamp: new Date(Date.now() - 4 * 60 * 1000),
    read: false,
    actionUrl: "/transactions",
  },
  {
    id: "notif_seed_2",
    type: "transaction",
    priority: "low",
    title: "Smart Vault Yield Credited",
    message: "Your Vault earned 0.8 Pi in daily compounding yield",
    timestamp: new Date(Date.now() - 28 * 60 * 1000),
    read: false,
    actionUrl: "/staking",
  },
  {
    id: "notif_seed_3",
    type: "compliance",
    priority: "medium",
    title: "RWA Milestone Alert",
    message: "New RWA Gold is 82% funded — Upper Egypt Certified Gold Bullion Vault",
    timestamp: new Date(Date.now() - 75 * 60 * 1000),
    read: false,
    actionUrl: "/rwa",
  },
]

export class NotificationService {
  private static notifications: Notification[] = [...DEFAULT_SEED_NOTIFICATIONS]
  private static listeners: Set<(notifications: Notification[]) => void> = new Set()

  static addNotification(notification: Omit<Notification, "id" | "timestamp" | "read">): void {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date(),
      read: false,
    }

    this.notifications = [newNotification, ...this.notifications]
    this.notifyListeners()
  }

  static getNotifications(): Notification[] {
    return this.notifications
  }

  static getUnreadCount(): number {
    return this.notifications.filter((n) => !n.read).length
  }

  static markAsRead(id: string): void {
    this.notifications = this.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    this.notifyListeners()
  }

  static markAllAsRead(): void {
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }))
    this.notifyListeners()
  }

  static subscribe(listener: (notifications: Notification[]) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private static notifyListeners(): void {
    this.listeners.forEach((listener) => listener(this.notifications))
  }

  static notifySystemHealth(issue: string, priority: NotificationPriority = "high"): void {
    this.addNotification({
      type: "system_health",
      priority,
      title: "System Health Alert",
      message: issue,
      actionUrl: "/monitoring",
    })
  }

  static notifyTransaction(message: string, priority: NotificationPriority = "medium"): void {
    this.addNotification({
      type: "transaction",
      priority,
      title: "Transaction Update",
      message,
      actionUrl: "/transactions",
    })
  }
}
