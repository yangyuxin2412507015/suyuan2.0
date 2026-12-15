import { qingqiu } from './http.js';

/**
 * 认证相关接口
 */
export const authApi = {
    denglu: (zhanghao, mima) => qingqiu('/auth/denglu', {
        method: 'POST',
        body: JSON.stringify({ zhanghao, mima })
    }),
    wo: () => qingqiu('/auth/me'),
    xiugaiMima: (jiuMima, xinMima) => qingqiu('/auth/mima', {
        method: 'PUT',
        body: JSON.stringify({ jiuMima, xinMima })
    }),
    zhanghaoLiebiao: () => qingqiu('/auth/zhanghao')
};
