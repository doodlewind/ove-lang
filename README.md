<h1 align="center">哦语言 · ove-lang</h1>

<p align="center"><b>闷声写大码。</b><br>一门面向真正粉丝的、能自举的现代膜法 Lisp。</p>

---

**哦语言 (ove-lang)** 是一门「膜法 Lisp」——用膜蛤 / 江选 meme 做中文关键字的 Scheme 方言。`钦点` 是 define，`奉告` 是 lambda，`资辞吗` 是 if，`闷声` 是 quote，`表态` 是 begin，而那个孤零零的右括号，我们念作 `哦`。它 just for fun，但每一行实现都是认真的：词法、求值、尾调用、宏、模式匹配、错误处理，一个不少。

它的灵魂，是把**同像性（homoiconicity）**这件 Lisp 最朴素的浪漫，讲成一个所有「真正的粉丝」都听得懂的梗。代码即数据，数据即膜——你写下的 S-表达式，既是程序，也是段子。

2.0 在保留 1.0 法相的同时谈笑风生地走向现代 Lisp，并戒掉了「哦。一键补全所有括号」的坏味道（括号要显式闭合，闷声，但发大财）。最大的里程碑是 **自举（self-hosting）**：我们用哦语言自己写了一个 `ove → JS` 编译器，它能逐字节地编译它自己。一门语言能用自己描述自己、再把自己翻译成另一门语言去运行，这就是它从玩具长成工具的成人礼。

## 快速上手

```bash
git clone https://github.com/doodlewind/ove-lang && cd ove-lang
npm install

./bin/ove.js -e '(+ "苟" "利" "国家")'          # => "苟利国家"
./bin/ove.js                                     # 进入 REPL
./bin/ove.js examples/01-钦点斐波那契.ove        # 跑示例
```

> 需要 Node ≥ 20（用其原生 TypeScript 类型转译，无需构建步）。

## 尝一口

```scheme
; 钦点一个阶乘，续一续命
(钦点 (阶乘 n)
  (资辞吗 (= n 0) 1 (* n (阶乘 (- n 1)))))

; 对号入座：按数据形状识大体
(钦点 (描述 x)
  (对号入座 x
    (0          "什么都没有")
    ((甲 & 余)   (+ "一串，打头的是 " (转串 甲)))
    (_          "别的东西")))

; 传授膜法：写宏就是做膜法
(传授膜法 当 (条件 & 体)
  (基本闷声 (资辞吗 (发大财 条件) (表态 (发大财全都给 体)) 空)))

(扩音器 (阶乘 5) (描述 '(膜 法 无 边)))
```

## 自举

```bash
npm run bootstrap
```

```
—— 哦语言自举 ——
stage1.js 生成（…字节）—— 解释器编译出的编译器
stage2.js 生成（…字节）—— 编译器编译出的编译器

✓ 自举不动点达成：stage1 === stage2 === stage3
苟利编译生死以，岂因祸福避趋之——自举成功，哦语言已能闷声编译它自己。
```

## 工程

| 命令 | 作用 |
|---|---|
| `npm test` | vitest 测试（解释器 + 自举不动点） |
| `npm run bootstrap` | 跑自举，验证 stage1===stage2 |
| `npm run examples` | 跑全部示例 |
| `npm run repl` | REPL |
| `npm run play` | Vite 网页 playground |
| `npm run docs:dev` | VitePress 文档站 |

代码结构：

```
src/         解释器：reader / eval / stdlib / prelude.ove / interpreter / cli
selfhost/    自举：compiler.ove（ove 写的编译器）/ runtime.js / bootstrap.ts
examples/    有调性的示例程序
test/        vitest 测试
docs/        VitePress 文档站
playground/  Vite + CodeMirror 网页演练场
```

## 文档

- [DESIGN.md](./DESIGN.md) —— 语言参考与设计稿
- 在线文档 / playground：见 `npm run docs:dev` / `npm run play`

## 谱系

1.0「哦语言」由 [doodlewind](https://github.com/doodlewind/ove-lang) 创制，是一门面向真正粉丝的 Scheme 子集。2.0 在其灵魂之上重写为可自举的现代膜法 Lisp。

## License

MIT
