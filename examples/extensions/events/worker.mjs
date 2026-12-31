export default function activate(manta) {
  manta.events.on('editor.typography.changed', ({ fontSize }) => {
    manta.log(`当前字号 ${fontSize}px`)
  })
}
