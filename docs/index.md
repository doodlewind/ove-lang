---
layout: home

hero:
  name: 哦语言 ove-lang
  text: 膜法 Lisp
  tagline: 闷声写大码。一门面向真正粉丝的、能自举的现代膜法 Lisp。
  actions:
    - theme: brand
      text: 入门与安装
      link: /guide/getting-started
    - theme: alt
      text: 语言参考
      link: /guide/special-forms
    - theme: alt
      text: GitHub
      link: https://github.com/doodlewind/ove-lang

features:
  - icon: 🔁
    title: 同像性
    details: 代码即膜，数据即膜。你写下的 S-表达式既是程序也是数据——`闷声` 把它当膜端起来，`传授膜法` 把它变形重塑。
  - icon: 🥚
    title: 自举
    details: 用哦语言自己写成的 ove → JS 编译器，能逐字节地编译它自己。stage1 === stage2 的不动点，是玩具长成工具的成人礼。
  - icon: 🦘
    title: 尾调用
    details: 蹦床循环把尾位置改写成迭代，深递归与 `续命` 循环都不爆栈。「栈不溢出则万世不竭」，2.0 真把它修好了。
  - icon: 🐸
    title: 膜法关键字
    details: 关键字取自膜蛤梗，自成主题。`钦点` 是 define，`奉告` 是 lambda，`资辞吗` 是 if，那个孤零零的右括号念作「哦」。
---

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

> `+` 是多态的：全是数字就求和，否则按显示拼接——这就是 `(+ "苟" "利" "国家")` 何以得到 `"苟利国家"`。
