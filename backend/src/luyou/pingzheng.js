const express = require('express');
const { duquLiebiao, baocunShuju } = require('../gongju/cunchu.js');
const { quZuiChangLian } = require('../gongju/lianKehu.js');
const {
    hetongXinxi,
    jisuanTraceHash,
    qianfaPingzheng,
    yanzhengPingzheng,
    maodingQukuai,
    yanzhengMaoding
} = require('../gongju/hetongKehu.js');
const shijianZhongxin = require('../gongju/shijian.js');
const { jianQuan, xieQuanXian, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();
const WENJIAN = 'pingzheng.json';
const MAODING_WENJIAN = 'maoding.json';

/**
 * GET /api/pingzheng/hetong
 * 凭证合约概况
 */
luyou.get('/hetong', jianQuan, async (req, res) => {
    res.send({ shuju: await hetongXinxi() });
});

/**
 * GET /api/pingzheng?suyuanMa=
 * 本地凭证记录列表
 */
luyou.get('/', jianQuan, (req, res) => {
    const suyuanMa = String(req.query.suyuanMa || '').trim();
    let shuju = duquLiebiao(WENJIAN);
    if (suyuanMa) {
        shuju = shuju.filter((xiang) => xiang.suyuanMa === suyuanMa);
    }
    res.send({ zongshu: shuju.length, shuju });
});

/**
 * DELETE /api/pingzheng/:suyuanMa
 * 清理某个批次的本地凭证记录（合约链重置后旧记录已失效；链上历史不可删除）
 */
luyou.delete('/:suyuanMa', jianQuan, xieQuanXian, (req, res) => {
    const suyuanMa = req.params.suyuanMa;
    const liebiao = duquLiebiao(WENJIAN);
    const shengyu = liebiao.filter((xiang) => xiang.suyuanMa !== suyuanMa);
    if (shengyu.length === liebiao.length) {
        res.send({ xiaoxi: '该批次没有本地凭证记录', shanchu: 0 });
        return;
    }
    baocunShuju(WENJIAN, shengyu);
    xieShenji(req, '清理失效凭证记录', suyuanMa, `删除 ${liebiao.length - shengyu.length} 条`);
    res.send({ xiaoxi: '已清理该批次的本地凭证记录', shanchu: liebiao.length - shengyu.length });
});

/**
 * DELETE /api/pingzheng/maoding/qingkong
 * 清空本地锚定记录（合约链重置后旧记录已失效）
 */
luyou.delete('/maoding/qingkong', jianQuan, xieQuanXian, (req, res) => {
    const liebiao = duquLiebiao(MAODING_WENJIAN);
    baocunShuju(MAODING_WENJIAN, []);
    xieShenji(req, '清理失效锚定记录', '全部', `删除 ${liebiao.length} 条`);
    res.send({ xiaoxi: '已清空本地锚定记录', shanchu: liebiao.length });
});

/**
 * POST /api/pingzheng/qianfa
 * 为某个批次签发链上凭证：绑定该批次在存证链上的最新区块哈希
 */
luyou.post('/qianfa', jianQuan, xieQuanXian, async (req, res) => {
    const suyuanMa = String((req.body || {}).suyuanMa || '').trim();
    if (!suyuanMa) {
        res.status(400).send({ cuowu: '溯源码为必填项' });
        return;
    }

    // 取该批次在存证链上的最新区块，作为凭证指纹的绑定对象
    const { qukuaiLiebiao } = await quZuiChangLian();
    const zuixin = [...qukuaiLiebiao]
        .reverse()
        .find((xiang) => xiang.data && typeof xiang.data === 'object' && xiang.data.suyuanMa === suyuanMa);
    if (!zuixin) {
        res.status(400).send({ cuowu: `存证链上没有批次 ${suyuanMa} 的记录，无法签发凭证` });
        return;
    }

    try {
        const jieguo = await qianfaPingzheng({
            suyuanMa,
            blockHash: zuixin.hash,
            role: req.yonghu.juese
        });

        const jilu = {
            id: jieguo.id,
            suyuanMa,
            traceHash: jieguo.traceHash,
            blockIndex: zuixin.index,
            blockHash: zuixin.hash,
            role: req.yonghu.juese,
            qianfaRen: req.yonghu.xingming,
            txHash: jieguo.txHash,
            hetongQukuai: jieguo.blockNumber,
            chuangjianShijian: new Date().toLocaleString('zh-CN', { hour12: false })
        };

        const liebiao = duquLiebiao(WENJIAN);
        liebiao.unshift(jilu);
        baocunShuju(WENJIAN, liebiao);

        xieShenji(req, '签发链上凭证', suyuanMa, `成功（凭证 #${jieguo.id}）`);
        shijianZhongxin.jiluHuoDong('pingzheng', {
            suyuanMa,
            pingzhengId: jieguo.id,
            yonghu: req.yonghu.xingming,
            txHash: jieguo.txHash
        });

        res.send({ xiaoxi: '凭证签发成功', shuju: jilu });
    } catch (err) {
        xieShenji(req, '签发链上凭证', suyuanMa, `失败：${err.message}`);
        res.status(500).send({ cuowu: `签发失败: ${err.message}` });
    }
});

/**
 * GET /api/pingzheng/yanzheng?suyuanMa=
 * 到合约上核验凭证是否存在、是否被撤销
 */
luyou.get('/yanzheng', jianQuan, async (req, res) => {
    const suyuanMa = String(req.query.suyuanMa || '').trim();
    if (!suyuanMa) {
        res.status(400).send({ cuowu: '请传入 suyuanMa' });
        return;
    }

    const bendi = duquLiebiao(WENJIAN).filter((xiang) => xiang.suyuanMa === suyuanMa);
    if (bendi.length === 0) {
        res.send({
            shuju: {
                cunzai: false,
                suyuanMa,
                xiaoxi: '该批次尚未签发链上凭证'
            }
        });
        return;
    }

    try {
        // 逐张凭证到合约上核验（用签发时绑定的区块哈希重算指纹）
        const jieguo = await Promise.all(bendi.map(async (jilu) => {
            const traceHash = jisuanTraceHash(jilu.suyuanMa, jilu.blockHash);
            const hexin = await yanzhengPingzheng(traceHash);
            return {
                id: jilu.id,
                traceHash,
                blockIndex: jilu.blockIndex,
                blockHash: jilu.blockHash,
                qianfaRen: jilu.qianfaRen,
                txHash: jilu.txHash,
                chuangjianShijian: jilu.chuangjianShijian,
                cunzai: hexin.exists,
                revoked: hexin.revoked,
                issuedAt: hexin.issuedAt,
                issuer: hexin.issuer
            };
        }));

        res.send({
            shuju: {
                cunzai: jieguo.some((xiang) => xiang.cunzai),
                suyuanMa,
                liebiao: jieguo,
                xiaoxi: jieguo.some((xiang) => xiang.cunzai) ? '合约核验通过，凭证真实有效' : '合约上未找到对应凭证'
            }
        });
    } catch (err) {
        res.status(500).send({ cuowu: `核验失败: ${err.message}` });
    }
});

/**
 * GET /api/pingzheng/maoding
 * 锚定记录列表
 */
luyou.get('/maoding', jianQuan, (req, res) => {
    res.send({ shuju: duquLiebiao(MAODING_WENJIAN) });
});

/**
 * POST /api/pingzheng/maoding
 * 把存证链的区块哈希锚定到凭证合约（不传 blockIndex 则锚定最新区块）
 */
luyou.post('/maoding', jianQuan, xieQuanXian, async (req, res) => {
    const ti = req.body || {};
    try {
        const { qukuaiLiebiao } = await quZuiChangLian();
        if (qukuaiLiebiao.length === 0) {
            res.status(400).send({ cuowu: '存证链为空，无区块可锚定' });
            return;
        }
        const mubiao = ti.blockIndex === undefined || ti.blockIndex === null
            ? qukuaiLiebiao[qukuaiLiebiao.length - 1]
            : qukuaiLiebiao.find((xiang) => Number(xiang.index) === Number(ti.blockIndex));
        if (!mubiao) {
            res.status(400).send({ cuowu: `存证链上没有高度为 ${ti.blockIndex} 的区块` });
            return;
        }

        const jieguo = await maodingQukuai(mubiao.index, mubiao.hash);
        const jilu = {
            blockIndex: mubiao.index,
            blockHash: mubiao.hash,
            txHash: jieguo.txHash,
            hetongQukuai: jieguo.blockNumber,
            yonghu: req.yonghu.xingming,
            shijian: new Date().toLocaleString('zh-CN', { hour12: false })
        };

        const liebiao = duquLiebiao(MAODING_WENJIAN);
        if (!liebiao.some((xiang) => xiang.blockIndex === jilu.blockIndex)) {
            liebiao.unshift(jilu);
            baocunShuju(MAODING_WENJIAN, liebiao);
        }

        xieShenji(req, '锚定区块哈希', `存证链区块 #${mubiao.index}`, '成功');
        shijianZhongxin.jiluHuoDong('maoding', { blockIndex: mubiao.index, blockHash: mubiao.hash, yonghu: req.yonghu.xingming });

        res.send({ xiaoxi: `存证链区块 #${mubiao.index} 已锚定到凭证合约`, shuju: jilu });
    } catch (err) {
        const chongfu = String(err.message || '').includes('already anchored');
        res.status(chongfu ? 400 : 500).send({
            cuowu: chongfu ? '该区块已经锚定过，无需重复操作' : `锚定失败: ${err.message}`
        });
    }
});

/**
 * GET /api/pingzheng/maoding/:blockIndex
 * 校验某个存证链区块的锚定是否仍然一致（链被篡改则不一致）
 */
luyou.get('/maoding/:blockIndex', jianQuan, async (req, res) => {
    const blockIndex = Number(req.params.blockIndex);
    try {
        const { qukuaiLiebiao } = await quZuiChangLian();
        const qukuai = qukuaiLiebiao.find((xiang) => Number(xiang.index) === blockIndex);
        if (!qukuai) {
            res.status(404).send({ cuowu: `存证链上没有高度为 ${blockIndex} 的区块` });
            return;
        }
        const jieguo = await yanzhengMaoding(blockIndex, qukuai.hash);
        res.send({
            shuju: {
                blockIndex,
                dangqianHash: qukuai.hash,
                maodingHash: jieguo.anchoredHash,
                maodingShijian: jieguo.anchoredTime,
                yizhi: jieguo.matched,
                xiaoxi: jieguo.matched ? '锚定哈希与存证链一致' : (jieguo.anchoredHash === '0x0000000000000000000000000000000000000000000000000000000000000000'
                    ? '该区块尚未锚定'
                    : '锚定哈希与存证链不一致，存证链可能已被篡改')
            }
        });
    } catch (err) {
        res.status(500).send({ cuowu: `校验失败: ${err.message}` });
    }
});

module.exports = luyou;
