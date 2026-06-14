import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: '哦语言 ove-lang',
  description: '一门面向真正粉丝的、能自举的现代膜法 Lisp。闷声写大码。',

  themeConfig: {
    nav: [
      { text: '指南', link: '/guide/getting-started' },
      { text: '语言参考', link: '/guide/special-forms' },
      { text: 'GitHub', link: 'https://github.com/doodlewind/ove-lang' },
    ],

    sidebar: {
      '/guide/': [
        {
          text: '上手',
          items: [
            { text: '入门与安装', link: '/guide/getting-started' },
            { text: '语法与字面量', link: '/guide/syntax' },
          ],
        },
        {
          text: '语言核心',
          items: [
            { text: '特殊形式', link: '/guide/special-forms' },
            { text: '模式匹配与膜法', link: '/guide/macros' },
          ],
        },
        {
          text: '生态',
          items: [
            { text: '标准库速查', link: '/guide/stdlib' },
            { text: '自举原理', link: '/guide/bootstrapping' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/doodlewind/ove-lang' },
    ],

    footer: {
      message: '代码即膜，数据即膜。',
      copyright: 'MIT Licensed · 闷声，但发大财。',
    },

    outline: { label: '本页大纲', level: [2, 3] },
    docFooter: { prev: '上一篇', next: '下一篇' },
  },
})
