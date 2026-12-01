// Boundary around the irreversible on-chain broadcast. Tests replace `send`
// with a stub; production implementations must be configured explicitly.
export interface WithdrawalBroadcastRequest {
  userId: string
  amount: number
  destination: string
  idempotencyKey: string
}

export interface WithdrawalBroadcastResult {
  txHash: string
}

export const onChainBroadcast = {
  async send(_request: WithdrawalBroadcastRequest): Promise<WithdrawalBroadcastResult> {
    throw new Error("On-chain withdrawal broadcaster is not configured")
  },
}
