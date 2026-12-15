/**
 * 本地存储：登录令牌与用户信息
 */
const TOKEN_JIAN = 'ct_token';
const YONGHU_JIAN = 'ct_yonghu';
const ZHUTI_JIAN = 'ct_zhuti';

export function quToken() {
    return localStorage.getItem(TOKEN_JIAN) || '';
}

export function baocunToken(token) {
    localStorage.setItem(TOKEN_JIAN, token);
}

export function baocunYonghu(yonghu) {
    localStorage.setItem(YONGHU_JIAN, JSON.stringify(yonghu || {}));
}

export function quYonghu() {
    try {
        return JSON.parse(localStorage.getItem(YONGHU_JIAN) || 'null');
    } catch (err) {
        return null;
    }
}

export function qingkongDenglu() {
    localStorage.removeItem(TOKEN_JIAN);
    localStorage.removeItem(YONGHU_JIAN);
}

export function quZhuti() {
    return localStorage.getItem(ZHUTI_JIAN) || 'dark';
}

export function baocunZhuti(zhuti) {
    localStorage.setItem(ZHUTI_JIAN, zhuti);
}
