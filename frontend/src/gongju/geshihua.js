/**
 * 格式化工具
 */

/**
 * 缩略长哈希：前 N 位 + … + 后 M 位
 */
export function duanHaxi(haxi, qian = 12, hou = 8) {
    if (!haxi) {
        return '-';
    }
    const zhi = String(haxi);
    return zhi.length <= qian + hou + 4 ? zhi : `${zhi.slice(0, qian)}…${zhi.slice(-hou)}`;
}

/**
 * 时间戳 → 本地日期时间
 */
export function geshihuaShijian(shijianchuo) {
    if (!shijianchuo) {
        return '-';
    }
    return new Date(Number(shijianchuo)).toLocaleString('zh-CN', { hour12: false });
}

/**
 * 秒级时间戳（合约）→ 本地日期时间
 */
export function geshihuaMiao(miao) {
    if (!miao) {
        return '-';
    }
    return new Date(Number(miao) * 1000).toLocaleString('zh-CN', { hour12: false });
}

/**
 * 相对时间：刚刚 / N 分钟前 / N 小时前 / N 天前
 */
export function xiangduiShijian(shijianchuo) {
    if (!shijianchuo) {
        return '-';
    }
    const cha = Date.now() - Number(shijianchuo);
    if (cha < 60000) {
        return '刚刚';
    }
    if (cha < 3600000) {
        return `${Math.floor(cha / 60000)} 分钟前`;
    }
    if (cha < 86400000) {
        return `${Math.floor(cha / 3600000)} 小时前`;
    }
    return `${Math.floor(cha / 86400000)} 天前`;
}

/**
 * 文件大小
 */
export function geshihuaDaxiao(zijie) {
    const daxiao = Number(zijie) || 0;
    if (daxiao < 1024) {
        return `${daxiao} B`;
    }
    if (daxiao < 1024 * 1024) {
        return `${(daxiao / 1024).toFixed(1)} KB`;
    }
    return `${(daxiao / 1024 / 1024).toFixed(2)} MB`;
}

/**
 * JSON 美化（用于代码查看器）
 */
export function meihuaJson(shuju) {
    if (typeof shuju === 'string') {
        return shuju;
    }
    try {
        return JSON.stringify(shuju, null, 2);
    } catch (err) {
        return String(shuju);
    }
}
