export default function activate(manta) {
  manta.hooks.on('editor.save.before', ({ path, text }) => {
    if (path.endsWith('.memo') && !text.trim()) {
      return { deny: '请先填写便签内容' }
    }
  })
}
