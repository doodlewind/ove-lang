// 词法环境：带父链的作用域。闭包捕获定义处的 env，查找沿父链上溯。

import { OveError, type Val } from './data.ts'

export class Env {
  private vars = new Map<string, Val>()
  constructor(public parent: Env | null = null) {}

  has(name: string): boolean {
    let e: Env | null = this
    while (e) {
      if (e.vars.has(name)) return true
      e = e.parent
    }
    return false
  }

  get(name: string): Val {
    let e: Env | null = this
    while (e) {
      const v = e.vars.get(name)
      if (v !== undefined || e.vars.has(name)) return v as Val
      e = e.parent
    }
    throw new OveError(`找不到名字：${name}`)
  }

  /** 在当前作用域定义（钦点）。 */
  define(name: string, v: Val): void {
    this.vars.set(name, v)
  }

  /** 改口：就近找到已绑定的名字并改写，找不到就翻车。 */
  set(name: string, v: Val): void {
    let e: Env | null = this
    while (e) {
      if (e.vars.has(name)) {
        e.vars.set(name, v)
        return
      }
      e = e.parent
    }
    throw new OveError(`改口失败，名字未定义：${name}`)
  }

  child(): Env {
    return new Env(this)
  }
}
