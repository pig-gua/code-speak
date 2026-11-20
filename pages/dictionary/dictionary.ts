import { addReviewWord, ApiWord, clearDictionaryHistory, getReviewWords, searchDictionary, showRequestError } from '../../utils/api'
import { playWordAudio, stopWordAudio } from '../../utils/audio'

type InputEvent = { detail: { value: string } }
type WordEvent = { currentTarget: { dataset: { word: string } } }

let searchSequence = 0
let searchTimer: ReturnType<typeof setTimeout> | null = null

Page({
  data: {
    query: '', results: [] as ApiWord[], selectedWord: null as ApiWord | null, searched: false,
    history: [] as string[], hotWords: [] as ApiWord[], reviewWords: [] as number[], addedToReview: false,
    loading: false, clearingHistory: false
  },

  onShow() {
    Promise.all([searchDictionary(), getReviewWords()]).then(([dictionary, review]) => {
      this.setData({
        query: '', results: [], selectedWord: null, searched: false,
        history: dictionary.history, hotWords: dictionary.hotWords,
        reviewWords: review.wordIds, addedToReview: false
      })
    }).catch(showRequestError)
  },

  handleInput(event: InputEvent) {
    const query = event.detail.value
    searchSequence++
    if (searchTimer) clearTimeout(searchTimer)
    this.setData({ query, selectedWord: null, loading: false })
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
    this.setData({ loading: true, selectedWord: null })
    searchDictionary(normalizedQuery, recordHistory).then((dictionary) => {
      if (sequence !== searchSequence) return
      this.setData({
        query: dictionary.query,
        results: dictionary.results,
        history: dictionary.history,
        hotWords: dictionary.hotWords,
        searched: Boolean(dictionary.query),
        selectedWord: null,
        loading: false
      })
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
    this.setData({ query: '', results: [], searched: false, selectedWord: null, loading: false })
  },
  backToResults() { this.setData({ selectedWord: null }) },

  selectWord(event: WordEvent) {
    const word = event.currentTarget.dataset.word
    const selectedWord = [...this.data.results, ...this.data.hotWords].find((item) => item.word === word)
    if (selectedWord) this.setData({ selectedWord, addedToReview: this.data.reviewWords.includes(selectedWord.id) })
  },

  searchHistory(event: WordEvent) { this.performSearch(event.currentTarget.dataset.word) },
  clearHistory() {
    if (this.data.clearingHistory || this.data.history.length === 0) return
    tt.showModal({
      title: '清空搜索历史', content: '确定清空全部搜索记录吗？', confirmText: '清空',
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

  addReview() {
    const selectedWord = this.data.selectedWord
    if (!selectedWord || this.data.addedToReview) return
    addReviewWord(selectedWord.id).then((review) => {
      this.setData({ reviewWords: review.wordIds, addedToReview: true })
      tt.showToast({ title: '已加入复习', icon: 'success' })
    }).catch(showRequestError)
  },

  onUnload() {
    searchSequence++
    if (searchTimer) clearTimeout(searchTimer)
    stopWordAudio()
  },

  onHide() { stopWordAudio() }
})
