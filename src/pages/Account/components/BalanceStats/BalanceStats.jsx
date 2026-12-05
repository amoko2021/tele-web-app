import { UI_TEXT } from '../../../../config/uiText'

export const BalanceStats = ({ balance = 0, coins = 0, ticket = 0 }) => {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {/* Coin Balance (Rewards) */}
        <div className="flex flex-col p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {UI_TEXT.account.balance.label}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {coins.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Prediction Tickets */}
        <div className="flex flex-col p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {UI_TEXT.account.balance.tickets}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-primary">
              {ticket.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Withdrawal Balance (Real Money) */}
      <div className="mt-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <span className="material-symbols-outlined">account_balance_wallet</span>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {UI_TEXT.account.balance.withdrawBalance}
              </p>
              <p className="text-xl font-black text-slate-900 dark:text-white">
                {balance.toLocaleString()} <span className="text-xs font-medium text-slate-400">đ</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

