import { qingqiu } from './http.js';

/**
 * 存证联盟链节点
 */
export const jiedianApi = {
    zhuangtai: () => qingqiu('/jiedian/zhuangtai'),
    qukuai: () => qingqiu('/jiedian/qukuai'),
    jiaoyan: () => qingqiu('/jiedian/jiaoyan'),
    tongbu: (juese) => qingqiu(`/jiedian/tongbu/${encodeURIComponent(juese)}`, { method: 'POST' }),
    lianjie: (shuju) => qingqiu('/jiedian/lianjie', { method: 'POST', body: JSON.stringify(shuju) })
};
