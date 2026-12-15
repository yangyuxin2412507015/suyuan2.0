const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { JWT_MIYAO, JWT_YOUXIAO_SHI } = require('../peizhi.js');
const { querenMuluCunzai } = require('./cunchu.js');

/* ============================ 密码哈希 ============================ */

/**
 * scrypt 哈希密码，返回 `scrypt$盐$哈希`
 */
function mimaHash(mima) {
    const yan = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(String(mima), yan, 64).toString('hex');
    return `scrypt$${yan}$${hash}`;
}

/**
 * 校验密码，使用 timingSafeEqual 避免时序侧信道
 */
function mimaJiaoYan(mima, cunchuZhi) {
    if (!cunchuZhi || !cunchuZhi.startsWith('scrypt$')) {
        return false;
    }
    const [, yan, hash] = cunchuZhi.split('$');
    const jisuan = crypto.scryptSync(String(mima), yan, 64);
    const yuan = Buffer.from(hash, 'hex');
    if (jisuan.length !== yuan.length) {
        return false;
    }
    return crypto.timingSafeEqual(jisuan, yuan);
}

/* ============================ JWT ============================ */

function base64UrlBianMa(huancun) {
    return Buffer.from(huancun).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlJieMa(wenben) {
    const buquan = wenben.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(buquan, 'base64').toString('utf8');
}

function qianmingJwt(payload) {
    const tou = base64UrlBianMa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const ti = base64UrlBianMa(JSON.stringify(payload));
    const qianming = crypto.createHmac('sha256', JWT_MIYAO).update(`${tou}.${ti}`).digest('base64')
        .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    return `${tou}.${ti}.${qianming}`;
}

/**
 * 签发登录令牌
 */
function qianfaToken(yonghu) {
    const xianzai = Math.floor(Date.now() / 1000);
    return qianmingJwt({
        zhanghao: yonghu.zhanghao,
        xingming: yonghu.xingming,
        juese: yonghu.juese,
        iat: xianzai,
        exp: xianzai + JWT_YOUXIAO_SHI * 3600
    });
}

/**
 * 校验令牌，返回载荷或 null
 */
function jiaoYanToken(token) {
    if (!token || typeof token !== 'string') {
        return null;
    }
    const bufen = token.split('.');
    if (bufen.length !== 3) {
        return null;
    }
    const [tou, ti, qianming] = bufen;
    const qiwang = crypto.createHmac('sha256', JWT_MIYAO).update(`${tou}.${ti}`).digest('base64')
        .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    if (qiwang !== qianming) {
        return null;
    }
    try {
        const payload = JSON.parse(base64UrlJieMa(ti));
        if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return payload;
    } catch (err) {
        return null;
    }
}

/* ============================ Ed25519 签名 ============================ */

const MIYAO_MULU = path.join(__dirname, '..', '..', 'keys');
const SIYAO_LUJING = path.join(MIYAO_MULU, 'siyao.pem');
const GONGYAO_LUJING = path.join(MIYAO_MULU, 'gongyao.pem');
const SUANFA = 'Ed25519-SHA256';

querenMuluCunzai(MIYAO_MULU);

function querenMiyao() {
    if (!fs.existsSync(SIYAO_LUJING) || !fs.existsSync(GONGYAO_LUJING)) {
        const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519', {
            publicKeyEncoding: { type: 'spki', format: 'pem' },
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
        });
        fs.writeFileSync(SIYAO_LUJING, privateKey, 'utf8');
        fs.writeFileSync(GONGYAO_LUJING, publicKey, 'utf8');
        console.log('+++++++++++', '已生成后端签名密钥对（Ed25519）:', MIYAO_MULU);
    }
    return {
        siyao: fs.readFileSync(SIYAO_LUJING, 'utf8'),
        gongyao: fs.readFileSync(GONGYAO_LUJING, 'utf8')
    };
}

/**
 * 规范化：递归按 key 排序后输出紧凑 JSON，保证同样数据摘要一致
 */
function guifanHua(shuju) {
    if (shuju === null || typeof shuju !== 'object') {
        return JSON.stringify(shuju === undefined ? null : shuju);
    }
    if (Array.isArray(shuju)) {
        return `[${shuju.map((xiang) => guifanHua(xiang)).join(',')}]`;
    }
    const jian = Object.keys(shuju).sort();
    return `{${jian.map((k) => `${JSON.stringify(k)}:${guifanHua(shuju[k])}`).join(',')}}`;
}

function jisuanZhaiyao(shuju) {
    return crypto.createHash('sha256').update(guifanHua(shuju)).digest('hex');
}

/**
 * 为上链数据生成签名：签名对象为「除 qianming 外的全部字段」，返回值写回 data.qianming
 */
function weiShangLianShujuQianming(shuju, qianmingRen) {
    const { siyao } = querenMiyao();
    const zhaiyao = jisuanZhaiyao(shuju);
    const qianmingZhi = crypto.sign(null, Buffer.from(zhaiyao, 'utf8'), siyao).toString('base64');
    return { qianmingZhi, zhaiyao, suanfa: SUANFA, qianmingRen: qianmingRen || 'backend' };
}

/**
 * 校验上链数据签名：去掉 qianming 后重算摘要并验签
 */
function yanzhengShangLianShuju(shuju) {
    if (!shuju || typeof shuju !== 'object' || !shuju.qianming) {
        return { valid: false, yuanyin: '该区块数据不含签名' };
    }
    const { qianming: qianmingZhi, ...qiyu } = shuju;
    const { gongyao } = querenMiyao();
    try {
        const zhaiyao = jisuanZhaiyao(qiyu);
        const jieguo = crypto.verify(null, Buffer.from(zhaiyao, 'utf8'), gongyao, Buffer.from(qianmingZhi, 'base64'));
        return { valid: jieguo, yuanyin: jieguo ? '签名校验通过' : '签名校验失败，数据可能被篡改' };
    } catch (err) {
        return { valid: false, yuanyin: `签名校验异常: ${err.message}` };
    }
}

/**
 * 本地单证记录签名（覆盖溯源码、文件名与指纹）
 */
function qianmingDanzheng(shuju, qianmingRen) {
    const { siyao, gongyao } = querenMiyao();
    const zhaiyao = jisuanZhaiyao(shuju);
    return {
        suanfa: SUANFA,
        zhaiyao,
        qianmingZhi: crypto.sign(null, Buffer.from(zhaiyao, 'utf8'), siyao).toString('base64'),
        gongyao,
        qianmingRen: qianmingRen || 'backend',
        qianmingShijian: new Date().toISOString()
    };
}

function yanzhengDanzhengQianming(shuju, qianmingXinxi) {
    if (!qianmingXinxi || !qianmingXinxi.qianmingZhi || !qianmingXinxi.gongyao) {
        return { valid: false, yuanyin: '缺少签名字段' };
    }
    const zhaiyao = jisuanZhaiyao(shuju);
    if (qianmingXinxi.zhaiyao && qianmingXinxi.zhaiyao !== zhaiyao) {
        return { valid: false, yuanyin: '数据摘要不一致，内容可能已被篡改' };
    }
    try {
        const jieguo = crypto.verify(null, Buffer.from(zhaiyao, 'utf8'), qianmingXinxi.gongyao, Buffer.from(qianmingXinxi.qianmingZhi, 'base64'));
        return { valid: jieguo, yuanyin: jieguo ? '签名校验通过' : '签名校验失败' };
    } catch (err) {
        return { valid: false, yuanyin: `签名校验异常: ${err.message}` };
    }
}

/**
 * 计算文件 SHA-256 指纹
 */
function wenjianZhaiyao(wenjianLujing) {
    return crypto.createHash('sha256').update(fs.readFileSync(wenjianLujing)).digest('hex');
}

module.exports = {
    mimaHash,
    mimaJiaoYan,
    qianfaToken,
    jiaoYanToken,
    MIYAO_MULU,
    SUANFA,
    querenMiyao,
    guifanHua,
    jisuanZhaiyao,
    weiShangLianShujuQianming,
    yanzhengShangLianShuju,
    qianmingDanzheng,
    yanzhengDanzhengQianming,
    wenjianZhaiyao
};
