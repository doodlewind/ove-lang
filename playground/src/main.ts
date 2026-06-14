import { EditorState } from '@codemirror/state'
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
} from '@codemirror/view'

import { Interpreter, write, readAll, NIL } from '../../src/index.ts'
import preludeSrc from '../../src/prelude.ove?raw'
import { PRESETS } from './presets.ts'
import './style.css'

// ---------------------------------------------------------------------------
// 页面骨架
// ---------------------------------------------------------------------------
const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <header class="topbar">
    <h1><span class="logo">哦</span> 哦语言 · 膜法 Playground</h1>
    <p class="tagline">代码即膜，数据即膜。写两笔，点「运行(哦)」。</p>
    <div class="presets" id="presets"></div>
  </header>
  <main class="grid">
    <section class="pane editor-pane">
      <div class="pane-head">
        <span class="pane-title">编辑器</span>
        <button id="run" class="run-btn">运行 (哦)</button>
      </div>
      <div id="editor" class="editor"></div>
    </section>
    <section class="pane output-pane">
      <div class="pane-head">
        <span class="pane-title">输出</span>
        <button id="clear" class="ghost-btn">清空</button>
      </div>
      <pre id="output" class="output"></pre>
    </section>
  </main>
  <footer class="footer">
    唯独「假」为假，连「空」也是真 · <kbd>Ctrl/Cmd</kbd> + <kbd>Enter</kbd> 运行
  </footer>
`

// ---------------------------------------------------------------------------
// CodeMirror 编辑器
// ---------------------------------------------------------------------------
const editorParent = document.querySelector<HTMLDivElement>('#editor')!

const view = new EditorView({
  parent: editorParent,
  state: EditorState.create({
    doc: PRESETS[0].code,
    extensions: [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      drawSelection(),
      keymap.of([
        { key: 'Mod-Enter', run: () => (runCode(), true) },
        {
          key: 'Tab',
          preventDefault: true,
          run: (v) => {
            v.dispatch(v.state.replaceSelection('  '))
            return true
          },
        },
      ]),
      EditorView.lineWrapping,
      EditorView.theme({}, { dark: true }),
    ],
  }),
})

// ---------------------------------------------------------------------------
// 输出面板
// ---------------------------------------------------------------------------
const outputEl = document.querySelector<HTMLPreElement>('#output')!

function clearOutput() {
  outputEl.textContent = ''
  outputEl.classList.remove('has-error')
}

function appendLine(text: string, cls?: string) {
  const span = document.createElement('span')
  span.className = `line${cls ? ' ' + cls : ''}`
  span.textContent = text + '\n'
  outputEl.appendChild(span)
}

// ---------------------------------------------------------------------------
// 运行：每个顶层表达式逐个求值，扩音器输出实时收集，
//       最后一个表达式的 write 值附在末尾。出错显示「翻车了：…」。
// ---------------------------------------------------------------------------
function runCode() {
  clearOutput()
  const src = view.state.doc.toString()

  const printed: string[] = []
  const print = (s: string) => printed.push(s)

  try {
    const interp = new Interpreter({ prelude: preludeSrc, print })

    let last = NIL
    const forms = readAll(src)
    for (const form of forms) last = interp.evalForm(form)

    // 先冲刷扩音器的输出
    for (const line of printed) appendLine(line, 'printed')

    // 再附上最后一个表达式的值（区别于 nil）
    if (last !== NIL) {
      appendLine('=> ' + write(last), 'value')
    } else if (printed.length === 0) {
      appendLine('=> 空', 'value')
    }
  } catch (err) {
    // 已经攒下的扩音器输出也要显示
    for (const line of printed) appendLine(line, 'printed')
    const msg = err instanceof Error ? err.message : String(err)
    appendLine('翻车了：' + msg, 'error')
    outputEl.classList.add('has-error')
  }
}

document.querySelector<HTMLButtonElement>('#run')!.addEventListener('click', runCode)
document.querySelector<HTMLButtonElement>('#clear')!.addEventListener('click', clearOutput)

// ---------------------------------------------------------------------------
// 预设片段按钮
// ---------------------------------------------------------------------------
const presetsEl = document.querySelector<HTMLDivElement>('#presets')!
for (const preset of PRESETS) {
  const btn = document.createElement('button')
  btn.className = 'preset-btn'
  btn.textContent = preset.label
  btn.addEventListener('click', () => {
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: preset.code },
    })
    view.focus()
    runCode()
  })
  presetsEl.appendChild(btn)
}

// 首次自动跑一遍，给人即时反馈
runCode()
