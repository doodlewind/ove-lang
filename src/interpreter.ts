// 解释器：把环境、prims、prelude、求值循环串起来。
// 本类不依赖文件系统，浏览器可直接用；接见(import) 与 prelude 源由外部注入。

import { NIL, OveError, type Val } from './data.ts'
import { Env } from './env.ts'
import { type Host, evaluate } from './eval.ts'
import { readAll } from './reader.ts'
import { installStdlib } from './stdlib.ts'

export interface InterpreterOptions {
  /** 扩音器的去处，默认走 console.log */
  print?: (s: string) => void
  /** 接见(import) 一个路径时如何取得它的值；默认报“不支持” */
  loadFile?: (path: string) => Val
  /** prelude 源码（哦语言写的标准库）；不传则不装 */
  prelude?: string
}

export class Interpreter implements Host {
  global = new Env()
  private printFn: (s: string) => void
  private loader: (path: string) => Val

  constructor(opts: InterpreterOptions = {}) {
    this.printFn = opts.print ?? ((s) => console.log(s))
    this.loader =
      opts.loadFile ??
      (() => {
        throw new OveError('此环境不支持“接见”（没有提供模块加载器）')
      })
    installStdlib(this.global, this)
    if (opts.prelude) this.run(opts.prelude)
  }

  print(s: string): void {
    this.printFn(s)
  }

  loadFile(path: string): Val {
    return this.loader(path)
  }

  /** 求值一个已读取的表达式。 */
  evalForm(form: Val, env: Env = this.global): Val {
    return evaluate(form, env, this)
  }

  /** 跑一整段源码，返回最后一个顶层表达式的值。 */
  run(src: string): Val {
    let result: Val = NIL
    for (const form of readAll(src)) result = this.evalForm(form)
    return result
  }
}
