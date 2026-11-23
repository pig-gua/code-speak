import { ApiWord, getReviewWordItems, getStudyWords, masterReviewWord, showRequestError, submitStudySession } from '../../utils/api'
import { playWordAudio, stopWordAudio } from '../../utils/audio'

type StudyTouch = { touches: Array<{ clientX?: number; x?: number }> }
type StudyResult = { wordId: number; status: 'known' | 'review' }

let startX = 0
let currentOffset = 0

function readTouchX(event: StudyTouch) {
  const touch = event.touches[0]
  return touch.clientX ?? touch.x ?? 0
}

Page({
  data: {
    libraryId: 0,
    libraryName: '',
    practiceMode: 'library' as 'library' | 'review',
    words: [] as ApiWord[],
    currentWord: null as ApiWord | null,
    currentIndex: 0,
    displayIndex: 1,
    progress: 0,
    offsetX: 0,
    rotation: 0,
    swipeHint: '',
    known: 0,
    review: 0,
    results: [] as StudyResult[],
    finished: false,
    saving: false,
    saveError: false,
    transitioning: false,
    loading: true,
    loadError: ''
  },

  onLoad(query: { library?: string }) {
    if (query.library === 'review') {
      getReviewWordItems().then((words) => this.initializeWords('常用术语', 0, words, 'review')).catch((error) => this.handleLoadError(error))
      return
    }
    getStudyWords(query.library || 'basic').then(({ library, words }) => {
      this.initializeWords(library.name, library.id, words, 'library')
    }).catch((error) => this.handleLoadError(error))
  },

  handleLoadError(error: unknown) {
    this.setData({ loading: false, loadError: error instanceof Error ? error.message : '术语内容加载失败' })
    showRequestError(error)
  },

  initializeWords(libraryName: string, libraryId: number, words: ApiWord[], practiceMode: 'library' | 'review') {
    if (words.length === 0) throw new Error(practiceMode === 'review' ? '常用清单为空，请先在术语详情中添加' : '该术语集暂未收录内容')
    this.setData({ libraryId, libraryName, practiceMode, words, currentWord: words[0], loading: false, loadError: '' })
    tt.setNavigationBarTitle({ title: libraryName })
    if (tt.getStorageSync('codespeak_autoplay')) this.playAudio()
  },

  handleTouchStart(event: StudyTouch) {
    if (this.data.transitioning || this.data.finished) return
    currentOffset = 0
    startX = readTouchX(event)
  },

  handleTouchMove(event: StudyTouch) {
    if (this.data.transitioning || this.data.finished) return
    currentOffset = readTouchX(event) - startX
    this.setData({
      offsetX: currentOffset,
      rotation: currentOffset / 35,
      swipeHint: currentOffset > 45 ? 'known' : currentOffset < -45 ? 'review' : ''
    })
  },

  handleTouchEnd() {
    if (this.data.transitioning || this.data.finished) return
    if (Math.abs(currentOffset) >= 80) this.markWord(currentOffset > 0 ? 'known' : 'review')
    else {
      currentOffset = 0
      this.setData({ offsetX: 0, rotation: 0, swipeHint: '' })
    }
  },

  markKnown() { this.markWord('known') },
  markReview() { this.markWord('review') },

  markWord(status: 'known' | 'review') {
    const currentWord = this.data.currentWord
    if (!currentWord || this.data.transitioning || this.data.finished) return
    this.setData({ transitioning: true, offsetX: status === 'known' ? 420 : -420, swipeHint: status })
    setTimeout(() => {
      const nextIndex = this.data.currentIndex + 1
      const finished = nextIndex >= this.data.words.length
      const safeIndex = Math.min(nextIndex, this.data.words.length - 1)
      const results = [...this.data.results, { wordId: currentWord.id, status }]
      currentOffset = 0
      this.setData({
        currentIndex: safeIndex,
        currentWord: this.data.words[safeIndex],
        displayIndex: Math.min(nextIndex + 1, this.data.words.length),
        known: this.data.known + (status === 'known' ? 1 : 0),
        review: this.data.review + (status === 'review' ? 1 : 0),
        results,
        progress: Math.round((nextIndex / this.data.words.length) * 100),
        finished,
        offsetX: 0,
        rotation: 0,
        swipeHint: '',
        transitioning: false
      })
      if (finished) this.saveSession(results)
      else if (tt.getStorageSync('codespeak_autoplay')) this.playAudio()
    }, 180)
  },

  saveSession(results: StudyResult[]) {
    this.setData({ saving: true, saveError: false })
    const request = this.data.practiceMode === 'review'
      ? Promise.all(results.filter((item) => item.status === 'known').map((item) => masterReviewWord(item.wordId)))
      : submitStudySession(this.data.libraryId, results)
    request.then(() => {
      this.setData({ saving: false })
    }).catch((error) => {
      this.setData({ saving: false, saveError: true })
      showRequestError(error)
    })
  },

  retrySave() {
    if (!this.data.saving) this.saveSession(this.data.results)
  },

  playAudio() {
    if (this.data.currentWord) playWordAudio(this.data.currentWord)
  },

  restart() {
    if (this.data.saving || this.data.saveError) return
    currentOffset = 0
    this.setData({ currentIndex: 0, currentWord: this.data.words[0], displayIndex: 1, progress: 0, offsetX: 0, rotation: 0, swipeHint: '', known: 0, review: 0, results: [], finished: false, saving: false, saveError: false, transitioning: false })
  },

  goHome() {
    if (this.data.saving || this.data.saveError) return
    if (this.data.practiceMode === 'review') tt.navigateBack({ delta: 1 })
    else tt.switchTab({ url: '/pages/index/index' })
  },

  onHide() { stopWordAudio() },
  onUnload() { stopWordAudio() }
})
