import { linesOf } from './data'

// Parse complete CSV records off the UI thread. Wait for the previous window
// to commit before copying the next one across to the tab.
let lines,
  cursor = 0
const stamps = [],
  fields = []
self.onmessage = async ({ data }) => {
  try {
    if (data) {
      const { file, text, name, limit } = data
      lines = linesOf(file ? await file.text() : text, name, stamps, fields)
      if (data.preview) lines = lines.slice(0, data.preview)
      if (!lines.length) throw Error('Select a non-empty log.')
      if (limit && lines.length > limit)
        throw Error(
          'Guest imports support 5,000 logs. Sign in for larger files.',
        )
    }
    // Preserve the detector's original semantic windows at every replay speed.
    const first = cursor
    let chars = 0
    while (cursor < lines.length && cursor - first < 50000 && chars < 6000000)
      chars += lines[cursor++].length
    self.postMessage({
      lines: lines.slice(first, cursor),
      stamps: stamps.slice(first, cursor),
      fields: fields.slice(first, cursor),
      total: lines.length,
      done: cursor === lines.length,
    })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
