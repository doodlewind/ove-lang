// Node 适配层：从文件系统读 prelude，并让“接见(import)”能加载 .ove 文件。

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Val } from './data.ts'
import { Interpreter, type InterpreterOptions } from './interpreter.ts'

const HERE = dirname(fileURLToPath(import.meta.url))

export function preludeSource(): string {
  return readFileSync(resolve(HERE, 'prelude.ove'), 'utf-8')
}

/** 造一个装好 prelude、支持文件接见的解释器。 */
export function createInterpreter(opts: InterpreterOptions = {}): Interpreter {
  const interp = new Interpreter({
    prelude: preludeSource(),
    loadFile: (path: string): Val => interp.run(readFileSync(resolve(path), 'utf-8')),
    ...opts,
  })
  return interp
}
