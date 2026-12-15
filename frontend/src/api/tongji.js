import { qingqiu } from './http.js';

/**
 * 统计大盘与审计日志
 */
export const tongjiApi = {
    gaikuang: () => qingqiu('/tongji/gaikuang')
};

export const shenjiApi = {
    log: ({ limit = 100, juese = '', zhanghao = '' } = {}) => qingqiu(
        `/shenji/log?limit=${limit}&juese=${encodeURIComponent(juese)}&zhanghao=${encodeURIComponent(zhanghao)}`
    ),
    juese: () => qingqiu('/shenji/juese'),
    huodong: (geshu = 30) => qingqiu(`/shenji/huodong?geshu=${geshu}`)
};
