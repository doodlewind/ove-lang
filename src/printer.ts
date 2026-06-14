// 打印器：值 → 字符串。write 模式可重读（字符串带引号），display 模式给人看。

import {
  Closure,
  Dict,
  Keyword,
  Macro,
  NIL,
  Pair,
  Prim,
  Sym,
  Vec,
  type Val,
} from './data.ts'
import { LIT } from './keywords.ts'

function num(n: number): string {
  if (Object.is(n, -0)) return '0'
  if (Number.isNaN(n)) return '不是数'
  if (n === Infinity) return '无穷'
  if (n === -Infinity) return '负无穷'
  return String(n)
}

function str(s: string, write: boolean): string {
  if (!write) return s
  return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"'
}

function go(v: Val, write: boolean): string {
  if (v === NIL) return LIT.NIL
  if (v === true) return LIT.TRUE
  if (v === false) return LIT.FALSE
  if (typeof v === 'number') return num(v)
  if (typeof v === 'string') return str(v, write)
  if (v instanceof Sym) return v.name
  if (v instanceof Keyword) return ':' + v.name
  if (v instanceof Vec) return '[' + v.items.map((x) => go(x, write)).join(' ') + ']'
  if (v instanceof Dict) {
    const parts: string[] = []
    for (const [k, val] of v.map) parts.push(decodeKey(k) + ' ' + go(val, write))
    return '{' + parts.join(' ') + '}'
  }
  if (v instanceof Closure) return `#<奉告:${v.name}>`
  if (v instanceof Prim) return `#<原生:${v.name}>`
  if (v instanceof Macro) return `#<膜法:${v.name}>`
  if (v instanceof Pair) return pair(v, write)
  return String(v)
}

function decodeKey(k: string): string {
  const tag = k[0]
  const rest = k.slice(1)
  if (tag === ':') return ':' + rest
  if (tag === '"') return JSON.stringify(rest)
  if (tag === "'") return rest
  if (tag === '#') return rest
  return k
}

function pair(p: Pair, write: boolean): string {
  const parts: string[] = []
  let cur: Val = p
  while (cur instanceof Pair) {
    parts.push(go(cur.car, write))
    cur = cur.cdr
  }
  if (cur === NIL) return '(' + parts.join(' ') + ')'
  // 非规整列表 (a . b)
  return '(' + parts.join(' ') + ' . ' + go(cur, write) + ')'
}

export function write(v: Val): string {
  return go(v, true)
}

export function display(v: Val): string {
  return go(v, false)
}
