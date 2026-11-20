import { addLibrary, ApiLibrary, getLibraries, savePreferences, showRequestError } from '../../utils/api'

type LibraryEvent = { currentTarget: { dataset: { id: string } } }

Page({
  data: { learning: [] as ApiLibrary[], recommended: [] as ApiLibrary[], pendingCode: '' },
  onShow() { this.loadLibraries() },
  loadLibraries() {
    getLibraries().then((libraries) => {
      this.setData({ learning: libraries.filter((item) => item.selected), recommended: libraries.filter((item) => !item.selected) })
    }).catch(showRequestError)
  },
  startLearning(event: LibraryEvent) {
    tt.navigateTo({ url: `/pages/study/study?library=${event.currentTarget.dataset.id}` })
  },
  addLibrary(event: LibraryEvent) {
    const code = event.currentTarget.dataset.id
    if (this.data.pendingCode) return
    this.setData({ pendingCode: code })
    addLibrary(code).then((libraries) => {
      this.setData({ learning: libraries.filter((item) => item.selected), recommended: libraries.filter((item) => !item.selected), pendingCode: '' })
      tt.showToast({ title: '词库已添加', icon: 'success' })
    }).catch((error) => {
      this.setData({ pendingCode: '' })
      showRequestError(error)
    })
  },
  removeLibrary(event: LibraryEvent) {
    const code = event.currentTarget.dataset.id
    const library = this.data.learning.find((item) => item.code === code)
    if (!library || this.data.pendingCode) return
    if (this.data.learning.length <= 1) {
      tt.showToast({ title: '请至少保留一个学习词库', icon: 'none' })
      return
    }
    tt.showModal({
      title: '移出学习列表',
      content: `确定移出“${library.name}”吗？已有学习记录会保留，随时可重新添加。`,
      confirmText: '移出',
      success: (result) => {
        if (!result.confirm) return
        this.setData({ pendingCode: code })
        const codes = this.data.learning.filter((item) => item.code !== code).map((item) => item.code)
        savePreferences(codes).then((libraries) => {
          this.setData({ learning: libraries.filter((item) => item.selected), recommended: libraries.filter((item) => !item.selected), pendingCode: '' })
          tt.showToast({ title: '已移出，进度已保留', icon: 'success' })
        }).catch((error) => {
          this.setData({ pendingCode: '' })
          showRequestError(error)
        })
      }
    })
  }
})
