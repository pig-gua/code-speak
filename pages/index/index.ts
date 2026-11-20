import { ApiLibrary, ApiWord, getDashboard, getReviewWords, showRequestError } from '../../utils/api'
import { playWordAudio, stopWordAudio } from '../../utils/audio'

Page({
  data: {
    progress: 0, continueId: '', continueName: '请选择学习词库', continueLearned: 0, continueTotal: 0,
    totalLearned: 0, totalMastered: 0, streakDays: 0, reviewCount: 0, libraries: [] as ApiLibrary[], dailyWord: null as ApiWord | null,
    loading: true, loadError: ''
  },
  onShow() { this.loadDashboard() },
  loadDashboard() {
    this.setData({ loading: true, loadError: '' })
    Promise.all([getDashboard(), getReviewWords()]).then(([dashboard, review]) => {
      const current = dashboard.continueLibrary
      this.setData({
        libraries: dashboard.libraries,
        continueId: current?.code || '',
        continueName: current ? `${current.name}核心词汇` : '请选择学习词库',
        continueLearned: current?.learned || 0,
        continueTotal: current?.total || 0,
        progress: current?.progress || 0,
        totalLearned: dashboard.totalLearned,
        totalMastered: dashboard.totalMastered,
        streakDays: dashboard.streakDays,
        reviewCount: review.wordIds.length,
        dailyWord: dashboard.dailyWord,
        loading: false
      })
    }).catch((error) => {
      this.setData({ loading: false, loadError: error instanceof Error ? error.message : '首页加载失败' })
      showRequestError(error)
    })
  },
  startLearning(event: { currentTarget: { dataset: { id?: string } } }) {
    const library = event.currentTarget.dataset.id || this.data.continueId
    if (!library) {
      this.openLibraries()
      return
    }
    tt.navigateTo({ url: `/pages/study/study?library=${library}` })
  },
  openLibraries() { tt.switchTab({ url: '/pages/library/library' }) },
  openReview() { tt.navigateTo({ url: '/pages/review/review' }) },
  playAudio() { if (this.data.dailyWord) playWordAudio(this.data.dailyWord) },
  onHide() { stopWordAudio() },
  onUnload() { stopWordAudio() }
})
