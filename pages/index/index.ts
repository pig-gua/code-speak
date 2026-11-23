import { ApiLibrary, ApiWord, getDashboard, showRequestError } from '../../utils/api'
import { playWordAudio, stopWordAudio } from '../../utils/audio'

type SearchEvent = { detail?: { value?: string }; currentTarget?: { dataset?: { word?: string } } }

Page({
  data: {
    query: '', searchCount: 0, favoriteCount: 0, recentSearches: [] as string[],
    libraries: [] as ApiLibrary[], dailyWord: null as ApiWord | null, loading: true, loadError: ''
  },

  onShow() { this.loadDashboard() },

  loadDashboard() {
    this.setData({ loading: true, loadError: '' })
    getDashboard().then((dashboard) => {
      this.setData({
        libraries: dashboard.libraries,
        searchCount: dashboard.searchCount,
        favoriteCount: dashboard.favoriteCount,
        recentSearches: dashboard.recentSearches,
        dailyWord: dashboard.dailyWord,
        loading: false
      })
    }).catch((error) => {
      this.setData({ loading: false, loadError: error instanceof Error ? error.message : '工作台加载失败' })
      showRequestError(error)
    })
  },

  handleInput(event: SearchEvent) { this.setData({ query: event.detail?.value || '' }) },
  handleConfirm() { this.openDictionary(this.data.query) },
  quickSearch(event: SearchEvent) { this.openDictionary(event.currentTarget?.dataset?.word || '') },

  openDictionary(query?: string | Record<string, unknown>) {
    const normalized = typeof query === 'string' ? query.trim() : ''
    if (normalized) tt.setStorageSync('codespeak_pending_search', normalized)
    tt.switchTab({ url: '/pages/dictionary/dictionary' })
  },

  startLearning(event: { currentTarget: { dataset: { id: string } } }) {
    tt.navigateTo({ url: `/pages/study/study?library=${event.currentTarget.dataset.id}` })
  },
  openLibraries() { tt.switchTab({ url: '/pages/library/library' }) },
  openPreferences() { tt.navigateTo({ url: '/pages/onboarding/onboarding?mode=edit' }) },
  openReview() { tt.navigateTo({ url: '/pages/review/review' }) },
  playAudio() { if (this.data.dailyWord) playWordAudio(this.data.dailyWord) },
  onHide() { stopWordAudio() },
  onUnload() { stopWordAudio() }
})
