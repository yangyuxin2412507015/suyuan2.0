import { quToken, qingkongDenglu } from '../gongju/cunchu.js';

/**
 * 统一请求封装：自动带令牌、统一解析错误、登录失效自动跳登录页
 */
const JICHU = '/api';

export async function qingqiu(lujing, xuanxiang = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(xuanxiang.headers || {})
    };
    const token = quToken();
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const xiangying = await fetch(`${JICHU}${lujing}`, { ...xuanxiang, headers });
    const wenben = await xiangying.text();
    let shuju = null;
    if (wenben) {
        try {
            shuju = JSON.parse(wenben);
        } catch (err) {
            shuju = { raw: wenben };
        }
    }

    if (xiangying.status === 401 && !lujing.includes('/auth/denglu')) {
        qingkongDenglu();
        if (!location.pathname.startsWith('/denglu')) {
            location.href = '/denglu';
        }
        throw new Error((shuju && shuju.cuowu) || '登录状态已失效，请重新登录');
    }

    if (!xiangying.ok) {
        throw new Error((shuju && (shuju.cuowu || shuju.error)) || `请求失败（HTTP ${xiangying.status}）`);
    }
    return shuju;
}

/**
 * 上传文件（FormData）：不手动设置 Content-Type，由浏览器自动带边界
 */
export async function shangchuanWenjian(lujing, biaodanShuju) {
    const headers = {};
    const token = quToken();
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    const xiangying = await fetch(`${JICHU}${lujing}`, {
        method: 'POST',
        headers,
        body: biaodanShuju
    });
    const wenben = await xiangying.text();
    let shuju = null;
    if (wenben) {
        try {
            shuju = JSON.parse(wenben);
        } catch (err) {
            shuju = { raw: wenben };
        }
    }
    if (xiangying.status === 401) {
        qingkongDenglu();
        if (!location.pathname.startsWith('/denglu')) {
            location.href = '/denglu';
        }
        throw new Error((shuju && shuju.cuowu) || '登录状态已失效，请重新登录');
    }
    if (!xiangying.ok) {
        throw new Error((shuju && (shuju.cuowu || shuju.error)) || `上传失败（HTTP ${xiangying.status}）`);
    }
    return shuju;
}

/**
 * 拼接浏览器可直接打开的地址（令牌走查询参数）
 */
export function xiazaiDizhi(lujing) {
    const fenGe = lujing.includes('?') ? '&' : '?';
    return `${JICHU}${lujing}${fenGe}token=${encodeURIComponent(quToken())}`;
}

/**
 * 订阅后端 SSE 事件流，返回 EventSource（调用方负责 close）
 * 调试开关：地址带 ?nosse=1 时不订阅（无头截图等场景避免长连接阻塞）
 */
export function dingyueShijian(huiDiao) {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('nosse')) {
        return null;
    }
    const laiyuan = new EventSource(xiazaiDizhi('/events'));
    laiyuan.addEventListener('huodong', (shijian) => {
        try {
            huiDiao(JSON.parse(shijian.data));
        } catch (err) {
            // 忽略无法解析的帧
        }
    });
    return laiyuan;
}
