import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// playground 作为子目录应用，但要引用仓库根的 ../src，
// 因此把项目根设为本目录，并放开 fs.allow 到仓库根。
const repoRoot = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    fs: {
      // 允许读取仓库根的 src/（prelude.ove?raw、index.ts 等）
      allow: [repoRoot],
    },
  },
})
