import { ApiWord, getReviewWordItems, removeReviewWord, showRequestError } from '../../utils/api'
import { playWordAudio } from '../../utils/audio'

type WordEvent = { currentTarget: { dataset: { id: number } } }

Page({
  data: { words: [] as ApiWord[], loading: true },

  onShow() { this.loadWords() },

  loadWords() {
    this.setData({ loading: true })
    getReviewWordItems().then((words) => this.setData({ words, loading: false })).catch((error) => {
      this.setData({ loading: false })
      showRequestError(error)
    })
  },

  startReview() {
    if (this.data.words.length > 0) tt.navigateTo({ url: '/pages/study/study?library=review' })
  },

  playAudio(event: WordEvent) {
    const word = this.data.words.find((item) => item.id === Number(event.currentTarget.dataset.id))
    if (word) playWordAudio(word)
  },

  removeWord(event: WordEvent) {
    const wordId = Number(event.currentTarget.dataset.id)
    const word = this.data.words.find((item) => item.id === wordId)
    if (!word) return
    tt.showModal({
      title: '移出复习清单',
      content: `确定将 ${word.word} 移出复习清单吗？`,
      confirmText: '移出',
      success: (result) => {
        if (!result.confirm) return
        removeReviewWord(wordId).then(() => {
          this.setData({ words: this.data.words.filter((item) => item.id !== wordId) })
          tt.showToast({ title: '已移出', icon: 'success' })
        }).catch(showRequestError)
      }
    })
  }
})
