import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TadsWidget } from 'react-tads-widget'
import { DateDisplay } from './components/DateDisplay'
import { PredictionCategoryCard } from './components/PredictionCategoryCard'
import lotteryApi from '../../services/api/lotteryApi'
import userApi from '../../services/api/userApi'
import { Modal } from '../../components/common/Modal/Modal'
import { useTelegram } from '../../hooks/useTelegram'
import { useAdsgram } from '../../hooks/useAdsgram'
import { useSonarAds } from '../../hooks/useSonarAds'
import { useMonetag } from '../../hooks/useMonetag'
import { useTads } from '../../hooks/useTads'
import { useEventSocket } from '../../hooks/useEventSocket'
import { UI_TEXT } from '../../config/uiText'
// import { HeaderSection } from './components/HeaderSection'

export const Prediction = () => {
  const { user } = useTelegram()
  const userId = user?.id
  const location = useLocation()
  const navigate = useNavigate()

  const [categories, setCategories] = useState([])
  const [totalPredictions, setTotalPredictions] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Use a ref to store the pending category for ad callbacks to access latest value
  const pendingCategoryRef = useRef(null)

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

  // Track modal open state for WebSocket event handler
  const isAddModalOpenRef = useRef(false)
  useEffect(() => {
    isAddModalOpenRef.current = addModal.isOpen
  }, [addModal.isOpen])

  // Helper to open modal
  const openAddModal = useCallback((category) => {
    const getDigitCount = (id) => {
      return id === 3 || id === 4 ? 3 : 2
    }

    setAddModal({
      isOpen: true,
      categoryId: category.id,
      categoryKey: getCategoryKey(category.id),
      title: category.title,
      maxDigits: getDigitCount(category.id),
    })
    setInputNumber('')
    setAddError('')
  }, [])

  // WebSocket event handler for Monetag postback
  const handleOpenPredictDialogEvent = useCallback(
    (data) => {
      if (Number(data?.coins_added) > 0 && userId) {
        userApi.getUserInfo(userId).catch((err) => {
          console.warn('Failed to refresh user info:', err)
        })
      }

      if (isTimeUp) return

      const targetCategory =
        pendingCategoryRef.current ||
        categories[0] || {
          id: 1,
          title: getCategoryTitle(1),
        }

      pendingCategoryRef.current = null
      if (!isAddModalOpenRef.current) {
        openAddModal({
          ...targetCategory,
          title: targetCategory.title || getCategoryTitle(targetCategory.id),
        })
      }
    },
    [userId, isTimeUp, categories, openAddModal],
  )

  useEventSocket({
    userId,
    onOpenPredictDialog: handleOpenPredictDialogEvent,
  })

  // Common Ad Success Handler
  const handleAdSuccess = useCallback(() => {
    setAdCooldown(15)
    const category = pendingCategoryRef.current
    if (category) {
      openAddModal(category)
      pendingCategoryRef.current = null
    }
  }, [openAddModal])

  // Ad Success Handler for time-up ads (earn random money instead of opening modal)
  const handleAdSuccessForMoney = useCallback(async () => {
    setAdCooldown(15)
    try {
      // Random amount between 10-100 with 90% chance for 10-20, 10% chance for 21-100
      const rand = Math.random()
      let randomAmount
      if (rand < 0.9) {
        // 90% chance: 10-20
        randomAmount = Math.floor(Math.random() * 11) + 10
      } else {
        // 10% chance: 21-100
        randomAmount = Math.floor(Math.random() * 80) + 21
      }

      // Get current balance
      // const userInfo = await userApi.getUserInfo(userId)
      // const currentBalance = userInfo?.data?.balance || 0
      // const newBalance = currentBalance + randomAmount

      // Update coins
      await userApi.updateCoins(userId, randomAmount)

      // Show success notification
      if (window.Telegram?.WebApp) {
        window.Telegram.WebApp.showAlert(
          UI_TEXT.home.alerts.rewardFromAd.replace('{amount}', randomAmount),
        )
      }

      pendingCategoryRef.current = null
    } catch (err) {
      console.error('Failed to add money after ad:', err)
      if (window.Telegram?.WebApp) {
        window.Telegram.WebApp.showAlert(UI_TEXT.common.error)
      }
    }
  }, [userId])

  const handleAdError = useCallback((err) => {
    console.error('Ad failed', err)
    pendingCategoryRef.current = null
  }, [])

  const onAdsNotFound = useCallback(() => {
    console.log('No widget ads found for this user')
  }, [])

  // 1. Adsgram Hook (for db_2, loto_2)
  const showAdsgram = useAdsgram({
    blockId: import.meta.env.VITE_ADSGRAM_BLOCK_ID || '20539',
    fallbackBlockId: import.meta.env.VITE_ADSGRAM_FALLBACK_BLOCK_ID || '20540',
    onReward: handleAdSuccess,
    onError: handleAdError,
  })

  // 2. SonarAds Hook (for db_3)
  const { handleWatchAds: showSonar } = useSonarAds({
    userId,
    onReward: handleAdSuccess,
    onError: handleAdError,
  })

  // 3. Monetag Hook (for loto_3)
  const { handleWatchAds: showMonetag, isLoading: isMonetagLoading } =
    useMonetag({
      userId,
      zoneId: import.meta.env.VITE_MONETAG_ZONE_ID || '12404338',
      onReward: handleAdSuccess,
      onError: handleAdError,
      isPrediction: true,
    })

  // 3.1 Monetag Hook (for db_2 - pop)
  const { handleWatchAds: showMonetagPop, isLoading: isMonetagPopLoading } =
    useMonetag({
      userId,
      zoneId: import.meta.env.VITE_MONETAG_ZONE_ID || '12404338',
      onReward: handleAdSuccess,
      onError: handleAdError,
      type: 'pop',
      isPrediction: true,
    })

  // 4. Tads Hook (for db_2)
  useTads({
    userId,
    widgetId: import.meta.env.VITE_TADS_WIDGET_ID_1 || '9228',
    onReward: handleAdSuccess,
    onError: handleAdError,
  })

  // Ad hooks for time-up (earn money instead of opening modal)
  useAdsgram({
    blockId: import.meta.env.VITE_ADSGRAM_BLOCK_ID || '20539',
    fallbackBlockId: import.meta.env.VITE_ADSGRAM_FALLBACK_BLOCK_ID || '20540',
    onReward: handleAdSuccessForMoney,
    onError: handleAdError,
  })

  const { handleWatchAds: showSonarForMoney } = useSonarAds({
    userId,
    onReward: handleAdSuccessForMoney,
    onError: handleAdError,
  })

  const {
    handleWatchAds: showMonetagForMoney,
    isLoading: isMonetagMoneyLoading,
  } = useMonetag({
    userId,
    zoneId: import.meta.env.VITE_MONETAG_ZONE_ID || '12404338',
    onReward: handleAdSuccessForMoney,
    onError: handleAdError,
  })

  const {
    handleWatchAds: showMonetagPopForMoney,
    isLoading: isMonetagPopMoneyLoading,
  } = useMonetag({
    userId,
    zoneId: import.meta.env.VITE_MONETAG_ZONE_ID || '12404338',
    onReward: handleAdSuccessForMoney,
    onError: handleAdError,
    type: 'pop',
  })

  useTads({
    userId,
    widgetId: import.meta.env.VITE_TADS_WIDGET_ID_1 || '9228',
    onReward: handleAdSuccessForMoney,
    onError: handleAdError,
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

  // Open prediction dialog when navigated from Home via WebSocket event
  useEffect(() => {
    if (location.state?.openPredictDialog && !loading) {
      const targetCategory = categories[0] || {
        id: 1,
        title: getCategoryTitle(1),
      }
      if (!isTimeUp && !isAddModalOpenRef.current) {
        openAddModal({
          ...targetCategory,
          title: targetCategory.title || getCategoryTitle(targetCategory.id),
        })
      }
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [
    location.state,
    location.pathname,
    loading,
    categories,
    isTimeUp,
    openAddModal,
    navigate,
  ])

  const handleManage = (id) => {
    console.log('Manage category:', id)
  }

  const handleAdd = (category) => {
    // Check time first
    if (isTimeUp) {
      return
    }

    if (adCooldown > 0) {
      if (window.Telegram?.WebApp?.showAlert) {
        window.Telegram.WebApp.showAlert(
          UI_TEXT.home.alerts.adCooldown.replace('{seconds}', adCooldown),
        )
      }
      return
    }

    // Store category in ref for callback access
    pendingCategoryRef.current = category

    // Logic: check category ID and show appropriate ad
    // db_2 (1), loto_2 (2) -> Adsgram
    // db_3 (3) -> Sonar
    // loto_3 (4) -> Monetag

    if (category.id === 2) {
      showMonetag(0)
    } else if (category.id === 3) {
      // Pass 0 or minimal reward since the goal is just gating
      showSonar(0)
    } else if (category.id === 1) {
      showMonetagPop(0)
    } else if (category.id === 4) {
      showAdsgram()
    } else {
      // Fallback for unknown categories, just open modal
      openAddModal(category)
      pendingCategoryRef.current = null
    }
  }

  // Handle ad click for time-up slots (earn money instead of prediction)
  const handleAdClick = (category) => {
    if (adCooldown > 0) {
      if (window.Telegram?.WebApp?.showAlert) {
        window.Telegram.WebApp.showAlert(
          UI_TEXT.home.alerts.adCooldown.replace('{seconds}', adCooldown),
        )
      }
      return
    }

    // Store category in ref for callback access
    pendingCategoryRef.current = category

    // Logic: check category ID and show appropriate ad
    // db_2 (1), loto_2 (2) -> Monetag (for money)
    // db_3 (3) -> Sonar (for money)
    // loto_3 (4) -> Adsgram (for money)

    if (category.id === 2) {
      showMonetagForMoney(0)
    } else if (category.id === 3) {
      showSonarForMoney(0)
    } else if (category.id === 1) {
      showMonetagPopForMoney(0)
    } else     if (category.id === 4) {
      //showAdsgramForMoney()
      const monetagSdkName = `show_${import.meta.env.VITE_MONETAG_ZONE_ID || '12404338'}`
      if (typeof window[monetagSdkName] === 'function') {
        const ymid = `${userId || 'guest-user'}_${Date.now()}`
        window[monetagSdkName]({
          ymid,
          ...(userId ? { requestVar: userId.toString() } : {}),
        }).then(() => {
          alert(UI_TEXT.home.alerts.rewardReceived);
        }).catch(() => {
          alert(UI_TEXT.home.alerts.adError);
        });
      } else {
        console.warn(`Monetag SDK function ${monetagSdkName} not found`)
      }
    } else {

      // Fallback
      pendingCategoryRef.current = null
    }
  }

  const handleConfirmAdd = async () => {
    if (!inputNumber) return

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

      await lotteryApi.addPrediction(addModal.categoryKey, inputNumber, false)

      // Success
      setAddModal((prev) => ({ ...prev, isOpen: false }))
      fetchPredictions() // Refresh list

    } catch (err) {
      // Handle 409 and 400
      if (err.response) {
        if (err.response.status === 409) {
          setAddError(UI_TEXT.prediction.alreadyPredicted)
        } else if (err.response.status === 400) {
          setAddError(
            err.response.data?.error || UI_TEXT.prediction.limitReached,
          )
        } else {
          setAddError(UI_TEXT.common.error)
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

          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : error ? (
            <div className="text-center text-red-500 py-10">{error}</div>
          ) : (
            <>
              {categories.map((category, index) => (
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
                    onAdClick={() => handleAdClick(category)}
                    reward={getRewardValue(category.id)}
                    adCooldown={adCooldown}
                  />
                  {/* Chèn Widget Ads sau card thứ 2 */}
                  {index === 1 && (
                    <div className="my-4 overflow-hidden rounded-xl bg-white shadow-sm border border-slate-100">
                      <TadsWidget
                        id={import.meta.env.VITE_TADS_WIDGET_ID_2 || '9226'}
                        type="static"
                        debug={false}
                        onAdsNotFound={onAdsNotFound}
                      />
                    </div>
                  )}
                </div>
              ))}

              <div className="mt-4 overflow-hidden rounded-xl bg-white shadow-sm border border-slate-100">
                <TadsWidget
                  id={import.meta.env.VITE_TADS_WIDGET_ID_3 || '9225'}
                  type="static"
                  debug={false}
                  onAdsNotFound={onAdsNotFound}
                />
              </div>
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
            disabled={isSubmitting}
            className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? UI_TEXT.common.loading : UI_TEXT.common.confirm}
          </button>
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
      {(isMonetagLoading ||
        isMonetagMoneyLoading ||
        isMonetagPopLoading ||
        isMonetagPopMoneyLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 flex flex-col items-center gap-4 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent"></div>
            <p className="font-bold text-slate-700">
              {UI_TEXT.home.alerts.adLoading}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
