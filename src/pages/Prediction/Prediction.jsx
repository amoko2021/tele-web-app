import { useState, useEffect, useRef, useCallback } from 'react'
import { DateDisplay } from './components/DateDisplay'
import { PredictionCategoryCard } from './components/PredictionCategoryCard'
import lotteryApi from '../../services/api/lotteryApi'
import { Modal } from '../../components/common/Modal/Modal'
import { useTelegram } from '../../hooks/useTelegram'
import { useUserInfo } from '../../hooks/useApi'
import { useMonetag } from '../../hooks/useMonetag'
import { UI_TEXT } from '../../config/uiText'
// import { HeaderSection } from './components/HeaderSection'

export const Prediction = () => {
  const { user } = useTelegram()
  const userId = user?.id
  const { data: userInfo, refetch: refetchUserInfo } = useUserInfo(userId)

  const [categories, setCategories] = useState([])
  const [totalPredictions, setTotalPredictions] = useState(0)
  const [ticketCount, setTicketCount] = useState(0)
  const [isPollingUserInfo, setIsPollingUserInfo] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Use a ref to store the pending category for ad callbacks to access latest value
  const pendingCategoryRef = useRef(null)
  const preAdSnapshotRef = useRef({ ticket: 0, coins: 0 })
  const pollTimerRef = useRef(null)
  const isMountedRef = useRef(true)

  // No-ticket prompt modal state
  const [noTicketModalOpen, setNoTicketModalOpen] = useState(false)

  // Add Modal State
  const [addModal, setAddModal] = useState({
    isOpen: false,
    categoryId: null,
    categoryKey: '', // db_2, loto_2, etc.
    title: '',
    maxDigits: 2,
  })
  const [inputNumber, setInputNumber] = useState('')
  const [addError, setAddError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    predictionId: null,
    number: '',
  })

  // Rules Modal State
  const [rulesModalOpen, setRulesModalOpen] = useState(false)

  // Ad Cooldown State
  const [adCooldown, setAdCooldown] = useState(0)

  useEffect(() => {
    let timer
    if (adCooldown > 0) {
      timer = setInterval(() => {
        setAdCooldown((prev) => prev - 1)
      }, 1000)
    }
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [adCooldown])

  const getVNDate = () => {
    const nowVN = new Date().toLocaleString('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
    })
    return new Date(nowVN)
  }

  const vnNow = getVNDate()
  const vnTotalMinutes = vnNow.getHours() * 60 + vnNow.getMinutes()
  const isTimeUp = vnTotalMinutes >= 1110 && vnTotalMinutes < 1140 // 18:30 - 18:59
  const isAfter1830 = vnNow.getHours() === 18 && vnNow.getMinutes() >= 30
  const isResultTime = vnNow.getHours() === 18 && vnNow.getMinutes() >= 45
  const isAfter19h = vnNow.getHours() >= 19

  const getCategoryKey = (id) => {
    const map = {
      1: 'db_2',
      2: 'loto_2',
      3: 'db_3',
      4: 'loto_3',
    }
    return map[id]
  }

  const getRewardValue = (id) => {
    switch (id) {
      case 1:
        return '+10k Coins'
      case 2:
        return '+3k Coins/số'
      case 3:
        return '+50k Coins'
      case 4:
        return '+10k Coins/số'
      default:
        return ''
    }
  }

  const getCategoryTitle = (id) => {
    switch (id) {
      case 1:
        return UI_TEXT.prediction.title_db_2
      case 2:
        return UI_TEXT.prediction.title_loto_2
      case 3:
        return UI_TEXT.prediction.title_db_3
      case 4:
        return UI_TEXT.prediction.title_loto_3
      default:
        return ''
    }
  }

  // Sync ticketCount from userInfo
  useEffect(() => {
    if (userInfo?.data?.ticket !== undefined && userInfo?.data?.ticket !== null) {
      setTicketCount(Number(userInfo.data.ticket) || 0)
    }
  }, [userInfo])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current)
      }
    }
  }, [])

  // Helper to open modal
  const openAddModal = useCallback((category) => {
    const getDigitCount = (id) => {
      return id === 3 || id === 4 ? 3 : 2
    }

    setAddModal({
      isOpen: true,
      categoryId: category.id,
      categoryKey: getCategoryKey(category.id),
      title: category.title || getCategoryTitle(category.id),
      maxDigits: getDigitCount(category.id),
    })
    setInputNumber('')
    setAddError('')
  }, [])

  // Poll GET /userInfo/{user_id} after Monetag ad until postback updates ticket/coins
  const pollUserInfoAfterAd = useCallback(
    async (attempt = 0) => {
      if (!isMountedRef.current || !userId) return

      const maxAttempts = 5
      const pollDelayMs = 1500
      const { ticket: prevTicket, coins: prevCoins } = preAdSnapshotRef.current

      setIsPollingUserInfo(true)
      const updated = await refetchUserInfo()
      if (!isMountedRef.current) return

      const newTicket = Number(updated?.data?.ticket ?? 0)
      const newCoins = Number(updated?.data?.coins ?? 0)
      const hasUpdated = newTicket > prevTicket || newCoins > prevCoins

      if (hasUpdated || attempt >= maxAttempts) {
        setIsPollingUserInfo(false)
        setTicketCount(newTicket)

        if (pendingCategoryRef.current && !isTimeUp && newTicket > 0) {
          const category = pendingCategoryRef.current
          pendingCategoryRef.current = null
          openAddModal(category)
        }
        return
      }

      pollTimerRef.current = setTimeout(() => {
        pollUserInfoAfterAd(attempt + 1)
      }, pollDelayMs)
    },
    [userId, refetchUserInfo, isTimeUp, openAddModal],
  )

  // Monetag Ad Success Handler
  const handleAdSuccess = useCallback(() => {
    setAdCooldown(15)
    setNoTicketModalOpen(false)
    pollUserInfoAfterAd(0)
  }, [pollUserInfoAfterAd])

  const handleAdError = useCallback((err) => {
    console.error('Ad failed', err)
    pendingCategoryRef.current = null
  }, [])

  // Monetag Hook (used for all ad views)
  const { handleWatchAds: showMonetag, isLoading: isMonetagLoading } =
    useMonetag({
      userId,
      zoneId: import.meta.env.VITE_MONETAG_ZONE_ID || '12404338',
      onReward: handleAdSuccess,
      onError: handleAdError,
      isPrediction: false,
    })

  // Fetch predictions
  const fetchPredictions = useCallback(async () => {
    try {
      setLoading(true)
      const [response, totalRes] = await Promise.all([
        isResultTime
          ? lotteryApi.getMyPredictionResults(false)
          : lotteryApi.getMyPredictions(false),
        lotteryApi.getTotalPredictions().catch(() => null),
      ])

      if (response && response.data && response.data.categories) {
        setCategories(response.data.categories)
      }
      if (totalRes && totalRes.data) {
        setTotalPredictions(totalRes.data.total_free ?? totalRes.data.total ?? 0)
      }
    } catch (err) {
      console.error('Failed to fetch predictions', err)
      setError(UI_TEXT.prediction.loadingError)
    } finally {
      setLoading(false)
    }
  }, [isResultTime])

  useEffect(() => {
    fetchPredictions()
  }, [fetchPredictions])

  const handleManage = (id) => {
    console.log('Manage category:', id)
  }

  const handleWatchMonetagAd = useCallback(() => {
    if (adCooldown > 0) {
      if (window.Telegram?.WebApp?.showAlert) {
        window.Telegram.WebApp.showAlert(
          UI_TEXT.home.alerts.adCooldown.replace('{seconds}', adCooldown),
        )
      } else {
        alert(UI_TEXT.home.alerts.adCooldown.replace('{seconds}', adCooldown))
      }
      return
    }

    preAdSnapshotRef.current = {
      ticket: ticketCount,
      coins: Number(userInfo?.data?.coins) || 0,
    }
    showMonetag(0)
  }, [adCooldown, ticketCount, userInfo, showMonetag])

  const handleAdd = (category) => {
    if (isTimeUp) {
      return
    }

    if (ticketCount > 0) {
      openAddModal(category)
      return
    }

    pendingCategoryRef.current = category
    setNoTicketModalOpen(true)
  }

  // Handle ad click for time-up slots (watch Monetag ad to earn ticket + coins)
  const handleAdClick = () => {
    pendingCategoryRef.current = null
    handleWatchMonetagAd()
  }

  const handleConfirmAdd = async () => {
    if (!inputNumber) return

    if (ticketCount <= 0) {
      setAddError(UI_TEXT.prediction.noTicketMessage)
      return
    }

    // Validate length
    if (inputNumber.length !== addModal.maxDigits) {
      setAddError(
        UI_TEXT.prediction.inputLabel.replace('{digits}', addModal.maxDigits),
      )
      return
    }

    try {
      setIsSubmitting(true)
      setAddError('')

      const response = await lotteryApi.addPrediction(
        addModal.categoryKey,
        inputNumber,
        false,
      )

      if (response && response.ok === false) {
        setAddError(
          response.message || response.error || UI_TEXT.prediction.noTicketMessage,
        )
        refetchUserInfo()
        return
      }

      // Success: decrement ticket locally and sync with backend
      setTicketCount((prev) => Math.max(0, prev - 1))
      refetchUserInfo()
      setAddModal((prev) => ({ ...prev, isOpen: false }))
      fetchPredictions()
    } catch (err) {
      // Handle 409, 400, 403
      if (err.response) {
        const apiMessage =
          err.response.data?.message || err.response.data?.error
        if (err.response.status === 409) {
          setAddError(apiMessage || UI_TEXT.prediction.alreadyPredicted)
        } else if (
          err.response.status === 400 ||
          err.response.status === 403
        ) {
          setAddError(apiMessage || UI_TEXT.prediction.limitReached)
          refetchUserInfo()
        } else {
          setAddError(apiMessage || UI_TEXT.common.error)
        }
      } else {
        setAddError(UI_TEXT.prediction.connectionError)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = (predictionId, number) => {
    // Prevent opening delete modal after prediction time is over
    if (isTimeUp) {
      const msg =
        UI_TEXT.validation?.guessTimeOver || UI_TEXT.prediction.timeOver
      if (window.Telegram?.WebApp?.showAlert) {
        window.Telegram.WebApp.showAlert(msg)
      } else {
        alert(msg)
      }
      return
    }

    setDeleteModal({
      isOpen: true,
      predictionId,
      number,
    })
  }

  const handleConfirmDelete = async () => {
    try {
      setIsSubmitting(true)
      await lotteryApi.deletePrediction(deleteModal.predictionId)

      setDeleteModal((prev) => ({ ...prev, isOpen: false }))
      fetchPredictions()
    } catch (err) {
      console.error('Delete failed', err)
      alert(UI_TEXT.prediction.deleteError)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-100 pb-20">
      <main className="flex-1 overflow-y-auto no-scrollbar pb-32">
        <DateDisplay />

        <div className="px-4 py-4 space-y-6">
          <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-700 border border-amber-100">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg">
                schedule
              </span>
              <span className="text-xs font-bold uppercase tracking-wider">
                {isAfter19h
                  ? UI_TEXT.prediction.openForTomorrow
                  : isAfter1830
                    ? UI_TEXT.prediction.timeOver
                    : UI_TEXT.prediction.waitingResults}
              </span>
            </div>
            {totalPredictions > 0 && (
              <div className="flex items-center gap-1 bg-amber-100/50 px-2 py-0.5 rounded-md">
                <span className="material-symbols-outlined text-sm">groups</span>
                <span className="text-[10px] font-bold">
                  {UI_TEXT.prediction.totalPredictions.replace(
                    '{total}',
                    totalPredictions.toLocaleString(),
                  )}
                </span>
              </div>
            )}
          </div>

          {/* Ticket Balance & Watch Ad Banner */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-primary">
                <span className="material-symbols-outlined text-xl">
                  confirmation_number
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {UI_TEXT.prediction.ticketCount.replace(
                    '{count}',
                    ticketCount.toLocaleString(),
                  )}
                </p>
                {isPollingUserInfo && (
                  <p className="text-[10px] font-medium text-primary">
                    {UI_TEXT.prediction.updatingTicket}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                pendingCategoryRef.current = null
                handleWatchMonetagAd()
              }}
              disabled={adCooldown > 0 || isMonetagLoading || isPollingUserInfo}
              className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-sm">
                play_circle
              </span>
              <span>
                {adCooldown > 0
                  ? `${adCooldown}s`
                  : UI_TEXT.prediction.watchAdForTicket}
              </span>
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : error ? (
            <div className="text-center text-red-500 py-10">{error}</div>
          ) : (
            <>
              {categories.map((category) => (
                <div key={category.id}>
                  <PredictionCategoryCard
                    title={getCategoryTitle(category.id)}
                    subtitle={
                      UI_TEXT.prediction[`rule_${getCategoryKey(category.id)}`] ||
                      category.subtitle
                    }
                    count={category.count}
                    maxCount={category.max_count}
                    color={category.color}
                    icon={category.icon}
                    numbers={category.numbers}
                    predictionIds={category.prediction_ids}
                    isWin={category.is_win}
                    updateTime={category.update_time}
                    onManage={() => handleManage(category.id)}
                    onAdd={() => handleAdd(category)}
                    onDelete={handleDelete}
                    isTimeUp={isTimeUp}
                    onAdClick={handleAdClick}
                    reward={getRewardValue(category.id)}
                    adCooldown={isTimeUp ? adCooldown : 0}
                  />
                </div>
              ))}
            </>
          )}

          <div className="rounded-xl border-2 border-dashed border-slate-200 p-6 text-center">
            <p className="text-sm font-medium text-slate-500">
              {UI_TEXT.home.rules.limit}
            </p>
            <button
              className="mt-2 text-sm font-bold text-primary hover:underline"
              onClick={() => setRulesModalOpen(true)}
            >
              {UI_TEXT.home.rules.view}
            </button>
          </div>
        </div>
      </main>

      {!isTimeUp && (
        <button
          className="fixed bottom-28 right-4 lg:right-[calc(50%-220px)] z-20 flex size-14 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-blue-500/40 hover:scale-105 active:scale-95 transition-all"
          onClick={() => setRulesModalOpen(true)}
        >
          <span className="material-symbols-outlined text-2xl">menu_book</span>
        </button>
      )}

      {/* Add Prediction Modal */}
      <Modal
        isOpen={addModal.isOpen}
        onClose={() => setAddModal((prev) => ({ ...prev, isOpen: false }))}
        title={UI_TEXT.prediction.addTitle.replace('{title}', addModal.title)}
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              {UI_TEXT.prediction.inputLabel.replace(
                '{digits}',
                addModal.maxDigits,
              )}
            </label>
            <input
              type="number"
              value={inputNumber}
              onChange={(e) => setInputNumber(e.target.value)}
              placeholder={addModal.maxDigits === 2 ? '00' : '000'}
              className="block w-full rounded-xl border-slate-200 bg-slate-50 p-4 text-center text-3xl font-bold tracking-widest text-slate-800 placeholder:text-slate-300 focus:border-primary focus:bg-white focus:ring-primary outline-none transition-all"
              autoFocus
            />
            {addError && (
              <p className="mt-2 text-xs font-medium text-red-500 text-center">
                {addError}
              </p>
            )}
          </div>

          <button
            onClick={handleConfirmAdd}
            disabled={isSubmitting || ticketCount <= 0}
            className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? UI_TEXT.common.loading : UI_TEXT.common.confirm}
          </button>

          {ticketCount <= 0 && (
            <button
              type="button"
              onClick={() => {
                setAddModal((prev) => ({ ...prev, isOpen: false }))
                handleWatchMonetagAd()
              }}
              disabled={adCooldown > 0 || isMonetagLoading}
              className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
            >
              {adCooldown > 0
                ? `${adCooldown}s`
                : UI_TEXT.prediction.watchAdNow}
            </button>
          )}
        </div>
      </Modal>

      {/* No Ticket Prompt Modal */}
      <Modal
        isOpen={noTicketModalOpen}
        onClose={() => {
          setNoTicketModalOpen(false)
          pendingCategoryRef.current = null
        }}
        title={UI_TEXT.prediction.noTicketTitle}
      >
        <div className="flex flex-col gap-4 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <span className="material-symbols-outlined text-3xl">
              confirmation_number
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {UI_TEXT.prediction.noTicketMessage}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setNoTicketModalOpen(false)
                pendingCategoryRef.current = null
              }}
              className="w-full rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors"
            >
              {UI_TEXT.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                setNoTicketModalOpen(false)
                handleWatchMonetagAd()
              }}
              disabled={adCooldown > 0 || isMonetagLoading}
              className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
            >
              {adCooldown > 0
                ? `${adCooldown}s`
                : UI_TEXT.prediction.watchAdNow}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Prediction Modal */}
      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        title={UI_TEXT.prediction.deleteTitle}
      >
        <div className="flex flex-col gap-4 text-center">
          <div className="py-2">
            <p className="text-slate-600 mb-2">
              {UI_TEXT.prediction.confirmDelete}
            </p>
            <div className="text-4xl font-black text-slate-800">
              {deleteModal.number}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() =>
                setDeleteModal((prev) => ({ ...prev, isOpen: false }))
              }
              className="w-full rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors"
            >
              {UI_TEXT.common.cancel}
            </button>
            <button
              onClick={handleConfirmDelete}
              disabled={isSubmitting}
              className="w-full rounded-xl bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? '...' : UI_TEXT.common.delete}
            </button>
          </div>
        </div>
      </Modal>

      {/* Rules Modal */}
      <Modal
        isOpen={rulesModalOpen}
        onClose={() => setRulesModalOpen(false)}
        title={UI_TEXT.home.rules.title}
      >
        <div className="flex flex-col gap-4 text-sm text-slate-600">
          <div className="space-y-2">
            <h4 className="font-bold text-slate-800">
              {UI_TEXT.home.rules.timeTitle}
            </h4>
            <p>
              {UI_TEXT.home.rules.timeContent
                .replace('{start}', '19:00')
                .replace('{end}', '18:30')}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-800">
              {UI_TEXT.home.rules.ruleTitle}
            </h4>
            <p>{UI_TEXT.home.rules.ruleContent1}</p>
            <p>{UI_TEXT.home.rules.ruleContent2}</p>
            <p>{UI_TEXT.home.rules.ruleContent3}</p>
            <p>{UI_TEXT.home.rules.ruleContent4}</p>
            <p>{UI_TEXT.home.rules.ruleContent5}</p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-slate-800">
              {UI_TEXT.home.rules.prizeTitle}
            </h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>{UI_TEXT.home.rules.prizeSpecial2}</li>
              <li>{UI_TEXT.home.rules.prizeLoto2}</li>
              <li>{UI_TEXT.home.rules.prizeSpecial3}</li>
              <li>{UI_TEXT.home.rules.prizeLoto3}</li>
            </ul>
          </div>

          <button
            onClick={() => setRulesModalOpen(false)}
            className="w-full rounded-xl bg-slate-100 py-3 text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors mt-2"
          >
            {UI_TEXT.home.rules.understood}
          </button>
        </div>
      </Modal>

      {/* Ad Loading Overlay */}
      {(isMonetagLoading || isPollingUserInfo) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 flex flex-col items-center gap-4 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent"></div>
            <p className="font-bold text-slate-700">
              {isPollingUserInfo
                ? UI_TEXT.prediction.updatingTicket
                : UI_TEXT.home.alerts.adLoading}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
