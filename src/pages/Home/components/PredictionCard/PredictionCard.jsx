import { useNavigate } from 'react-router-dom'
import { UI_TEXT } from '../../../../config/uiText'

export const PredictionCard = () => {
  const navigate = useNavigate()

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-primary/15 p-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-sky-600 text-white shadow-sm">
            <span className="material-symbols-outlined text-2xl">
              query_stats
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm text-slate-800">
              {UI_TEXT.home.prediction.title}
            </span>
            <span className="text-[11px] font-medium text-blue-600">
              +999,000 Coins
            </span>
          </div>
        </div>

        <button
          onClick={() => navigate('/prediction')}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm active:scale-95 transition-transform"
        >
          <span>{UI_TEXT.home.tasks.join}</span>
          <span className="material-symbols-outlined text-sm">arrow_forward</span>
        </button>
      </div>
    </div>
  )
}
