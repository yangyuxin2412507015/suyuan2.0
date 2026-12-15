const express = require('express');
const { jiedianPeizhi, quJiedianByJuese } = require('../peizhi.js');
const {
    quQuanbuJiedianZhuangtai,
    quZuiChangLian,
    quJiaoyanXiangqing,
    chufaTongbu,
    lianjieLinju
} = require('../gongju/lianKehu.js');
const { jianQuan, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();

/**
 * GET /api/jiedian/zhuangtai
 * 三节点状态 + 全网一致性 + 篡改定位
 */
luyou.get('/zhuangtai', jianQuan, async (req, res) => {
    try {
        res.send(await quQuanbuJiedianZhuangtai());
    } catch (err) {
        res.status(500).send({ cuowu: `读取节点状态失败: ${err.message}` });
    }
});

/**
 * GET /api/jiedian/qukuai
 * 区块账本（取全网最长链）
 */
luyou.get('/qukuai', jianQuan, async (req, res) => {
    try {
        const { laiyuanJuese, laiyuanMingcheng, qukuaiLiebiao, lianYouxiao } = await quZuiChangLian();
        res.send({
            laiyuanJuese,
            laiyuanMingcheng,
            lianYouxiao,
            zongshu: qukuaiLiebiao.length,
            qukuaiLiebiao
        });
    } catch (err) {
        res.status(500).send({ cuowu: `读取账本失败: ${err.message}` });
    }
});

/**
 * GET /api/jiedian/jiaoyan
 * 逐节点整链校验明细
 */
luyou.get('/jiaoyan', jianQuan, async (req, res) => {
    const jieguo = await Promise.all(jiedianPeizhi.map(async (jiedian) => {
        try {
            const jiaoyan = await quJiaoyanXiangqing(jiedian);
            return {
                juese: jiedian.juese,
                mingcheng: jiedian.mingcheng,
                zaixian: true,
                valid: jiaoyan.valid,
                blockCount: jiaoyan.blockCount,
                latestIndex: jiaoyan.latestIndex,
                latestHash: jiaoyan.latestHash,
                xiangqing: jiaoyan.xiangqing || []
            };
        } catch (err) {
            return { juese: jiedian.juese, mingcheng: jiedian.mingcheng, zaixian: false, valid: false, cuowu: err.message };
        }
    }));
    res.send({
        quanbuZhengchang: jieguo.every((xiang) => xiang.zaixian && xiang.valid),
        jiedian: jieguo
    });
});

/**
 * POST /api/jiedian/tongbu/:juese
 * 触发指定节点向邻居同步
 */
luyou.post('/tongbu/:juese', jianQuan, async (req, res) => {
    const jiedian = quJiedianByJuese(req.params.juese);
    if (!jiedian) {
        res.status(400).send({ cuowu: `未知角色: ${req.params.juese}` });
        return;
    }
    try {
        await chufaTongbu(jiedian);
        xieShenji(req, '触发节点同步', jiedian.mingcheng, '成功');
        res.send({
            juese: jiedian.juese,
            xiaoxi: `${jiedian.mingcheng} 已向邻居节点发起同步请求，稍后刷新即可看到块高对齐`
        });
    } catch (err) {
        res.status(400).send({ cuowu: `同步失败: ${err.message}` });
    }
});

/**
 * POST /api/jiedian/lianjie
 * 让指定节点连接新的邻居（演示 P2P 组网）
 */
luyou.post('/lianjie', jianQuan, async (req, res) => {
    const ti = req.body || {};
    const jiedian = quJiedianByJuese(ti.juese) || jiedianPeizhi[0];
    try {
        const jieguo = await lianjieLinju(jiedian, ti.host || '127.0.0.1', Number(ti.port));
        res.send({ xiaoxi: jieguo.xiaoxi || '已发起连接', juese: jiedian.juese });
    } catch (err) {
        res.status(400).send({ cuowu: `连接失败: ${err.message}` });
    }
});

module.exports = luyou;
