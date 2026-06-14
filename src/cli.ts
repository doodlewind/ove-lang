// 哦语言命令行：REPL / 跑文件 / -e 求值。
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { NIL, Prim, type Val } from './data.ts'
import { createInterpreter } from './node.ts'
import { ReadError, readAll } from './reader.ts'
import { write } from './printer.ts'

const WELCOME = `哦语言 (ove-lang) v2.0 —— 膜法 Lisp REPL
图样图森破？在这里，代码即膜，括号要自己闭合。
输入表达式开始谈笑风生，(退朝) 离开。`

const HELP = `哦语言 (ove-lang) —— 一门面向真正粉丝的、能自举的现代膜法 Lisp

用法：
  ove                 进入 REPL（膜法交互环境）
  ove <文件.ove>      跑一个哦语言源文件
  ove -e "<源码>"     直接求值一段源码并打印
  ove --help          显示本帮助

例：
  ove -e '(+ 苟 利 国家)'
  ove examples/01-钦点斐波那契.ove`

function withQuit(interp: ReturnType<typeof createInterpreter>) {
  interp.global.define(
    '退朝',
    new Prim('退朝', () => {
      console.log('谈笑风生，后会有期。')
      process.exit(0)
    }),
  )
  return interp
}

function isIncomplete(src: string): boolean {
  try {
    readAll(src)
    return false
  } catch (e) {
    if (e instanceof ReadError) {
      return /少一个|意外的源码结尾|没有收尾的引号/.test(e.message)
    }
    return false
  }
}

function repl(): void {
  const interp = withQuit(createInterpreter())
  console.log(WELCOME)
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  let buffer = ''
  const setPrompt = () => rl.setPrompt(buffer ? '...哦? ' : '膜> ')
  setPrompt()
  rl.prompt()

  rl.on('line', (line) => {
    buffer = buffer ? buffer + '\n' + line : line
    if (buffer.trim() === '') {
      buffer = ''
      setPrompt()
      rl.prompt()
      return
    }
    if (isIncomplete(buffer)) {
      setPrompt()
      rl.prompt()
      return
    }
    try {
      const v: Val = interp.run(buffer)
      if (v !== NIL) console.log('=> ' + write(v))
    } catch (e) {
      console.log('翻车了：' + (e instanceof Error ? e.message : String(e)))
    }
    buffer = ''
    setPrompt()
    rl.prompt()
  })

  rl.on('close', () => {
    console.log('\n谈笑风生，后会有期。')
    process.exit(0)
  })
}

function runText(src: string, printResult: boolean): void {
  const interp = withQuit(createInterpreter())
  try {
    const v: Val = interp.run(src)
    if (printResult && v !== NIL) console.log(write(v))
  } catch (e) {
    console.error('翻车了：' + (e instanceof Error ? e.message : String(e)))
    process.exit(1)
  }
}

export function main(argv: string[]): void {
  const args = argv.slice(2)
  if (args.length === 0) {
    if (process.stdin.isTTY) {
      repl()
    } else {
      let src = ''
      process.stdin.on('data', (d) => (src += d))
      process.stdin.on('end', () => runText(src, true))
    }
    return
  }
  if (args[0] === '--help' || args[0] === '-h') {
    console.log(HELP)
    return
  }
  if (args[0] === '-e' || args[0] === '--eval') {
    runText(args[1] ?? '', true)
    return
  }
  // 跑文件：示例自己用扩音器输出，最后一句的值默认不再打印
  runText(readFileSync(args[0], 'utf-8'), false)
}

main(process.argv)
