import { defineConfig } from 'vite';

export default defineConfig({
  // 项目根目录包含 index.html
  root: '.',

  // 静态资源基路径
  base: './',

  // 开发服务器配置
  server: {
    port: 3000,
    open: true,
    // 允许局域网访问（手机测试用）
    host: true,
  },

  // 构建输出
  build: {
    outDir: 'dist',
    sourcemap: true,
    // Phaser 比较大，提高 chunk 警告阈值
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/phaser')) {
            return 'phaser-vendor';
          }
          if (id.includes('/src/data/tables/')) {
            return 'game-data';
          }
          return undefined;
        },
      },
    },
  },

  // 解析配置
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
