const express = require('express');
const { duquLiebiao, baocunShuju, shengchengBianhao } = require('../gongju/cunchu.js');
const { weiShangLianShujuQianming } = require('../gongju/anquan.js');
const { quJiedianByJuese } = require('../peizhi.js');
const { shangLian } = require('../gongju/lianKehu.js');
const shijianZhongxin = require('../gongju/shijian.js');
const { jianQuan, xieQuanXian, jueseXianZhi, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();
const WENJIAN = 'pici.json';

/**
 * GET /api/pici?suyuanMa=
 * 批次档案列表
 */
luyou.get('/', jianQuan, (req, res) => {
    const suyuanMa = String(req.query.suyuanMa || '').trim();
    let shuju = duquLiebiao(WENJIAN);
    if (suyuanMa) {
        shuju = shuju.filter((xiang) => xiang.suyuanMa.includes(suyuanMa));
    }
    res.send({ zongshu: shuju.length, shuju });
});

/**
 * GET /api/pici/:suyuanMa
 */
luyou.get('/:suyuanMa', jianQuan, (req, res) => {
    const pici = duquLiebiao(WENJIAN).find((xiang) => xiang.suyuanMa === req.params.suyuanMa);
    if (!pici) {
        res.status(404).send({ cuowu: `批次 ${req.params.suyuanMa} 不存在` });
        return;
    }
    res.send({ shuju: pici });
});

/**
 * POST /api/pici
 * 批次建档（仅海外供应商），同步把「商品建档」事件写入存证链
 */
luyou.post('/', jianQuan, xieQuanXian, jueseXianZhi('gongyingshang'), async (req, res) => {
    const ti = req.body || {};
    const shangpinMingcheng = String(ti.shangpinMingcheng || '').trim();
    if (!shangpinMingcheng) {
        res.status(400).send({ cuowu: '商品名称为必填项' });
        return;
    }

    const liebiao = duquLiebiao(WENJIAN);
    const suyuanMa = String(ti.suyuanMa || '').trim() || shengchengBianhao('FTP');
    if (liebiao.some((xiang) => xiang.suyuanMa === suyuanMa)) {
        res.status(400).send({ cuowu: `溯源码 ${suyuanMa} 已存在，请更换` });
        return;
    }

    const jiedian = quJiedianByJuese('gongyingshang');
    const pici = {
        suyuanMa,
        shangpinMingcheng,
        pinpai: String(ti.pinpai || '').trim(),
        guige: String(ti.guige || '').trim(),
        yuanchandi: String(ti.yuanchandi || '澳大利亚').trim(),
        shengchanRiqi: String(ti.shengchanRiqi || '').trim(),
        baozhiqi: String(ti.baozhiqi || '').trim(),
        gongyingshang: String(ti.gongyingshang || jiedian.morenDidian).trim(),
        huohao: String(ti.huohao || '').trim(),
        beizhu: String(ti.beizhu || '').trim(),
        jianDangRen: req.yonghu.xingming,
        chuangjianShijian: new Date().toLocaleString('zh-CN', { hour12: false }),
        zhuangtai: '已建档'
    };

    let shangLianJieguo = null;
    if (ti.shangLian !== false) {
        try {
            const shuju = {
                suyuanMa,
                shangpinMingcheng,
                huanjie: 'shangpin_dengji',
                caozuoJuese: 'gongyingshang',
                caozuoRen: req.yonghu.xingming,
                didian: jiedian.morenDidian
            };
            const qianming = weiShangLianShujuQianming(shuju, req.yonghu.zhanghao);
            shuju.qianming = qianming.qianmingZhi;
            const qukuai = await shangLian(jiedian, shuju);
            shangLianJieguo = { success: true, index: qukuai.index, hash: qukuai.hash, jiedian: jiedian.juese };
            pici.zhuangtai = '已上链';
            pici.shangLianHash = qukuai.hash;
        } catch (err) {
            shangLianJieguo = { success: false, cuowu: err.message };
            pici.zhuangtai = '仅本地建档';
        }
    }

    liebiao.unshift(pici);
    baocunShuju(WENJIAN, liebiao);

    xieShenji(req, '批次建档', suyuanMa, shangLianJieguo && shangLianJieguo.success ? '成功并上链' : '仅本地保存');
    shijianZhongxin.jiluHuoDong('pici', { suyuanMa, shangpinMingcheng, yonghu: req.yonghu.xingming });

    res.send({
        xiaoxi: shangLianJieguo && shangLianJieguo.success ? '批次建档成功并已上链' : '批次已建档',
        shuju: pici,
        shangLian: shangLianJieguo
    });
});

/**
 * PUT /api/pici/:suyuanMa
 * 修改本地档案（链上记录不可改）
 */
luyou.put('/:suyuanMa', jianQuan, xieQuanXian, jueseXianZhi('gongyingshang'), (req, res) => {
    const liebiao = duquLiebiao(WENJIAN);
    const suoyin = liebiao.findIndex((xiang) => xiang.suyuanMa === req.params.suyuanMa);
    if (suoyin === -1) {
        res.status(404).send({ cuowu: `批次 ${req.params.suyuanMa} 不存在` });
        return;
    }
    const keXiugai = ['shangpinMingcheng', 'pinpai', 'guige', 'yuanchandi', 'shengchanRiqi', 'baozhiqi', 'gongyingshang', 'huohao', 'beizhu'];
    const ti = req.body || {};
    keXiugai.forEach((ziduan) => {
        if (ti[ziduan] !== undefined) {
            liebiao[suoyin][ziduan] = String(ti[ziduan]).trim();
        }
    });
    liebiao[suoyin].gengxinShijian = new Date().toLocaleString('zh-CN', { hour12: false });
    baocunShuju(WENJIAN, liebiao);
    xieShenji(req, '修改批次档案', req.params.suyuanMa, '成功');
    res.send({ xiaoxi: '批次档案已更新（链上记录保持不变）', shuju: liebiao[suoyin] });
});

/**
 * DELETE /api/pici/:suyuanMa
 */
luyou.delete('/:suyuanMa', jianQuan, xieQuanXian, jueseXianZhi('gongyingshang'), (req, res) => {
    const liebiao = duquLiebiao(WENJIAN);
    const shengyu = liebiao.filter((xiang) => xiang.suyuanMa !== req.params.suyuanMa);
    if (shengyu.length === liebiao.length) {
        res.status(404).send({ cuowu: `批次 ${req.params.suyuanMa} 不存在` });
        return;
    }
    baocunShuju(WENJIAN, shengyu);
    xieShenji(req, '删除批次档案', req.params.suyuanMa, '成功');
    res.send({ xiaoxi: '本地档案已删除（链上存证不可删除，仍可溯源查询）' });
});

module.exports = luyou;
