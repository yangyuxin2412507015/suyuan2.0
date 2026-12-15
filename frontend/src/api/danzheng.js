import { qingqiu, shangchuanWenjian, xiazaiDizhi } from './http.js';

/**
 * 电子单证存证
 */
export const danzhengApi = {
    leixing: () => qingqiu('/danzheng/leixing'),
    liebiao: (suyuanMa = '') => qingqiu(`/danzheng?suyuanMa=${encodeURIComponent(suyuanMa)}`),
    shangchuan: (biaodanShuju) => shangchuanWenjian('/danzheng/shangchuan', biaodanShuju),
    heyan: (biaodanShuju) => shangchuanWenjian('/danzheng/heyan', biaodanShuju),
    buShangLian: (bianhao) => qingqiu(`/danzheng/shanglian/${encodeURIComponent(bianhao)}`, { method: 'POST' }),
    yanzheng: (bianhao) => qingqiu(`/danzheng/yanzheng/${encodeURIComponent(bianhao)}`),
    xiazaiDizhi: (bianhao) => xiazaiDizhi(`/danzheng/xiazai/${encodeURIComponent(bianhao)}`)
};
