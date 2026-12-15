const { jiaoYanToken } = require('../gongju/anquan.js');
const { shiKeXieJuese, quJueseMingcheng } = require('../peizhi.js');
const shijianZhongxin = require('../gongju/shijian.js');

/**
 * 从请求头取出 Bearer 令牌
 */
function quToken(req) {
    const shoubu = req.headers.authorization || '';
    if (shoubu.startsWith('Bearer ')) {
        return shoubu.slice(7).trim();
    }
    return '';
}

/**
 * 鉴权中间件：令牌无效或过期返回 401
 */
function jianQuan(req, res, next) {
    const payload = jiaoYanToken(quToken(req));
    if (!payload) {
        res.status(401).send({ cuowu: '登录状态已失效，请重新登录' });
        return;
    }
    req.yonghu = {
        zhanghao: payload.zhanghao,
        xingming: payload.xingming,
        juese: payload.juese,
        jueseMingcheng: quJueseMingcheng(payload.juese)
    };
    next();
}

/**
 * 写权限守卫：监管方只读，三方角色可写
 */
function xieQuanXian(req, res, next) {
    if (!req.yonghu || !shiKeXieJuese(req.yonghu.juese)) {
        res.status(403).send({ cuowu: '当前账号为只读角色（监管方），无法执行写入操作' });
        return;
    }
    next();
}

/**
 * 限定角色：只允许指定角色访问
 */
function jueseXianZhi(...jueseLiebiao) {
    return (req, res, next) => {
        if (!req.yonghu || !jueseLiebiao.includes(req.yonghu.juese)) {
            res.status(403).send({
                cuowu: `该操作仅限 ${jueseLiebiao.map((juese) => quJueseMingcheng(juese)).join('、')} 执行`
            });
            return;
        }
        next();
    };
}

/**
 * 写审计日志的便捷封装
 */
function xieShenji(req, dongzuo, duixiang, jieguo = '成功') {
    shijianZhongxin.xieShenji({
        yonghu: req.yonghu ? `${req.yonghu.xingming}（${req.yonghu.zhanghao}）` : '匿名',
        juese: req.yonghu ? req.yonghu.juese : '-',
        dongzuo,
        duixiang,
        jieguo,
        ip: req.ip || req.socket?.remoteAddress || '-'
    });
}

/**
 * 灵活鉴权：既支持请求头 Bearer，也支持 ?token= 查询参数
 * 用于浏览器直接打开的地址（SSE、报告页、文件下载）
 */
function jianQuanLingHuo(req, res, next) {
    const token = quToken(req) || String(req.query.token || '');
    const payload = jiaoYanToken(token);
    if (!payload) {
        res.status(401).send({ cuowu: '登录状态已失效，请重新登录' });
        return;
    }
    req.yonghu = {
        zhanghao: payload.zhanghao,
        xingming: payload.xingming,
        juese: payload.juese,
        jueseMingcheng: quJueseMingcheng(payload.juese)
    };
    next();
}

module.exports = {
    quToken,
    jianQuan,
    jianQuanLingHuo,
    xieQuanXian,
    jueseXianZhi,
    xieShenji
};
