// 求值器：哦语言的心脏。
// 特性：词法闭包、宏（膜法）、模式匹配、quasiquote、短路逻辑、错误处理，
// 以及尾调用优化（TCO）—— 用 while(真) 蹦床循环改写尾位置，深递归/续命循环不爆栈。

import {
  Closure,
  Dict,
  Keyword,
  Macro,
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
  truthy,
  type Val,
} from './data.ts'
import { Env } from './env.ts'
import { SF, PAT } from './keywords.ts'
import { write } from './printer.ts'

export interface Host {
  global: Env
  loadFile(path: string): Val // 接见：加载并求值一个模块，返回其值
  print(s: string): void // 扩音器：输出一行
}

// ——— 小工具 ———

function asPair(v: Val, msg: string): Pair {
  if (!(v instanceof Pair)) throw new OveError(msg)
  return v
}

function sym(v: Val): string {
  if (!(v instanceof Sym)) throw new OveError(`需要一个符号，却拿到 ${write(v)}`)
  return v.name
}

// 解析参数表 (a b & rest) → { params, rest }
function parseParams(spec: Val): { params: string[]; rest: string | null } {
  const params: string[] = []
  let rest: string | null = null
  let cur = spec
  while (cur instanceof Pair) {
    const name = sym(cur.car)
    if (name === PAT.REST) {
      const next = asPair(cur.cdr, '& 后面要跟一个 rest 参数名')
      rest = sym(next.car)
      break
    }
    params.push(name)
    cur = cur.cdr
  }
  return { params, rest }
}

function makeClosure(spec: Val, body: Val[], env: Env, name = '匿名'): Closure {
  const { params, rest } = parseParams(spec)
  const c = new Closure(params, rest, body, env)
  c.name = name
  return c
}

// 把闭包参数绑定进新环境（供调用与 TCO 复用）
function bindArgs(c: Closure, args: Val[]): Env {
  const env = c.env.child()
  if (c.rest === null && args.length !== c.params.length)
    throw new OveError(`${c.name} 需要 ${c.params.length} 个参数，却给了 ${args.length} 个`)
  if (c.rest !== null && args.length < c.params.length)
    throw new OveError(`${c.name} 至少需要 ${c.params.length} 个参数，却给了 ${args.length} 个`)
  for (let i = 0; i < c.params.length; i++) env.define(c.params[i], args[i])
  if (c.rest !== null) env.define(c.rest, listFrom(args.slice(c.params.length)))
  return env
}

/** 调用任意可调用值（供 stdlib 的 map/filter/apply 回调进来）。 */
export function apply(fn: Val, args: Val[], host: Host): Val {
  if (fn instanceof Prim) return fn.fn(args)
  if (fn instanceof Closure) {
    const env = bindArgs(fn, args)
    return evalBody(fn.body, env, host)
  }
  throw new OveError(`${write(fn)} 不是可以调用的东西`)
}

// 顺序求值一个 body，返回最后一个的值（非尾位置版本）
function evalBody(body: Val[], env: Env, host: Host): Val {
  let r: Val = NIL
  for (let i = 0; i < body.length; i++) r = evaluate(body[i], env, host)
  return r
}

// ——— quasiquote（基本闷声 / 发大财 / 发大财全都给） ———

function isForm(v: Val, name: string): boolean {
  return v instanceof Pair && v.car instanceof Sym && v.car.name === name
}

function quasi(t: Val, env: Env, host: Host, depth: number): Val {
  if (t instanceof Vec) {
    return new Vec(listToArray(quasiList(listFrom(t.items), env, host, depth)))
  }
  if (!(t instanceof Pair)) return t
  if (isForm(t, SF.UNQUOTE)) {
    if (depth === 1) return evaluate((t.cdr as Pair).car, env, host)
    return listFrom([Sym.of(SF.UNQUOTE), quasi((t.cdr as Pair).car, env, host, depth - 1)])
  }
  if (isForm(t, SF.QUASI)) {
    return listFrom([Sym.of(SF.QUASI), quasi((t.cdr as Pair).car, env, host, depth + 1)])
  }
  return quasiList(t, env, host, depth)
}

function quasiList(t: Val, env: Env, host: Host, depth: number): Val {
  if (!(t instanceof Pair)) return quasi(t, env, host, depth)
  const head = t.car
  if (isForm(head, SF.SPLICE) && depth === 1) {
    const spliced = evaluate(((head as Pair).cdr as Pair).car, env, host)
    const rest = quasiList(t.cdr, env, host, depth)
    return appendVal(spliced, rest)
  }
  return cons(quasi(head, env, host, depth), quasiList(t.cdr, env, host, depth))
}

function appendVal(a: Val, b: Val): Val {
  if (a === NIL) return b
  const items = listToArray(a)
  return listFrom(items, b)
}

// ——— 模式匹配（对号入座） ———

function eqv(a: Val, b: Val): boolean {
  if (a instanceof Vec && b instanceof Vec)
    return a.items.length === b.items.length && a.items.every((x, i) => eqv(x, b.items[i]))
  if (a instanceof Pair && b instanceof Pair) return eqv(a.car, b.car) && eqv(a.cdr, b.cdr)
  return a === b
}

// 尝试把 value 套进 pattern，成功则把绑定写入 binds 并返回 true
function matchPattern(pattern: Val, value: Val, binds: Map<string, Val>): boolean {
  if (pattern instanceof Sym) {
    if (pattern.name === PAT.WILDCARD) return true
    binds.set(pattern.name, value)
    return true
  }
  // 字面量：闷声 x → 匹配符号字面量 x
  if (isForm(pattern, SF.QUOTE)) return eqv(((pattern as Pair).cdr as Pair).car, value)
  if (
    typeof pattern === 'number' ||
    typeof pattern === 'string' ||
    typeof pattern === 'boolean' ||
    pattern instanceof Keyword ||
    pattern === NIL
  )
    return eqv(pattern, value)
  // 列表模式：支持 (a b & 尾)
  if (pattern instanceof Pair) {
    let pcur: Val = pattern
    let vcur: Val = value
    while (pcur instanceof Pair) {
      if (pcur.car instanceof Sym && pcur.car.name === PAT.REST) {
        const restPat = (pcur.cdr as Pair).car
        return matchPattern(restPat, vcur, binds)
      }
      if (!(vcur instanceof Pair)) return false
      if (!matchPattern(pcur.car, vcur.car, binds)) return false
      pcur = pcur.cdr
      vcur = vcur.cdr
    }
    return matchPattern(pcur, vcur, binds)
  }
  // 向量模式
  if (pattern instanceof Vec) {
    if (!(value instanceof Vec)) return false
    // 支持末尾 & 尾
    const ps = pattern.items
    for (let i = 0; i < ps.length; i++) {
      if (ps[i] instanceof Sym && (ps[i] as Sym).name === PAT.REST) {
        const restPat = ps[i + 1]
        return matchPattern(restPat, new Vec(value.items.slice(i)), binds)
      }
      if (i >= value.items.length) return false
      if (!matchPattern(ps[i], value.items[i], binds)) return false
    }
    return value.items.length === ps.length
  }
  return eqv(pattern, value)
}

// ——— 主求值循环（带 TCO） ———

export function evaluate(x0: Val, env0: Env, host: Host): Val {
  let x = x0
  let env = env0

  for (;;) {
    // 变量引用
    if (x instanceof Sym) return env.get(x.name)
    // 自求值：数字、布尔、字符串、关键字、空
    if (!(x instanceof Pair)) {
      if (x instanceof Vec) return new Vec(x.items.map((it) => evaluate(it, env, host)))
      if (x instanceof Dict) {
        const d = new Dict()
        for (const [k, v] of x.map) d.map.set(k, evaluate(v, env, host))
        return d
      }
      return x
    }

    const head = x.car
    const argsForm = x.cdr

    if (head instanceof Sym) {
      const op = head.name
      switch (op) {
        case SF.QUOTE:
          return (argsForm as Pair).car

        case SF.QUASI:
          return quasi((argsForm as Pair).car, env, host, 1)

        case SF.IF: {
          const a = asPair(argsForm, '资辞吗 缺少条件')
          const test = evaluate(a.car, env, host)
          const branches = a.cdr as Pair
          if (truthy(test)) {
            x = branches.car
          } else {
            const elseB = branches.cdr
            if (elseB === NIL) return NIL
            x = (elseB as Pair).car
          }
          continue
        }

        case SF.BEGIN: {
          const body = listToArray(argsForm)
          if (body.length === 0) return NIL
          for (let i = 0; i < body.length - 1; i++) evaluate(body[i], env, host)
          x = body[body.length - 1]
          continue
        }

        case SF.DEFINE: {
          const a = asPair(argsForm, '钦点 缺少内容')
          if (a.car instanceof Pair) {
            // 函数糖：(钦点 (f 参...) 体...)
            const name = sym(a.car.car)
            const c = makeClosure(a.car.cdr, listToArray(a.cdr), env, name)
            env.define(name, c)
            return c
          }
          const name = sym(a.car)
          const val = a.cdr === NIL ? NIL : evaluate((a.cdr as Pair).car, env, host)
          if (val instanceof Closure && val.name === '匿名') val.name = name
          if (val instanceof Macro) val.name = name
          env.define(name, val)
          return val
        }

        case SF.LAMBDA: {
          const a = asPair(argsForm, '奉告 缺少参数表')
          return makeClosure(a.car, listToArray(a.cdr), env)
        }

        case SF.LET: {
          const a = asPair(argsForm, '划定 缺少绑定')
          const child = env.child()
          let b = a.car
          while (b instanceof Pair) {
            const pair = b.car as Pair
            child.define(sym(pair.car), evaluate((pair.cdr as Pair).car, child, host))
            b = b.cdr
          }
          const body = listToArray(a.cdr)
          if (body.length === 0) return NIL
          for (let i = 0; i < body.length - 1; i++) evaluate(body[i], child, host)
          env = child
          x = body[body.length - 1]
          continue
        }

        case SF.SET: {
          const a = asPair(argsForm, '改口 缺少内容')
          const val = evaluate((a.cdr as Pair).car, env, host)
          env.set(sym(a.car), val)
          return val
        }

        case SF.COND: {
          let clause = argsForm
          let chosen: Val | null = null
          while (clause instanceof Pair) {
            const c = clause.car as Pair
            const test = c.car
            if (test instanceof Sym && test.name === SF.ELSE) {
              chosen = c.cdr
              break
            }
            if (truthy(evaluate(test, env, host))) {
              chosen = c.cdr
              break
            }
            clause = clause.cdr
          }
          if (chosen === null) return NIL
          const body = listToArray(chosen)
          if (body.length === 0) return NIL
          for (let i = 0; i < body.length - 1; i++) evaluate(body[i], env, host)
          x = body[body.length - 1]
          continue
        }

        case SF.AND: {
          let cur = argsForm
          if (cur === NIL) return true
          while (cur instanceof Pair && cur.cdr !== NIL) {
            if (!truthy(evaluate(cur.car, env, host))) return false
            cur = cur.cdr
          }
          x = (cur as Pair).car
          continue
        }

        case SF.OR: {
          let cur = argsForm
          if (cur === NIL) return false
          while (cur instanceof Pair && cur.cdr !== NIL) {
            const v = evaluate(cur.car, env, host)
            if (truthy(v)) return v
            cur = cur.cdr
          }
          x = (cur as Pair).car
          continue
        }

        case SF.WHILE: {
          const a = asPair(argsForm, '续命 缺少条件')
          const test = a.car
          const body = listToArray(a.cdr)
          while (truthy(evaluate(test, env, host))) {
            for (let i = 0; i < body.length; i++) evaluate(body[i], env, host)
          }
          return NIL
        }

        case SF.MATCH: {
          const a = asPair(argsForm, '对号入座 缺少待匹配的值')
          const subject = evaluate(a.car, env, host)
          let clause = a.cdr
          while (clause instanceof Pair) {
            const c = clause.car as Pair
            const pat = c.car
            const binds = new Map<string, Val>()
            const isElse = pat instanceof Sym && pat.name === SF.ELSE
            if (isElse || matchPattern(pat, subject, binds)) {
              const child = env.child()
              for (const [k, v] of binds) child.define(k, v)
              const body = listToArray(c.cdr)
              if (body.length === 0) return NIL
              for (let i = 0; i < body.length - 1; i++) evaluate(body[i], child, host)
              env = child
              x = body[body.length - 1]
              break
            }
            clause = clause.cdr
          }
          if (clause instanceof Pair) continue
          throw new OveError(`对号入座：没有模式接得住 ${write(subject)}`)
        }

        case SF.DEFMACRO: {
          const a = asPair(argsForm, '传授膜法 缺少内容')
          const name = sym(a.car)
          const t = a.cdr as Pair
          const transformer = makeClosure(t.car, listToArray(t.cdr), env, name)
          const m = new Macro(transformer)
          m.name = name
          env.define(name, m)
          return m
        }

        case SF.TRY: {
          const forms = listToArray(argsForm)
          const last = forms[forms.length - 1]
          let handler: { errVar: string; body: Val[] } | null = null
          let bodyForms = forms
          if (isForm(last, SF.CATCH)) {
            const cl = (last as Pair).cdr as Pair
            handler = { errVar: sym((cl.car as Pair).car), body: listToArray(cl.cdr) }
            bodyForms = forms.slice(0, -1)
          }
          try {
            return evalBody(bodyForms, env, host)
          } catch (e) {
            if (!handler) throw e
            const payload = e instanceof OveError ? e.payload : NIL
            const errVal: Val =
              payload !== NIL ? payload : e instanceof Error ? e.message : String(e)
            const child = env.child()
            child.define(handler.errVar, errVal)
            return evalBody(handler.body, child, host)
          }
        }

        case SF.IMPORT: {
          const a = asPair(argsForm, '接见 缺少模块路径')
          const path = evaluate(a.car, env, host)
          if (typeof path !== 'string') throw new OveError('接见 需要一个字符串路径')
          return host.loadFile(path)
        }

        case SF.EXPORT:
          // 顶层一切可见，接班是叙事性标记，原样记录、返回空
          return NIL
      }

      // 宏展开（膜法）：car 绑定到 Macro 时，拿未求值的参数施法
      if (env.has(op)) {
        const maybe = env.get(op)
        if (maybe instanceof Macro) {
          x = apply(maybe.transformer, listToArray(argsForm), host)
          continue
        }
      }
    }

    // 普通函数调用
    const fn = evaluate(head, env, host)
    const args: Val[] = []
    let cur = argsForm
    while (cur instanceof Pair) {
      args.push(evaluate(cur.car, env, host))
      cur = cur.cdr
    }
    if (fn instanceof Prim) return fn.fn(args)
    if (fn instanceof Closure) {
      // 尾调用：原地改写为函数体，继续循环而非递归
      env = bindArgs(fn, args)
      const body = fn.body
      if (body.length === 0) return NIL
      for (let i = 0; i < body.length - 1; i++) evaluate(body[i], env, host)
      x = body[body.length - 1]
      continue
    }
    throw new OveError(`${write(fn)} 不是可以调用的东西`)
  }
}

// 给 stdlib 用的字典构造助手
export { dictKey }
