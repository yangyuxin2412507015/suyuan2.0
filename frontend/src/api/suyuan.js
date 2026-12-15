import { qingqiu } from './http.js';

/**
 * 溯源事件与时间轴
 */
export const suyuanApi = {
    huizong: () => qingqiu('/suyuan/huizong'),
    shijianzhou: (suyuanMa) => qingqiu(`/suyuan/${encodeURIComponent(suyuanMa)}`),
    shangLian: (shuju) => qingqiu('/suyuan/shijian', { method: 'POST', body: JSON.stringify(shuju) })
};
