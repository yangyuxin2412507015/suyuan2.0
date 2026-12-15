const express = require('express');
const { duquLiebiao } = require('../gongju/cunchu.js');
const { quQuanbuJiedianZhuangtai, quSuyuanShijianzhou } = require('../gongju/lianKehu.js');
const { hetongXinxi } = require('../gongju/hetongKehu.js');
const { quHuanjieMingcheng, quJueseMingcheng } = require('../peizhi.js');
const shijianZhongxin = require('../gongju/shijian.js');
const { jianQuan } = require('../zhongjian/auth.js');

const luyou = express.Router();

/**
 * 按日期统计事件数量，生成近 N 天趋势
 */
function qushiTongji(shijianzhou, tianShu = 7) {
    const diTu = new Map();
    const jintian = new Date();
    for (let i = tianShu - 1; i >= 0; i--) {
        const ri = new Date(jintian.getTime() - i * 86400000);
        const biaoqian = `${ri.getMonth() + 1}/${ri.getDate()}`;
        diTu.set(biaoqian, 0);
    }
    shijianzhou.forEach((xiang) => {
        const ri = new Date(xiang.timestamp);
        const biaoqian = `${ri.getMonth() + 1}/${ri.getDate()}`;
        if (diTu.has(biaoqian)) {
            diTu.set(biaoqian, diTu.get(biaoqian) + 1);
        }
    });
    return Array.from(diTu.entries()).map(([riqi, shu]) => ({ riqi, shu }));
}

/**
 * GET /api/tongji/gaikuang
 * 首页大盘：KPI、环节分布、角色分布、趋势、节点与合约概况
 */
luyou.get('/gaikuang', jianQuan, async (req, res) => {
    try {
        const [zhuangtai, { shijianzhou, zongQukuai }, hetong] = await Promise.all([
            quQuanbuJiedianZhuangtai(),
            quSuyuanShijianzhou(''),
            hetongXinxi()
        ]);

        const pici = duquLiebiao('pici.json');
        const danzheng = duquLiebiao('danzheng.json');
        const pingzheng = duquLiebiao('pingzheng.json');

        // 环节分布
        const huanjieDiTu = new Map();
        const jueseDiTu = new Map();
        shijianzhou.forEach((xiang) => {
            huanjieDiTu.set(xiang.huanjie, (huanjieDiTu.get(xiang.huanjie) || 0) + 1);
            if (xiang.juese) {
                jueseDiTu.set(xiang.juese, (jueseDiTu.get(xiang.juese) || 0) + 1);
            }
        });

        const suyuanMaSet = new Set(shijianzhou.map((xiang) => xiang.suyuanMa).filter(Boolean));

        res.send({
            kpi: {
                zaixianJiedian: zhuangtai.zaixianShu,
                jiedianZongshu: zhuangtai.zongshu,
                zuiGaoKuaiGao: zhuangtai.zongKuaiGao,
                quanwangYizhi: zhuangtai.quanwangYizhi,
                lianShangShijian: shijianzhou.length,
                zongQukuai,
                suyuanPici: suyuanMaSet.size,
                piciShu: pici.length,
                danzhengShu: danzheng.length,
                pingzhengShu: pingzheng.length,
                shenjiShu: shijianZhongxin.shenji.length
            },
            huanjieFenbu: Array.from(huanjieDiTu.entries())
                .map(([huanjie, shu]) => ({ huanjie, mingcheng: quHuanjieMingcheng(huanjie), shu }))
                .sort((a, b) => b.shu - a.shu),
            jueseFenbu: Array.from(jueseDiTu.entries())
                .map(([juese, shu]) => ({ juese, mingcheng: quJueseMingcheng(juese), shu }))
                .sort((a, b) => b.shu - a.shu),
            qushi: qushiTongji(shijianzhou, 7),
            jiedian: zhuangtai.jiedian,
            hetong
        });
    } catch (err) {
        res.status(500).send({ cuowu: `读取统计失败: ${err.message}` });
    }
});

module.exports = luyou;
