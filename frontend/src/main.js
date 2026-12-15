import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import 'element-plus/theme-chalk/dark/css-vars.css';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';

import App from './App.vue';
import router from './router/index.js';
import { chushihuaZhuti } from './gongju/zhuti.js';
import './styles/theme.css';

const app = createApp(App);

// 全局注册 Element Plus 图标，模板里可直接使用
for (const [mingcheng, zujian] of Object.entries(ElementPlusIconsVue)) {
    app.component(mingcheng, zujian);
}

chushihuaZhuti();
app.use(ElementPlus, { locale: zhCn });
app.use(router);
app.mount('#app');
