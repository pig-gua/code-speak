import { addReviewWord, ApiWord, clearDictionaryHistory, getRelatedWords, getReviewWords, searchDictionary, showRequestError } from '../../utils/api'
import { playWordAudio, stopWordAudio } from '../../utils/audio'

declare function clearTimeout(timer: ReturnType<typeof setTimeout>): void

type InputEvent = { detail: { value: string } }
type WordEvent = { currentTarget: { dataset: { word?: string; id?: number; field?: 'word' | 'fullName' | 'example' } } }

let searchSequence = 0
let searchTimer: ReturnType<typeof setTimeout> | null = null
let sharedQuery = ''

Page({
  data: {
    query: '', results: [] as ApiWord[], selectedWord: null as ApiWord | null, searched: false,
    history: [] as string[], hotWords: [] as ApiWord[], relatedWords: [] as ApiWord[], reviewWords: [] as number[],
    addedToReview: false, loading: false, loadingRelated: false, clearingHistory: false
  },

  onLoad(query: { query?: string }) { sharedQuery = query.query || '' },

  onShow() {
    const pendingQuery = tt.getStorageSync('codespeak_pending_search') as string || sharedQuery
    sharedQuery = ''
    if (pendingQuery) tt.removeStorageSync('codespeak_pending_search')
    Promise.all([searchDictionary(), getReviewWords()]).then(([dictionary, review]) => {
      this.setData({
        query: '', results: [], selectedWord: null, searched: false, relatedWords: [],
        history: dictionary.history, hotWords: dictionary.hotWords,
        reviewWords: review.wordIds, addedToReview: false
      })
      if (pendingQuery) this.performSearch(pendingQuery, true)
    }).catch(showRequestError)
  },

  handleInput(event: InputEvent) {
    const query = event.detail.value
    searchSequence++
    if (searchTimer) clearTimeout(searchTimer)
    this.setData({ query, selectedWord: null, relatedWords: [], loading: false })
    if (!query.trim()) {
      this.clearSearch()
      return
    }
    searchTimer = setTimeout(() => this.performSearch(query), 300)
  },

  performSearch(query: string, recordHistory = false) {
    if (searchTimer) clearTimeout(searchTimer)
    const normalizedQuery = query.trim()
    if (!normalizedQuery) {
      this.clearSearch()
      return
    }
    const sequence = ++searchSequence
    this.setData({ loading: true, selectedWord: null, relatedWords: [] })
    searchDictionary(normalizedQuery, recordHistory).then((dictionary) => {
      if (sequence !== searchSequence) return
      this.setData({ query: dictionary.query, results: dictionary.results, history: dictionary.history, hotWords: dictionary.hotWords, searched: Boolean(dictionary.query), selectedWord: null, loading: false })
    }).catch((error) => {
      if (sequence !== searchSequence) return
      this.setData({ loading: false })
      showRequestError(error)
    })
  },

  handleConfirm() { this.performSearch(this.data.query, true) },
  clearSearch() {
    searchSequence++
    if (searchTimer) clearTimeout(searchTimer)
    this.setData({ query: '', results: [], searched: false, selectedWord: null, relatedWords: [], loading: false })
  },
  backToResults() { this.setData({ selectedWord: null, relatedWords: [] }) },

  selectWord(event: WordEvent) {
    const wordId = Number(event.currentTarget.dataset.id)
    const selectedWord = [...this.data.results, ...this.data.hotWords, ...this.data.relatedWords].find((item) => item.id === wordId)
    if (!selectedWord) return
    const sequence = ++searchSequence
    this.setData({ selectedWord, relatedWords: [], loadingRelated: true, addedToReview: this.data.reviewWords.includes(selectedWord.id) })
    getRelatedWords(wordId).then((relatedWords) => {
      if (sequence === searchSequence) this.setData({ relatedWords, loadingRelated: false })
    }).catch((error) => {
      if (sequence !== searchSequence) return
      this.setData({ loadingRelated: false })
      showRequestError(error)
    })
  },

  searchHistory(event: WordEvent) { this.performSearch(event.currentTarget.dataset.word || '') },
  clearHistory() {
    if (this.data.clearingHistory || this.data.history.length === 0) return
    tt.showModal({
      title: '清空查询记录', content: '确定清空全部查询记录吗？', confirmText: '清空',
      success: (result) => {
        if (!result.confirm) return
        this.setData({ clearingHistory: true })
        clearDictionaryHistory().then(() => {
          this.setData({ history: [], clearingHistory: false })
          tt.showToast({ title: '已清空', icon: 'success' })
        }).catch((error) => {
          this.setData({ clearingHistory: false })
          showRequestError(error)
        })
      }
    })
  },

  playAudio() { if (this.data.selectedWord) playWordAudio(this.data.selectedWord) },
  copyText(event: WordEvent) {
    const selectedWord = this.data.selectedWord
    const field = event.currentTarget.dataset.field || 'word'
    if (!selectedWord) return
    const value = selectedWord[field] || selectedWord.word
    tt.setClipboardData({ data: value, success: () => tt.showToast({ title: '已复制，可直接用于工作沟通', icon: 'none' }), fail: () => tt.showToast({ title: '复制失败，请重试', icon: 'none' }) })
  },

  addReview() {
    const selectedWord = this.data.selectedWord
    if (!selectedWord || this.data.addedToReview) return
    addReviewWord(selectedWord.id).then((review) => {
      this.setData({ reviewWords: review.wordIds, addedToReview: true })
      tt.showToast({ title: '已加入常用术语', icon: 'success' })
    }).catch(showRequestError)
  },

  onShareAppMessage() {
    const query = this.data.selectedWord?.word || this.data.query || ''
    return { title: query ? `${query} 的规范全称、发音与工作表达` : '码语·程序员术语效率工具', path: `/pages/dictionary/dictionary?query=${encodeURIComponent(query)}` }
  },

  onUnload() {
    searchSequence++
    if (searchTimer) clearTimeout(searchTimer)
    stopWordAudio()
  },
  onHide() { stopWordAudio() }
})
