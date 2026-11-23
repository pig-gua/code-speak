import { getProfile, logout, saveAutoplay, showRequestError } from '../../utils/api'

Page({
  data: { autoplay: false, libraryCount: 0, searchCount: 0, favoriteCount: 0, loading: true, loadError: '' },

  onShow() { this.loadProfile() },
  loadProfile() {
    this.setData({ loading: true, loadError: '' })
    getProfile().then((profile) => {
      this.setData({
        autoplay: profile.autoplay,
        libraryCount: profile.libraryCount,
        searchCount: profile.searchCount,
        favoriteCount: profile.favoriteCount,
        loading: false
      })
      tt.setStorageSync('codespeak_autoplay', profile.autoplay)
    }).catch((error) => {
      this.setData({ loading: false, loadError: error instanceof Error ? error.message : '个人信息加载失败' })
      showRequestError(error)
    })
  },
  openLibraries() { tt.switchTab({ url: '/pages/library/library' }) },
  openFavorites() { tt.navigateTo({ url: '/pages/review/review' }) },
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
    tt.showModal({ title: '隐私说明', content: '昵称和头像由抖音直接展示，后端不会保存；查询记录、常用术语、工作备注和术语集设置仅用于提供个人效率工具服务，不会用于其他用途。', showCancel: false, confirmText: '我知道了' })
  },
  logout() {
    tt.showModal({
      title: '退出登录', content: '查询记录、常用术语和工作备注会保留在你的账号中，确定退出吗？', confirmText: '退出',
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
