import { ref } from 'vue';
import { quZhuti, baocunZhuti } from './cunchu.js';

/**
 * 主题：深色控制台为默认，可一键切换浅色并持久化
 */
export const zhuti = ref(quZhuti());

function yingyong(zhi) {
    const gen = document.documentElement;
    gen.classList.remove('dark', 'light');
    gen.classList.add(zhi);
}

export function chushihuaZhuti() {
    yingyong(zhuti.value);
}

export function qiehuanZhuti() {
    zhuti.value = zhuti.value === 'dark' ? 'light' : 'dark';
    baocunZhuti(zhuti.value);
    yingyong(zhuti.value);
}
