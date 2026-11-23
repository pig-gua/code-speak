export function copyToClipboard(value: string, successTitle = '已复制') {
  tt.setClipboardData({
    data: value,
    success: () => tt.showToast({ title: successTitle, icon: 'none' }),
    fail: () => tt.showToast({ title: '一键复制暂不可用，请长按文本复制', icon: 'none', duration: 2500 })
  })
}
