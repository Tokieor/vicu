import { resolve } from 'path'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src/renderer'),
      // The host seam (src/main/host); the web build maps it to src/web/host instead.
      '@host': resolve(__dirname, 'src/main/host'),
    },
  },
  test: {
    globals: false,
    // The guard tests scan every file under src/renderer; on a busy machine that passes 5 s.
    testTimeout: 30_000,
    // `.speech-build` 是打包时下下来的语音模型源码（含第三方自己的 whisper.spec.js），
    // 不是本仓库的测试，跑起来只会误报。
    exclude: [...configDefaults.exclude, '**/out/**', '**/.claude/**', '**/.speech-build/**'],
  },
})
