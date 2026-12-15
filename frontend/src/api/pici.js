import { qingqiu } from './http.js';

/**
 * 批次档案
 */
export const piciApi = {
    liebiao: (suyuanMa = '') => qingqiu(`/pici?suyuanMa=${encodeURIComponent(suyuanMa)}`),
    xiangqing: (suyuanMa) => qingqiu(`/pici/${encodeURIComponent(suyuanMa)}`),
    xinzeng: (shuju) => qingqiu('/pici', { method: 'POST', body: JSON.stringify(shuju) }),
    xiugai: (suyuanMa, shuju) => qingqiu(`/pici/${encodeURIComponent(suyuanMa)}`, {
        method: 'PUT',
        body: JSON.stringify(shuju)
    }),
    shanchu: (suyuanMa) => qingqiu(`/pici/${encodeURIComponent(suyuanMa)}`, { method: 'DELETE' })
};
