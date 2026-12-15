import { qingqiu } from './http.js';

/**
 * 链上凭证与区块锚定（凭证合约）
 */
export const pingzhengApi = {
    hetong: () => qingqiu('/pingzheng/hetong'),
    liebiao: (suyuanMa = '') => qingqiu(`/pingzheng?suyuanMa=${encodeURIComponent(suyuanMa)}`),
    qianfa: (suyuanMa) => qingqiu('/pingzheng/qianfa', { method: 'POST', body: JSON.stringify({ suyuanMa }) }),
    yanzheng: (suyuanMa) => qingqiu(`/pingzheng/yanzheng?suyuanMa=${encodeURIComponent(suyuanMa)}`),
    maodingLiebiao: () => qingqiu('/pingzheng/maoding'),
    maoding: (blockIndex) => qingqiu('/pingzheng/maoding', {
        method: 'POST',
        body: JSON.stringify(blockIndex === undefined || blockIndex === null ? {} : { blockIndex })
    }),
    yanzhengMaoding: (blockIndex) => qingqiu(`/pingzheng/maoding/${encodeURIComponent(blockIndex)}`)
};
