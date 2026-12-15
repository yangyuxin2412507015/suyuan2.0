const express = require('express');
const { duquLiebiao, baocunShuju } = require('../gongju/cunchu.js');
const { mimaHash, mimaJiaoYan, qianfaToken } = require('../gongju/anquan.js');
const { morenZhanghao, quJueseMingcheng, shiKeXieJuese } = require('../peizhi.js');
const { jianQuan, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();
const WENJIAN = 'users.json';

/**
 * 幂等初始化账号：与 data/users.json 合并
 * - 预置账号里缺的补进来（密码以 scrypt 哈希保存）
 * - 已存在的账号只回填类型与学号字段，绝不覆盖密码哈希（用户改过密码后依然有效）
 */
function querenZhanghao() {
    const liebiao = duquLiebiao(WENJIAN);
    let gaiguo = false;

    // 为已有账号回填类型与学号
    liebiao.forEach((xiang) => {
        const dingyi = morenZhanghao.find((xiangmu) => xiangmu.zhanghao === xiang.zhanghao);
        if (!dingyi) {
            return;
        }
        if (xiang.leixing !== dingyi.leixing) {
            xiang.leixing = dingyi.leixing;
            gaiguo = true;
        }
        if (dingyi.xuehao && xiang.xuehao !== dingyi.xuehao) {
            xiang.xuehao = dingyi.xuehao;
            gaiguo = true;
        }
    });

    // 补齐缺失的预置账号
    const yiyou = new Set(liebiao.map((xiang) => xiang.zhanghao));
    const queShi = morenZhanghao.filter((xiang) => !yiyou.has(xiang.zhanghao));
    if (queShi.length > 0) {
        queShi.forEach((xiang) => {
            liebiao.push({
                zhanghao: xiang.zhanghao,
                xingming: xiang.xingming,
                juese: xiang.juese,
                leixing: xiang.leixing || 'yanshi',
                xuehao: xiang.xuehao || '',
                mimaHash: mimaHash(xiang.mima),
                chuangjianShijian: new Date().toLocaleString('zh-CN', { hour12: false })
            });
        });
        gaiguo = true;
        console.log('+++++++++++', `已补齐 ${queShi.length} 个预置账号：${queShi.map((xiang) => xiang.zhanghao).join('、')}`);
    }

    if (gaiguo) {
        baocunShuju(WENJIAN, liebiao);
    }
    return liebiao;
}

function quZhanghao(zhanghao) {
    return querenZhanghao().find((xiang) => xiang.zhanghao === zhanghao) || null;
}

/**
 * 脱敏后的用户信息（不含密码哈希，也不含学号——学号即密码）
 */
function tuomin(yonghu) {
    return {
        zhanghao: yonghu.zhanghao,
        xingming: yonghu.xingming,
        juese: yonghu.juese,
        jueseMingcheng: quJueseMingcheng(yonghu.juese),
        keXie: shiKeXieJuese(yonghu.juese),
        leixing: yonghu.leixing || 'yanshi'
    };
}

/**
 * POST /api/auth/denglu
 * 登录：账号 + 密码，换取 JWT
 */
luyou.post('/denglu', (req, res) => {
    const ti = req.body || {};
    const zhanghao = String(ti.zhanghao || '').trim();
    const mima = String(ti.mima || '');

    if (!zhanghao || !mima) {
        res.status(400).send({ cuowu: '请输入账号和密码' });
        return;
    }

    const yonghu = quZhanghao(zhanghao);
    if (!yonghu || !mimaJiaoYan(mima, yonghu.mimaHash)) {
        xieShenji(req, '登录', zhanghao, '失败：账号或密码错误');
        res.status(401).send({ cuowu: '账号或密码错误' });
        return;
    }

    xieShenji(req, '登录', zhanghao, '成功');
    res.send({
        token: qianfaToken(yonghu),
        yonghu: tuomin(yonghu)
    });
});

/**
 * GET /api/auth/me
 * 当前登录用户
 */
luyou.get('/me', jianQuan, (req, res) => {
    const yonghu = quZhanghao(req.yonghu.zhanghao);
    if (!yonghu) {
        res.status(401).send({ cuowu: '账号不存在，请重新登录' });
        return;
    }
    res.send({ yonghu: tuomin(yonghu) });
});

/**
 * PUT /api/auth/mima
 * 修改自己的密码
 */
luyou.put('/mima', jianQuan, (req, res) => {
    const ti = req.body || {};
    const jiuMima = String(ti.jiuMima || '');
    const xinMima = String(ti.xinMima || '');

    if (!jiuMima || xinMima.length < 6) {
        res.status(400).send({ cuowu: '请填写原密码，新密码不少于 6 位' });
        return;
    }

    const liebiao = querenZhanghao();
    const suoyin = liebiao.findIndex((xiang) => xiang.zhanghao === req.yonghu.zhanghao);
    if (suoyin === -1) {
        res.status(404).send({ cuowu: '账号不存在' });
        return;
    }
    if (!mimaJiaoYan(jiuMima, liebiao[suoyin].mimaHash)) {
        xieShenji(req, '修改密码', req.yonghu.zhanghao, '失败：原密码错误');
        res.status(400).send({ cuowu: '原密码不正确' });
        return;
    }

    liebiao[suoyin].mimaHash = mimaHash(xinMima);
    baocunShuju(WENJIAN, liebiao);
    xieShenji(req, '修改密码', req.yonghu.zhanghao, '成功');
    res.send({ xiaoxi: '密码已更新，下次登录请使用新密码' });
});

/**
 * GET /api/auth/zhanghao
 * 演示用：列出预置账号（仅账号、姓名、角色，不含密码）
 */
luyou.get('/zhanghao', (req, res) => {
    res.send({
        shuju: querenZhanghao().map((xiang) => tuomin(xiang))
    });
});

module.exports = { luyou, querenZhanghao };
