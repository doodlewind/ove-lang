// 哦语言的值模型。
// 同像性：代码就是数据 —— 列表 (Pair/Nil)、符号 (Sym)、原子，读进来就是这些。

import type { Env } from './env.ts'

/** 空表 / nil（“空”）。它是唯一的、是列表的终结，也是“没有”的占位。 */
export class Nil {
  static readonly NIL = new Nil()
  private constructor() {}
  toString() {
    return '空'
  }
}
export const NIL = Nil.NIL

/** cons 单元：一个 car 一个 cdr，链成单链表。 */
export class Pair {
  constructor(
    public car: Val,
    public cdr: Val,
  ) {}
}

/** 符号 / 标识符。驻留（intern），同名即同一对象，便于快速比较。 */
export class Sym {
  private static pool = new Map<string, Sym>()
  private constructor(public readonly name: string) {}
  static of(name: string): Sym {
    let s = Sym.pool.get(name)
    if (!s) {
      s = new Sym(name)
      Sym.pool.set(name, s)
    }
    return s
  }
  toString() {
    return this.name
  }
}

/** 关键字字面量 :foo —— 自求值，常用作字典的键。 */
export class Keyword {
  private static pool = new Map<string, Keyword>()
  private constructor(public readonly name: string) {}
  static of(name: string): Keyword {
    let k = Keyword.pool.get(name)
    if (!k) {
      k = new Keyword(name)
      Keyword.pool.set(name, k)
    }
    return k
  }
  toString() {
    return ':' + this.name
  }
}

/** 向量字面量 [a b c] —— 一段可索引的数组。 */
export class Vec {
  constructor(public items: Val[]) {}
}

/** 字典字面量 {:k v ...} —— 以 string 化的 key 存储。 */
export class Dict {
  constructor(public map: Map<string, Val> = new Map()) {}
}

/** 用户闭包：参数、可选 rest、函数体、定义处环境。 */
export class Closure {
  name = '匿名'
  constructor(
    public params: string[],
    public rest: string | null,
    public body: Val[],
    public env: Env,
  ) {}
}

/** 宿主原生函数。 */
export class Prim {
  constructor(
    public name: string,
    public fn: (args: Val[]) => Val,
  ) {}
}

/** 宏：编译期施法，作用于未求值的语法。 */
export class Macro {
  name = '匿名宏'
  constructor(public transformer: Closure) {}
}

/** 哦语言抛出的运行时错误（“翻车”）。 */
export class OveError extends Error {
  constructor(
    message: string,
    public payload: Val = NIL,
  ) {
    super(message)
    this.name = 'OveError'
  }
}

export type Val =
  | number
  | boolean
  | string
  | Nil
  | Pair
  | Sym
  | Keyword
  | Vec
  | Dict
  | Closure
  | Prim
  | Macro

// ——— 真值规则：唯独“假”为假，连“空”（nil）也是真。干净、可预测。 ———
export function truthy(v: Val): boolean {
  return v !== false
}

// ——— 列表工具 ———

export function cons(a: Val, d: Val): Pair {
  return new Pair(a, d)
}

/** JS 数组 → 哦语言单链表。 */
export function listFrom(items: Val[], tail: Val = NIL): Val {
  let l: Val = tail
  for (let i = items.length - 1; i >= 0; i--) l = new Pair(items[i], l)
  return l
}

/** 哦语言单链表 → JS 数组（要求是 proper list）。 */
export function listToArray(v: Val): Val[] {
  const out: Val[] = []
  let cur = v
  while (cur instanceof Pair) {
    out.push(cur.car)
    cur = cur.cdr
  }
  if (cur !== NIL) throw new OveError('要求是规整列表（proper list）')
  return out
}

export function isList(v: Val): boolean {
  let cur = v
  while (cur instanceof Pair) cur = cur.cdr
  return cur === NIL
}

export function len(v: Val): number {
  let n = 0
  let cur = v
  while (cur instanceof Pair) {
    n++
    cur = cur.cdr
  }
  return n
}

// 把任意 Val 规范化为字典 key 的 string 表示。
export function dictKey(v: Val): string {
  if (v instanceof Keyword) return ':' + v.name
  if (typeof v === 'string') return '"' + v
  if (v instanceof Sym) return '\'' + v.name
  if (typeof v === 'number') return '#' + v
  if (typeof v === 'boolean') return v ? '真' : '假'
  throw new OveError('字典的键只能是关键字 / 字符串 / 符号 / 数字 / 布尔')
}
