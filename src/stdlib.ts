// 原生函数库（底层 prims）。更上层、更有调性的高阶函数在 prelude.ove 里用哦语言自己写。
// 命名：膜法主题名 + 简明别名（别名给自举编译器这种高频代码用，少打错字）。

import {
  Closure,
  Dict,
  Keyword,
  NIL,
  OveError,
  Pair,
  Prim,
  Sym,
  Vec,
  cons,
  dictKey,
  listFrom,
  listToArray,
  len,
  truthy,
  type Val,
} from './data.ts'
import type { Env } from './env.ts'
import { type Host, apply } from './eval.ts'
import { display, write } from './printer.ts'

let gensymCounter = 0

function num(v: Val, who: string): number {
  if (typeof v !== 'number') throw new OveError(`${who} 需要数字，却拿到 ${write(v)}`)
  return v
}
function str(v: Val, who: string): string {
  if (typeof v !== 'string') throw new OveError(`${who} 需要字符串，却拿到 ${write(v)}`)
  return v
}

function eqDeep(a: Val, b: Val): boolean {
  if (a instanceof Vec && b instanceof Vec)
    return a.items.length === b.items.length && a.items.every((x, i) => eqDeep(x, b.items[i]))
  if (a instanceof Pair && b instanceof Pair) return eqDeep(a.car, b.car) && eqDeep(a.cdr, b.cdr)
  if (a instanceof Dict && b instanceof Dict) {
    if (a.map.size !== b.map.size) return false
    for (const [k, v] of a.map) {
      const w = b.map.get(k)
      if (w === undefined || !eqDeep(v, w)) return false
    }
    return true
  }
  return a === b
}

function chain(args: Val[], who: string, ok: (a: number, b: number) => boolean): boolean {
  for (let i = 0; i < args.length - 1; i++) {
    if (!ok(num(args[i], who), num(args[i + 1], who))) return false
  }
  return true
}

export function installStdlib(env: Env, host: Host): void {
  const def = (names: string | string[], fn: (a: Val[]) => Val) => {
    const ns = Array.isArray(names) ? names : [names]
    const p = new Prim(ns[0], fn)
    for (const n of ns) env.define(n, p)
  }

  // —— 算术 ——（+ 多态：全是数字则求和，否则按 display 拼接，传承“苟利国家”的字符串相加）
  def('+', (a) => {
    if (a.every((x) => typeof x === 'number')) return a.reduce((s, x) => s + (x as number), 0)
    return a.map((x) => display(x)).join('')
  })
  def('-', (a) => {
    if (a.length === 0) return 0
    if (a.length === 1) return -num(a[0], '-')
    return a.slice(1).reduce((s: number, x) => s - num(x, '-'), num(a[0], '-'))
  })
  def('*', (a) => a.reduce((s: number, x) => s * num(x, '*'), 1))
  def('/', (a) => {
    if (a.length === 1) return 1 / num(a[0], '/')
    return a.slice(1).reduce((s: number, x) => s / num(x, '/'), num(a[0], '/'))
  })
  def(['%', '取余'], (a) => num(a[0], '%') % num(a[1], '%'))
  def('取整', (a) => Math.floor(num(a[0], '取整')))
  def('绝对值', (a) => Math.abs(num(a[0], '绝对值')))
  def(['乘方', '幂'], (a) => num(a[0], '乘方') ** num(a[1], '乘方'))

  // —— 比较 / 逻辑 ——
  def(['=', '等?'], (a) => a.every((x) => eqDeep(x, a[0])))
  def('<', (a) => chain(a, '<', (x, y) => x < y))
  def(['>', '高到哪里去了'], (a) => chain(a, '>', (x, y) => x > y))
  def('<=', (a) => chain(a, '<=', (x, y) => x <= y))
  def('>=', (a) => chain(a, '>=', (x, y) => x >= y))
  def(['图样', '非'], (a) => !truthy(a[0]))
  def('同?', (a) => a[0] === a[1]) // 引用同一性

  // —— 类型判定 ——
  def(['空?', '没了?'], (a) => a[0] === NIL)
  def('数?', (a) => typeof a[0] === 'number')
  def('串?', (a) => typeof a[0] === 'string')
  def('布尔?', (a) => typeof a[0] === 'boolean')
  def('符?', (a) => a[0] instanceof Sym)
  def('戴帽子?', (a) => a[0] instanceof Keyword)
  def(['班子?', '对子?', '序对?'], (a) => a[0] instanceof Pair)
  def('队伍?', (a) => a[0] instanceof Vec)
  def('花名册?', (a) => a[0] instanceof Dict)
  def('函数?', (a) => a[0] instanceof Prim || a[0] instanceof Closure)

  // —— 列表（搭班子 / 一把手 / 下面的） ——
  def(['搭班子', '续', 'cons'], (a) => cons(a[0], a[1]))
  def(['一把手', '头', 'car'], (a) => {
    if (!(a[0] instanceof Pair)) throw new OveError(`一把手：${write(a[0])} 不是班子`)
    return a[0].car
  })
  def(['下面的', '尾', 'cdr'], (a) => {
    if (!(a[0] instanceof Pair)) throw new OveError(`下面的：${write(a[0])} 不是班子`)
    return a[0].cdr
  })
  def(['列', 'list'], (a) => listFrom(a))
  def(['清点队伍', '长', '数数'], (a) => {
    if (a[0] instanceof Vec) return a[0].items.length
    if (typeof a[0] === 'string') return a[0].length
    if (a[0] instanceof Dict) return a[0].map.size
    return len(a[0])
  })
  def(['接', '接上'], (a) => {
    // 把若干列表首尾相接
    if (a.length === 0) return NIL
    let result = a[a.length - 1]
    for (let i = a.length - 2; i >= 0; i--) result = listFrom(listToArray(a[i]), result)
    return result
  })
  def(['拨乱反正', '翻转'], (a) => {
    if (a[0] instanceof Vec) return new Vec([...a[0].items].reverse())
    return listFrom(listToArray(a[0]).reverse())
  })
  def('查', (a) => {
    // (查 列表 下标) 取第 n 项
    const i = num(a[1], '查')
    const arr = a[0] instanceof Vec ? a[0].items : listToArray(a[0])
    if (i < 0 || i >= arr.length) throw new OveError(`查：下标 ${i} 越界`)
    return arr[i]
  })

  // —— 队伍（向量） ——
  def('队伍', (a) => new Vec([...a]))
  def(['队伍取', '取'], (a) => {
    if (!(a[0] instanceof Vec)) throw new OveError('队伍取 需要一个队伍')
    return a[0].items[num(a[1], '队伍取')]
  })
  def('队伍改', (a) => {
    if (!(a[0] instanceof Vec)) throw new OveError('队伍改 需要一个队伍')
    const items = [...a[0].items]
    items[num(a[1], '队伍改')] = a[2]
    return new Vec(items)
  })
  def('队伍加', (a) => {
    if (!(a[0] instanceof Vec)) throw new OveError('队伍加 需要一个队伍')
    return new Vec([...a[0].items, a[1]])
  })
  def('成队伍', (a) => new Vec(listToArray(a[0]))) // 列表→队伍
  def('成列', (a) => {
    if (a[0] instanceof Vec) return listFrom(a[0].items)
    return a[0]
  })

  // —— 花名册（字典） ——
  def('花名册', (a) => {
    const d = new Dict()
    for (let i = 0; i + 1 < a.length; i += 2) d.map.set(dictKey(a[i]), a[i + 1])
    return d
  })
  def(['查花名册', '问'], (a) => {
    if (!(a[0] instanceof Dict)) throw new OveError('查花名册 需要花名册')
    const v = a[0].map.get(dictKey(a[1]))
    return v === undefined ? (a.length > 2 ? a[2] : NIL) : v
  })
  def(['花名册存', '记上'], (a) => {
    if (!(a[0] instanceof Dict)) throw new OveError('花名册存 需要花名册')
    const d = new Dict(new Map(a[0].map))
    d.map.set(dictKey(a[1]), a[2])
    return d
  })
  def('在册?', (a) => a[0] instanceof Dict && a[0].map.has(dictKey(a[1])))

  // —— 字符串 ——
  def(['串接', '连起来'], (a) => a.map((x) => (typeof x === 'string' ? x : display(x))).join(''))
  def('串长', (a) => str(a[0], '串长').length)
  def(['串取', '取字'], (a) => str(a[0], '串取')[num(a[1], '串取')] ?? '')
  def('串切', (a) => str(a[0], '串切').slice(num(a[1], '串切'), a[2] === undefined ? undefined : num(a[2], '串切')))
  def('串裂', (a) => listFrom([...str(a[0], '串裂').split(str(a[1], '串裂'))])) // 按分隔符切成列表
  def('串拼', (a) => listToArray(a[0]).map((x) => display(x)).join(a[1] === undefined ? '' : str(a[1], '串拼')))
  def('串码', (a) => str(a[0], '串码').charCodeAt(num(a[1], '串码')))
  def('码成串', (a) => String.fromCharCode(num(a[0], '码成串')))
  def(['转串', '成串'], (a) => display(a[0]))
  def('串转数', (a) => {
    const n = Number(str(a[0], '串转数'))
    return Number.isNaN(n) ? NIL : n
  })
  def('串含?', (a) => str(a[0], '串含?').includes(str(a[1], '串含?')))
  def('串等?', (a) => str(a[0], '串等?') === str(a[1], '串等?'))

  // —— 符号 ——
  def('符名', (a) => {
    if (!(a[0] instanceof Sym)) throw new OveError('符名 需要一个符号')
    return a[0].name
  })
  def('造符', (a) => Sym.of(str(a[0], '造符')))
  def(['起名', '造生'], (a) => Sym.of((typeof a[0] === 'string' ? a[0] : 'G') + '_' + gensymCounter++))
  def('帽名', (a) => {
    if (!(a[0] instanceof Keyword)) throw new OveError('帽名 需要一个戴帽子的关键字')
    return a[0].name
  })
  def('戴帽子', (a) => Keyword.of(str(a[0], '戴帽子')))

  // —— 高阶：一声令下（apply）。map/filter/reduce 在 prelude.ove 里写。 ——
  def(['一声令下', 'apply'], (a) => {
    const fn = a[0]
    const last = a[a.length - 1]
    const middle = a.slice(1, -1)
    const args = [...middle, ...listToArray(last)]
    return apply(fn, args, host)
  })

  // —— 输出 / 断言 / 翻车 ——
  def(['扩音器', '喊', 'println'], (a) => {
    host.print(a.map((x) => display(x)).join(' '))
    return NIL
  })
  def('显', (a) => {
    host.print(a.map((x) => write(x)).join(' '))
    return NIL
  })
  def('我跟你讲', (a) => {
    if (!truthy(a[0])) throw new OveError('我跟你讲，这个必须成立：' + (a[1] ? display(a[1]) : write(a[0])))
    return true
  })
  def(['拿衣服', '翻车'], (a) => {
    const v = a[0] ?? NIL
    throw new OveError(typeof v === 'string' ? v : display(v), v)
  })

  // —— 杂项 ——
  def('从一到', (a) => {
    // (从一到 n) → (1 .. n)；(从一到 a b) → (a .. b-1)
    let lo = 1
    let hi: number
    if (a.length === 1) hi = num(a[0], '从一到') + 1
    else {
      lo = num(a[0], '从一到')
      hi = num(a[1], '从一到')
    }
    const out: Val[] = []
    for (let i = lo; i < hi; i++) out.push(i)
    return listFrom(out)
  })
  def('不是数', () => NaN)
  def('真随便', () => Math.random())
}
