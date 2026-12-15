const express = require('express');
const { duquLiebiao } = require('../gongju/cunchu.js');
const { weiShangLianShujuQianming, yanzhengShangLianShuju } = require('../gongju/anquan.js');
const {
    jiedianPeizhi,
    quJiedianByJuese,
    quHuanjieMingcheng,
    quJueseMingcheng
} = require('../peizhi.js');
const {
    shangLian,
    quSuyuanShijianzhou,
    quSuyuanHuiZong,
    quJiaoyanXiangqing
} = require('../gongju/lianKehu.js');
const shijianZhongxin = require('../gongju/shijian.js');
const { jianQuan, xieQuanXian, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();

/**
 * GET /api/suyuan/huizong
 * 全部溯源码汇总（批次下拉、首页列表）
 */
luyou.get('/huizong', jianQuan, async (req, res) => {
    try {
        const huiZong = await quSuyuanHuiZong();
        res.send({
            ...huiZong,
            liebiao: huiZong.liebiao.map((xiang) => ({
                ...xiang,
                huanjieMingcheng: xiang.huanjieLiebiao.map((huanjie) => quHuanjieMingcheng(huanjie))
            }))
        });
    } catch (err) {
        res.status(500).send({ cuowu: `读取链上汇总失败: ${err.message}` });
    }
});

/**
 * POST /api/suyuan/shijian
 * 提交流转事件：角色取自登录账号，后端签名后路由到该角色所属节点出块
 */
luyou.post('/shijian', jianQuan, xieQuanXian, async (req, res) => {
    const ti = req.body || {};
    const suyuanMa = String(ti.suyuanMa || '').trim();
    const huanjie = String(ti.huanjie || '').trim();
    const juese = req.yonghu.juese; // 角色强制取登录账号，杜绝冒充他人

    if (!suyuanMa || !huanjie) {
        res.status(400).send({ cuowu: '溯源码与流转环节为必填项' });
        return;
    }

    const mubiaoJiedian = quJiedianByJuese(juese);
    if (!mubiaoJiedian) {
        res.status(400).send({ cuowu: `当前角色 ${juese} 没有对应的链节点` });
        return;
    }

    if (!mubiaoJiedian.yunxuHuanjie.includes(huanjie)) {
        res.status(400).send({
            cuowu: `${mubiaoJiedian.mingcheng} 不允许写入环节「${quHuanjieMingcheng(huanjie)}」`
        });
        return;
    }

    let shangpinMingcheng = String(ti.shangpinMingcheng || '').trim();
    if (!shangpinMingcheng) {
        const pici = duquLiebiao('pici.json').find((xiang) => xiang.suyuanMa === suyuanMa);
        shangpinMingcheng = pici ? pici.shangpinMingcheng : '';
    }

    const shangLianShuju = {
        suyuanMa,
        shangpinMingcheng,
        huanjie,
        caozuoJuese: juese,
        caozuoRen: req.yonghu.xingming,
        didian: String(ti.didian || '').trim() || mubiaoJiedian.morenDidian
    };
    const beizhu = String(ti.beizhu || '').trim();
    if (beizhu) {
        shangLianShuju.beizhu = beizhu;
    }

    const qianming = weiShangLianShujuQianming(shangLianShuju, req.yonghu.zhanghao);
    shangLianShuju.qianming = qianming.qianmingZhi;

    try {
        const xinQukuai = await shangLian(mubiaoJiedian, shangLianShuju);
        console.log('+-+-+-+-+-+-+-+-+', `[${juese}] 流转事件已上链，区块 #${xinQukuai.index}`);

        xieShenji(req, '流转事件上链', `${suyuanMa} · ${quHuanjieMingcheng(huanjie)}`, `成功（区块 #${xinQukuai.index}）`);
        shijianZhongxin.jiluHuoDong('shijian', {
            suyuanMa,
            huanjie,
            huanjieMingcheng: quHuanjieMingcheng(huanjie),
            juese,
            jueseMingcheng: quJueseMingcheng(juese),
            yonghu: req.yonghu.xingming,
            qukuaiIndex: xinQukuai.index,
            hash: xinQukuai.hash
        });

        res.send({
            xiaoxi: '流转事件已上链',
            jiedian: juese,
            jiedianMingcheng: mubiaoJiedian.mingcheng,
            huanjieMingcheng: quHuanjieMingcheng(huanjie),
            qukuai: xinQukuai,
            qianming: shangLianShuju.qianming
        });
    } catch (err) {
        xieShenji(req, '流转事件上链', `${suyuanMa} · ${quHuanjieMingcheng(huanjie)}`, `失败：${err.message}`);
        res.status(500).send({ cuowu: `上链失败: ${err.message}，请确认对应链节点已启动` });
    }
});

/**
 * GET /api/suyuan/:suyuanMa
 * 溯源详情：时间轴（含签名校验）+ 批次档案 + 单证 + 凭证 + 链完整性
 */
luyou.get('/:suyuanMa', jianQuan, async (req, res) => {
    const suyuanMa = String(req.params.suyuanMa || '').trim();
    try {
        const { laiyuanJuese, shijianzhou, zongQukuai } = await quSuyuanShijianzhou(suyuanMa);
        const pici = duquLiebiao('pici.json').find((xiang) => xiang.suyuanMa === suyuanMa) || null;
        const danzheng = duquLiebiao('danzheng.json').filter((xiang) => xiang.suyuanMa === suyuanMa);
        const pingzheng = duquLiebiao('pingzheng.json').filter((xiang) => xiang.suyuanMa === suyuanMa);

        let lianJiaoyan = { valid: false, blockCount: 0, xiaoxi: '节点不可用' };
        try {
            const jiedian = quJiedianByJuese(laiyuanJuese) || jiedianPeizhi[0];
            const jiaoyan = await quJiaoyanXiangqing(jiedian);
            lianJiaoyan = {
                valid: jiaoyan.valid,
                blockCount: jiaoyan.blockCount,
                xiaoxi: jiaoyan.valid ? '链完整性校验通过' : '链完整性校验异常'
            };
        } catch (err) {
            lianJiaoyan.xiaoxi = `链校验失败: ${err.message}`;
        }

        // 逐条校验事件签名，让「谁签的、有没有被改」在页面上可见
        const shijianzhouDaiQianming = shijianzhou.map((shijian) => {
            const jiaoyan = yanzhengShangLianShuju(shijian.yuanshiShuju);
            return { ...shijian, qianmingYouxiao: jiaoyan.valid, qianmingYuanyin: jiaoyan.yuanyin };
        });

        res.send({
            suyuanMa,
            shangpinMingcheng: shijianzhou.length ? shijianzhou[0].shangpinMingcheng : (pici ? pici.shangpinMingcheng : ''),
            laiyuanJuese,
            zongQukuai,
            lianJiaoyan,
            pici,
            danzheng,
            pingzheng,
            shijianzhou: shijianzhouDaiQianming
        });
    } catch (err) {
        res.status(500).send({ cuowu: `溯源查询失败: ${err.message}` });
    }
});

module.exports = luyou;
