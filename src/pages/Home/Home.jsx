import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { TadsWidget } from 'react-tads-widget'
import { useXSMB, useTelegram, useEventSocket } from '../../hooks'
import { useLotteryHistory } from '../../hooks/useLotteryHistory'
import userApi from '../../services/api/userApi'
import { DateNavigation } from './components/DateNavigation'
import { SpecialPrize } from './components/SpecialPrize'
import { ResultsTable } from './components/ResultsTable'
import { PredictionCard } from './components/PredictionCard'
import { TaskButton } from './components/TaskButton'
import { UI_TEXT } from '../../config/uiText'

export const Home = () => {
  const { user } = useTelegram()
  const userId = user?.id
  const navigate = useNavigate()
  const { data: xsmbData, loading } = useXSMB()

  const handleOpenPredictDialog = useCallback(
    (data) => {
      if (Number(data?.coins_added) > 0 && userId) {
        userApi.getUserInfo(userId).catch((err) => {
          console.warn('Failed to refresh user info:', err)
        })
      }
      navigate('/prediction', { state: { openPredictDialog: true } })
    },
    [userId, navigate],
  )

  useEventSocket({
    userId,
    onOpenPredictDialog: handleOpenPredictDialog,
  })
  const {
    currentResult,
    currentDate,
    loading: historyLoading,
    goToPreviousDay,
    goToNextDay,
    canGoNext,
    canGoPrevious,
    formatDate,
    isToday,
  } = useLotteryHistory()

  // Determine which data to show: history data or current XSMB data
  const displayData = isToday ? xsmbData : currentResult
  const displayDate = formatDate(currentDate)

  if (loading || historyLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-slate-500">{UI_TEXT.common.loading}</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white pb-20">
      {/* Date Navigation */}
      <DateNavigation
        date={displayDate}
        onPreviousDay={goToPreviousDay}
        onNextDay={goToNextDay}
        canGoNext={canGoNext}
        canGoPrevious={canGoPrevious}
        isToday={isToday}
      />

      {/* Prediction Card */}
      <PredictionCard />

      {/* Buttons Container */}
      <div className="px-4 pt-2">
        <TadsWidget id={import.meta.env.VITE_TADS_WIDGET_ID_1 || '9228'} type="static" debug={false} />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-slate-50 pb-6">
        {/* Special Prize */}
        <SpecialPrize
          number={displayData?.ĐB?.[0] || displayData?.results?.ĐB?.[0] || displayData?.special}
          myPredictions={displayData?.my_predictions}
        />

        {/* Results Table */}
        <ResultsTable 
          results={displayData?.results || displayData} 
          myPredictions={displayData?.my_predictions}
        />
      </main>
    </div>
  )
}
