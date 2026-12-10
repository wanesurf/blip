import type { PhoenixStatus, Practice, SolanaStatus } from './types'

/**
 * What stands between a person and a real-money run, in order: a trading wallet (theirs, made at sign-in),
 * Afterhours allowed to trade from it (and nothing else), and money in it. Pure, so it is tested without a phone.
 */

export type WalletStep = 'create' | 'allow' | 'fund' | 'ready'

/** SOL the wallet keeps for network fees, and for opening the Phoenix account the first time. */
export const SOL_FOR_FEES = 0.03
/** The least a real-money run is worth starting with. */
export const MIN_REAL_USD = 10

/** USDC a new real-money run could use right now: free in Phoenix, in the wallet, or swappable from its SOL. */
export function realMoneyUsd(p: PhoenixStatus | null | undefined): number {
  if (!p) return 0
  return Math.max(0, Math.floor((p.freeUsd ?? 0) + (p.walletUsdc ?? 0) + (p.swappableUsd ?? 0)))
}

const solNeeded = (phoenix: PhoenixStatus | null | undefined) => (phoenix?.registered ? 0.005 : SOL_FOR_FEES)
const solHeld = (solana: SolanaStatus | null | undefined, phoenix: PhoenixStatus | null | undefined) =>
  solana?.balances?.sol ?? phoenix?.walletSol ?? 0

export function walletStep(
  address: string | null,
  solana: SolanaStatus | null | undefined,
  phoenix: PhoenixStatus | null | undefined,
): WalletStep {
  if (!address && !solana?.wallet) return 'create'
  if (!solana?.wallet?.delegated) return 'allow'
  // A Phoenix account that already exists needs only a little SOL for fees.
  if (solHeld(solana, phoenix) < solNeeded(phoenix) || realMoneyUsd(phoenix) < MIN_REAL_USD) return 'fund'
  return 'ready'
}

/** What the fund step still asks for, in words. Empty when nothing is missing. */
export function fundingNeeds(
  solana: SolanaStatus | null | undefined,
  phoenix: PhoenixStatus | null | undefined,
): string[] {
  const needs: string[] = []
  if (solHeld(solana, phoenix) < solNeeded(phoenix)) needs.push(`About ${SOL_FOR_FEES} SOL for network fees`)
  if (realMoneyUsd(phoenix) < MIN_REAL_USD) needs.push(`At least $${MIN_REAL_USD} of USDC to trade with`)
  return needs
}

/** Amounts offered for a run, never more than there is. */
export function amountChoices(maxUsd: number): number[] {
  const fit = [10, 25, 50, 100, 250, 500].filter((a) => a <= maxUsd)
  return fit.slice(-4)
}

export type Money = 'practice' | 'real'

/** How much each kind of money has for a new run, and why it can't be used when it can't. */
export function moneyFor(
  practice: Practice | null | undefined,
  step: WalletStep,
  phoenix: PhoenixStatus | null | undefined,
): Record<Money, { maxUsd: number; why: string | null }> {
  const practiceWhy = !practice?.enabled
    ? 'Practice money is off right now.'
    : practice.running >= practice.maxRuns
      ? `You have ${practice.running} practice runs going. Stop one to start another.`
      : practice.leftUsd < 10
        ? 'All your practice money is in use. Stop a practice run to free some up.'
        : null
  const realWhy =
    step === 'ready'
      ? null
      : step === 'fund'
        ? 'Add money to your wallet first.'
        : 'Set up your wallet first. It takes a minute.'
  return {
    practice: { maxUsd: practiceWhy || !practice ? 0 : Math.floor(practice.leftUsd), why: practiceWhy },
    real: { maxUsd: realWhy ? 0 : realMoneyUsd(phoenix), why: realWhy },
  }
}
