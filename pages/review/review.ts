import { ApiWord, getReviewWordItems, removeReviewWord, showRequestError, updateReviewNote } from '../../utils/api'
import { playWordAudio, stopWordAudio } from '../../utils/audio'
import { copyToClipboard } from '../../utils/clipboard'

type WordEvent = { currentTarget: { dataset: { id: number } } }
type NoteEvent = { detail: { value: string } }

Page({
  data: { words: [] as ApiWord[], loading: true, loadError: '', editingWordId: 0, noteDraft: '', savingNote: false },

  onShow() { this.loadWords() },
  loadWords() {
    this.setData({ loading: true, loadError: '', editingWordId: 0 })
    getReviewWordItems().then((words) => this.setData({ words, loading: false })).catch((error) => {
      this.setData({ loading: false, loadError: error instanceof Error ? error.message : '常用术语加载失败' })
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
  copyWord(event: WordEvent) {
    const word = this.data.words.find((item) => item.id === Number(event.currentTarget.dataset.id))
    if (word) copyToClipboard(word.word)
  },

  editNote(event: WordEvent) {
    const wordId = Number(event.currentTarget.dataset.id)
    const word = this.data.words.find((item) => item.id === wordId)
    if (!word) return
    this.setData({ editingWordId: this.data.editingWordId === wordId ? 0 : wordId, noteDraft: word.note || '' })
  },
  handleNoteInput(event: NoteEvent) { this.setData({ noteDraft: event.detail.value }) },
  cancelNote() { this.setData({ editingWordId: 0, noteDraft: '' }) },
  saveNote() {
    const wordId = this.data.editingWordId
    if (!wordId || this.data.savingNote) return
    this.setData({ savingNote: true })
    updateReviewNote(wordId, this.data.noteDraft).then((updated) => {
      this.setData({ words: this.data.words.map((item) => item.id === wordId ? updated : item), editingWordId: 0, noteDraft: '', savingNote: false })
      tt.showToast({ title: '工作备注已保存', icon: 'success' })
    }).catch((error) => {
      this.setData({ savingNote: false })
      showRequestError(error)
    })
  },

  removeWord(event: WordEvent) {
    const wordId = Number(event.currentTarget.dataset.id)
    const word = this.data.words.find((item) => item.id === wordId)
    if (!word) return
    tt.showModal({
      title: '移出常用术语', content: `确定将 ${word.word} 移出常用清单吗？`, confirmText: '移出',
      success: (result) => {
        if (!result.confirm) return
        removeReviewWord(wordId).then(() => {
          this.setData({ words: this.data.words.filter((item) => item.id !== wordId), editingWordId: 0 })
          tt.showToast({ title: '已移出', icon: 'success' })
        }).catch(showRequestError)
      }
    })
  },

  onHide() { stopWordAudio() },
  onUnload() { stopWordAudio() }
})
