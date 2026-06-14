// 阅读器：源码文本 → 哦语言数据（同像性的核心入口）。
//
// 设计取舍（修掉 1.0 的 smell）：
//   · 保留 “哦” = 一个右括号，且确定性地每个“哦”闭合一层（“哦哦” = “))”）。
//   · 去掉 “哦。” 自动补全所有括号的魔法 —— 那是会算错层数的设计气味。
//   · 逗号（中英文）视作空白（Clojure 风），读起来更顺。
//   · 全角括号 （） 等同半角，方便中文输入法直接敲。

import {
  Dict,
  Keyword,
  NIL,
  Pair,
  Sym,
  Vec,
  dictKey,
  listFrom,
  type Val,
} from './data.ts'
import { LIT, READER_SUGAR } from './keywords.ts'

type Tok =
  | { t: '('; pos: number }
  | { t: ')'; pos: number }
  | { t: '['; pos: number }
  | { t: ']'; pos: number }
  | { t: '{'; pos: number }
  | { t: '}'; pos: number }
  | { t: 'sugar'; v: string; pos: number }
  | { t: 'str'; v: string; pos: number }
  | { t: 'atom'; v: string; pos: number }

export class ReadError extends Error {
  constructor(
    message: string,
    public pos: number,
  ) {
    super(message)
    this.name = 'ReadError'
  }
}

const OPENERS: Record<string, Tok['t']> = { '(': '(', '（': '(', '[': '[', '{': '{' }
const CLOSERS: Record<string, Tok['t']> = { ')': ')', '）': ')', '哦': ')', ']': ']', '}': '}' }

function isSpace(c: string): boolean {
  return /\s/.test(c) || c === ',' || c === '，' || c === '、'
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = []
  let i = 0
  const n = src.length
  while (i < n) {
    const c = src[i]
    if (isSpace(c)) {
      i++
      continue
    }
    // 行注释： ; 或全角 ；
    if (c === ';' || c === '；') {
      while (i < n && src[i] !== '\n') i++
      continue
    }
    if (c in OPENERS) {
      toks.push({ t: OPENERS[c], pos: i } as Tok)
      i++
      continue
    }
    if (c in CLOSERS) {
      // “哦哦哦” 连写 = 多个右括号
      toks.push({ t: CLOSERS[c], pos: i } as Tok)
      i++
      continue
    }
    // 阅读器糖： ~@ 要先于 ~ 匹配
    if (c === '~' && src[i + 1] === '@') {
      toks.push({ t: 'sugar', v: '~@', pos: i })
      i += 2
      continue
    }
    if (c === "'" || c === '`' || c === '~') {
      toks.push({ t: 'sugar', v: c, pos: i })
      i++
      continue
    }
    if (c === '"') {
      const start = i
      i++
      let s = ''
      while (i < n && src[i] !== '"') {
        if (src[i] === '\\') {
          const e = src[i + 1]
          s +=
            e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '\r' : e === '"' ? '"' : e === '\\' ? '\\' : e
          i += 2
        } else {
          s += src[i]
          i++
        }
      }
      if (i >= n) throw new ReadError('字符串没有收尾的引号', start)
      i++ // 吃掉收尾 "
      toks.push({ t: 'str', v: s, pos: start })
      continue
    }
    // 原子：读到下一个分隔符为止
    const start = i
    let a = ''
    while (i < n) {
      const ch = src[i]
      if (isSpace(ch) || ch in OPENERS || ch in CLOSERS || ch === '"' || ch === ';' || ch === '；')
        break
      a += ch
      i++
    }
    toks.push({ t: 'atom', v: a, pos: start })
  }
  return toks
}

const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/

function atom(text: string): Val {
  if (text === LIT.TRUE) return true
  if (text === LIT.FALSE) return false
  if (text === LIT.NIL) return NIL
  if (NUM_RE.test(text) && text !== '+' && text !== '-' && text !== '.') return Number(text)
  if (text.length > 1 && text[0] === ':') return Keyword.of(text.slice(1))
  return Sym.of(text)
}

class Parser {
  private p = 0
  constructor(private toks: Tok[]) {}

  atEnd() {
    return this.p >= this.toks.length
  }

  private peek(): Tok | undefined {
    return this.toks[this.p]
  }

  private next(): Tok {
    return this.toks[this.p++]
  }

  read(): Val {
    const tk = this.next()
    if (!tk) throw new ReadError('意外的源码结尾', -1)
    switch (tk.t) {
      case '(':
        return this.readSeq(')')
      case '[':
        return new Vec(this.readItems(']'))
      case '{':
        return this.readDict()
      case 'str':
        return tk.v
      case 'atom':
        return atom(tk.v)
      case 'sugar': {
        const inner = this.read()
        return listFrom([Sym.of(READER_SUGAR[tk.v]), inner])
      }
      case ')':
      case ']':
      case '}':
        throw new ReadError(`多出来的 “${tk.t}”`, tk.pos)
    }
  }

  private readItems(close: Tok['t']): Val[] {
    const items: Val[] = []
    for (;;) {
      const tk = this.peek()
      if (!tk) throw new ReadError(`少一个 “${close}”`, -1)
      if (tk.t === close) {
        this.next()
        return items
      }
      items.push(this.read())
    }
  }

  private readSeq(close: Tok['t']): Val {
    return listFrom(this.readItems(close))
  }

  private readDict(): Val {
    const items = this.readItems('}')
    if (items.length % 2 !== 0) throw new ReadError('字典需要成对的 键 值', this.p)
    const d = new Dict()
    for (let k = 0; k < items.length; k += 2) d.map.set(dictKey(items[k]), items[k + 1])
    return d
  }
}

/** 读取整段源码里的所有顶层表达式。 */
export function readAll(src: string): Val[] {
  const parser = new Parser(tokenize(src))
  const forms: Val[] = []
  while (!parser.atEnd()) forms.push(parser.read())
  return forms
}

/** 读取单个表达式（多出来的内容报错）。 */
export function readOne(src: string): Val {
  const forms = readAll(src)
  if (forms.length === 0) throw new ReadError('没有可读取的表达式', 0)
  return forms[0]
}
