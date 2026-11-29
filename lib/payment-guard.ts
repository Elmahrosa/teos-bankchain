import { AuthService, type User } from "./auth"

export class PaymentGuard {
  static canProcessPayment(userId?: string, user?: User | null): { allowed: boolean; reason?: string } {
    if (!user && !userId) {
      return {
        allowed: false,
        reason: "User must be authenticated via Pi Wallet to process payments.",
      }
    }

    return { allowed: true }
  }

  static validateWithdrawal(amount: number, userId: string, user?: User | null): { valid: boolean; error?: string } {
    const paymentCheck = this.canProcessPayment(userId, user)
    if (!paymentCheck.allowed) {
      return { valid: false, error: paymentCheck.reason }
    }

    if (amount <= 0) {
      return { valid: false, error: "Withdrawal amount must be greater than zero" }
    }

    if (user) {
      const limits = AuthService.getTransactionLimits(user.role)
      if (amount > limits.single) {
        return { valid: false, error: `Withdrawal exceeds single transaction limit of ${limits.single}` }
      }
    }

    return { valid: true }
  }

  static validateDeposit(amount: number, userId: string, user?: User | null): { valid: boolean; error?: string } {
    const paymentCheck = this.canProcessPayment(userId, user)
    if (!paymentCheck.allowed) {
      return { valid: false, error: paymentCheck.reason }
    }

    if (amount <= 0) {
      return { valid: false, error: "Deposit amount must be greater than zero" }
    }

    return { valid: true }
  }

  static validateTransfer(
    amount: number,
    fromUserId: string,
    toUserId: string,
    user?: User | null,
  ): { valid: boolean; error?: string } {
    const paymentCheck = this.canProcessPayment(fromUserId, user)
    if (!paymentCheck.allowed) {
      return { valid: false, error: paymentCheck.reason }
    }

    if (amount <= 0) {
      return { valid: false, error: "Transfer amount must be greater than zero" }
    }

    if (fromUserId === toUserId) {
      return { valid: false, error: "Cannot transfer to yourself" }
    }

    if (user) {
      const limits = AuthService.getTransactionLimits(user.role)
      if (amount > limits.single) {
        return { valid: false, error: `Transfer exceeds single transaction limit of ${limits.single}` }
      }
    }

    return { valid: true }
  }
}
