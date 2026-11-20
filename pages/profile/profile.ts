import { getProfile, logout, saveAutoplay, showRequestError } from '../../utils/api'

Page({
  data: { autoplay: false, libraryCount: 0, totalLearned: 0, totalMastered: 0, streakDays: 0, levelBadge: 'LV.01', levelTip: '再掌握 10 词升级', loading: true, loadError: '' },

  onShow() { this.loadProfile() },
  loadProfile() {
    this.setData({ loading: true, loadError: '' })
    getProfile().then((profile) => {
      const level = Math.min(99, Math.floor(profile.totalMastered / 10) + 1)
      const remaining = level === 99 ? 0 : level * 10 - profile.totalMastered
      this.setData({
        autoplay: profile.autoplay,
        libraryCount: profile.libraryCount,
        totalLearned: profile.totalLearned,
        totalMastered: profile.totalMastered,
        streakDays: profile.streakDays,
        levelBadge: `LV.${String(level).padStart(2, '0')}`,
        levelTip: remaining ? `再掌握 ${remaining} 词升级` : '已达到最高等级',
        loading: false
      })
      tt.setStorageSync('codespeak_autoplay', profile.autoplay)
    }).catch((error) => {
      this.setData({ loading: false, loadError: error instanceof Error ? error.message : '个人信息加载失败' })
      showRequestError(error)
    })
  },
  openLibraries() { tt.switchTab({ url: '/pages/library/library' }) },
  openPreferences() { tt.navigateTo({ url: '/pages/onboarding/onboarding?mode=edit' }) },
  toggleAutoplay(event: { detail: { value: boolean } }) {
    const previous = this.data.autoplay
    const autoplay = event.detail.value
    this.setData({ autoplay })
    saveAutoplay(autoplay).then(() => tt.setStorageSync('codespeak_autoplay', autoplay)).catch((error) => {
      this.setData({ autoplay: previous })
      showRequestError(error)
    })
  },
  showPrivacy() {
    tt.showModal({ title: '隐私说明', content: '昵称和头像由抖音直接展示，后端不会保存；学习偏好和学习记录仅用于提供词汇学习服务，不会用于其他用途。', showCancel: false, confirmText: '我知道了' })
  },
  logout() {
    tt.showModal({
      title: '退出登录', content: '学习偏好和进度会保留在你的账号中，确定退出吗？', confirmText: '退出',
      success: (result) => {
        if (!result.confirm) return
        logout().catch(showRequestError).finally(() => {
          tt.removeStorageSync('codespeak_session')
          tt.removeStorageSync('codespeak_token')
          tt.reLaunch({ url: '/pages/splash/splash' })
        })
      }
    })
  }
})
