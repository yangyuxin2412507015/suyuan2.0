import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// 开发服务器：5273，所有 /api 请求代理到业务后端 4100 端口
export default defineConfig({
    plugins: [vue()],
    server: {
        host: '127.0.0.1',
        port: 5273,
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:4100',
                changeOrigin: true
            }
        }
    }
});
