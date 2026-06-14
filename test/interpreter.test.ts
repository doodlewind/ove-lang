import { describe, expect, it } from 'vitest'
import { createInterpreter } from '../src/node.ts'
import { write } from '../src/printer.ts'

function mk() {
  const out: string[] = []
  const interp = createInterpreter({ print: (s) => out.push(s) })
  const run = (src: string) => write(interp.run(src))
  return { interp, out, run }
}

describe('阅读器与字面量', () => {
  const { run } = mk()
  it('数字 / 字符串 / 布尔 / 空', () => {
    expect(run('42')).toBe('42')
    expect(run('-3.14')).toBe('-3.14')
    expect(run('"哦"')).toBe('"哦"')
    expect(run('真')).toBe('真')
    expect(run('假')).toBe('假')
    expect(run('空')).toBe('空')
  })
  it('哦 = 右括号，连写多个', () => {
    expect(run('(+ 1 (* 2 3 哦哦')).toBe('7')
  })
  it('全角括号与逗号空白', () => {
    expect(run('（+ 1, 2, 3）')).toBe('6')
  })
  it('引号糖', () => {
    expect(run("'(a b c)")).toBe('(a b c)')
  })
})

describe('特殊形式', () => {
  const { run } = mk()
  it('钦点 / 奉告 / 资辞吗', () => {
    expect(run('(表态 (钦点 (平方 x) (* x x)) (平方 12))')).toBe('144')
    expect(run('((奉告 (a b) (- a b)) 10 3)')).toBe('7')
    expect(run('(资辞吗 假 "甲" "乙")')).toBe('"乙"')
  })
  it('划定顺序绑定', () => {
    expect(run('(划定 ((a 2) (b (* a 5))) (+ a b))')).toBe('12')
  })
  it('改口', () => {
    expect(run('(划定 ((x 1)) (改口 x 99) x)')).toBe('99')
  })
  it('要看情况 / 默认', () => {
    expect(run('(要看情况 ((> 1 2) "a") ((< 1 2) "b") (默认 "c"))')).toBe('"b"')
  })
  it('而且还 / 要么（短路）', () => {
    expect(run('(而且还 真 真 7)')).toBe('7')
    // 真值规则：唯独“假”为假，连“空”也是真，故 空 是第一个真值
    expect(run('(要么 假 空 5)')).toBe('空')
    expect(run('(要么 假 假 5)')).toBe('5')
    expect(run('(而且还 真 假 7)')).toBe('假')
  })
  it('续命循环', () => {
    expect(run('(划定 ((i 0)(s 0)) (续命 (< i 5) (改口 s (+ s i)) (改口 i (+ i 1))) s)')).toBe('10')
  })
})

describe('膜法（宏）与 quasiquote', () => {
  const { run } = mk()
  it('基本闷声 / 发大财 / 全都给', () => {
    expect(run('(划定 ((x 2)) (基本闷声 (列表 (发大财 x) (发大财全都给 (列 3 4)))))')).toBe(
      '(列表 2 3 4)',
    )
  })
  it('自定义 when 宏（当）', () => {
    expect(run('(当 (> 5 1) "ok")')).toBe('"ok"')
    expect(run('(当 (< 5 1) "ok")')).toBe('空')
  })
})

describe('模式匹配（对号入座）', () => {
  const { run } = mk()
  it('列表解构与 rest', () => {
    expect(run('(对号入座 (列 1 2 3 4) ((甲 乙 & 余) 余))')).toBe('(3 4)')
  })
  it('字面量与通配', () => {
    expect(run('(对号入座 7 (0 "零") (7 "七") (_ "别的"))')).toBe('"七"')
  })
  it('向量模式', () => {
    expect(run('(对号入座 [1 2] ([a b] (+ a b)))')).toBe('3')
  })
})

describe('数据结构与标准库', () => {
  const { run } = mk()
  it('搭班子 / 一把手 / 下面的', () => {
    expect(run('(一把手 (搭班子 1 (搭班子 2 空)))')).toBe('1')
    expect(run('(下面的 (列 1 2 3))')).toBe('(2 3)')
  })
  it('一视同仁 / 审查 / 统一思想', () => {
    expect(run('(一视同仁 (奉告 (x) (* x 10)) (列 1 2 3))')).toBe('(10 20 30)')
    expect(run('(审查 (奉告 (x) (> x 2)) (列 1 2 3 4))')).toBe('(3 4)')
    expect(run('(统一思想 + 0 (从一到 10))')).toBe('55')
  })
  it('排座次（快排）', () => {
    expect(run('(排座次 < (列 3 1 4 1 5 9 2 6))')).toBe('(1 1 2 3 4 5 6 9)')
  })
  it('花名册', () => {
    expect(run('(查花名册 (花名册存 (花名册 :名 "江") :龄 70) :龄)')).toBe('70')
  })
})

describe('错误处理与扩音器', () => {
  it('扛下来 / 兜着 / 拿衣服', () => {
    const { run } = mk()
    expect(run('(扛下来 (拿衣服 "naive") (兜着 (e) e))')).toBe('"naive"')
  })
  it('扩音器输出', () => {
    const { interp, out } = mk()
    interp.run('(扩音器 "谈笑" "风生")')
    expect(out).toEqual(['谈笑 风生'])
  })
})

describe('尾调用优化', () => {
  const { run } = mk()
  it('百万次尾递归不爆栈', () => {
    expect(run('(表态 (钦点 (数 n a) (资辞吗 (= n 0) a (数 (- n 1) (+ a 1)))) (数 1000000 0))')).toBe(
      '1000000',
    )
  })
})
