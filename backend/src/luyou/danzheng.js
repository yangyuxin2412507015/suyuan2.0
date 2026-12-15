const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const {
    duquLiebiao,
    baocunShuju,
    shengchengBianhao,
    SHANGCHUAN_MULU,
    querenMuluCunzai
} = require('../gongju/cunchu.js');
const {
    qianmingDanzheng,
    yanzhengDanzhengQianming,
    weiShangLianShujuQianming,
    wenjianZhaiyao
} = require('../gongju/anquan.js');
const { quJiedianByJuese, jiedianPeizhi, danzhengLeixing, quJueseMingcheng } = require('../peizhi.js');
const { shangLian, quZuiChangLian } = require('../gongju/lianKehu.js');
const shijianZhongxin = require('../gongju/shijian.js');
const { jianQuan, jianQuanLingHuo, xieQuanXian, xieShenji } = require('../zhongjian/auth.js');

const luyou = express.Router();
const WENJIAN = 'danzheng.json';

querenMuluCunzai(SHANGCHUAN_MULU);

const cunchuQi = multer.diskStorage({
    destination: (req, file, huiDiao) => {
        querenMuluCunzai(SHANGCHUAN_MULU);
        huiDiao(null, SHANGCHUAN_MULU);
    },
    filename: (req, file, huiDiao) => {
        // multer 按 latin1 解析文件名，这里转回 utf8，中文名不乱码
        const yuanshiMing = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const anquanMing = yuanshiMing.replace(/[\\/:*?"<>|]/g, '_');
        huiDiao(null, `${Date.now()}-${anquanMing}`);
    }
});

const shangchuan = multer({
    storage: cunchuQi,
    limits: { fileSize: 20 * 1024 * 1024 }
});

/**
 * 把单证记录提交上链（指纹随数据一起签名）
 */
async function danzhengShangLian(jilu) {
    const jiedian = quJiedianByJuese(jilu.juese) || jiedianPeizhi[1];
    const shuju = {
        suyuanMa: jilu.suyuanMa,
        shangpinMingcheng: jilu.shangpinMingcheng || '',
        huanjie: 'danzheng_cunzheng',
        caozuoJuese: jilu.juese,
        caozuoRen: jilu.caozuoRen || '',
        didian: jilu.didian,
        danzhengBianhao: jilu.danzhengBianhao,
        danzhengHash: jilu.danzhengHash
    };
    shuju.qianming = weiShangLianShujuQianming(shuju, jilu.juese).qianmingZhi;
    const qukuai = await shangLian(jiedian, shuju);
    return {
        index: qukuai.index,
        hash: qukuai.hash,
        jiedian: jiedian.juese,
        shijian: new Date().toLocaleString('zh-CN', { hour12: false })
    };
}

/**
 * GET /api/danzheng/leixing
 */
luyou.get('/leixing', jianQuan, (req, res) => {
    res.send({ shuju: Object.entries(danzhengLeixing).map(([bianma, mingcheng]) => ({ bianma, mingcheng })) });
});

/**
 * GET /api/danzheng?suyuanMa=
 */
luyou.get('/', jianQuan, (req, res) => {
    const suyuanMa = String(req.query.suyuanMa || '').trim();
    let shuju = duquLiebiao(WENJIAN);
    if (suyuanMa) {
        shuju = shuju.filter((xiang) => xiang.suyuanMa === suyuanMa);
    }
    res.send({
        zongshu: shuju.length,
        shuju: shuju.map((xiang) => ({
            ...xiang,
            danzhengLeixingMingcheng: danzhengLeixing[xiang.danzhengLeixing] || xiang.danzhengLeixing,
            jueseMingcheng: quJueseMingcheng(xiang.juese)
        }))
    });
});

/**
 * POST /api/danzheng/shangchuan
 * 上传单证原件：落盘 → SHA-256 指纹 → 签名 → 指纹上链 → 记录入库
 */
luyou.post('/shangchuan', jianQuan, xieQuanXian, shangchuan.single('wenjian'), async (req, res) => {
    if (!req.file) {
        res.status(400).send({ cuowu: '请选择要上传的单证文件（字段名 wenjian）' });
        return;
    }
    const ti = req.body || {};
    const suyuanMa = String(ti.suyuanMa || '').trim();
    if (!suyuanMa) {
        fs.unlinkSync(req.file.path);
        res.status(400).send({ cuowu: '溯源码为必填项，单证需关联批次才能上链存证' });
        return;
    }

    const juese = req.yonghu.juese;
    const jiedian = quJiedianByJuese(juese);
    if (!jiedian) {
        fs.unlinkSync(req.file.path);
        res.status(403).send({ cuowu: '当前账号角色没有对应的链节点，无法存证' });
        return;
    }

    const pici = duquLiebiao('pici.json').find((xiang) => xiang.suyuanMa === suyuanMa);
    const danzhengHash = wenjianZhaiyao(req.file.path);
    const yuanshiMing = Buffer.from(req.file.originalname, 'latin1').toString('utf8');

    const jilu = {
        id: shengchengBianhao('DZ'),
        danzhengBianhao: '',
        suyuanMa,
        shangpinMingcheng: pici ? pici.shangpinMingcheng : String(ti.shangpinMingcheng || ''),
        danzhengLeixing: String(ti.danzhengLeixing || 'qita'),
        danzhengMingcheng: String(ti.danzhengMingcheng || yuanshiMing),
        juese,
        caozuoRen: req.yonghu.xingming,
        didian: String(ti.didian || jiedian.morenDidian),
        yuanshiMing,
        wenjianMing: req.file.filename,
        wenjianDaxiao: req.file.size,
        danzhengHash,
        qianming: qianmingDanzheng({ suyuanMa, wenjianMing: req.file.filename, danzhengHash }, juese),
        chuangjianShijian: new Date().toLocaleString('zh-CN', { hour12: false }),
        shangLian: null
    };
    jilu.danzhengBianhao = jilu.id;

    try {
        jilu.shangLian = await danzhengShangLian(jilu);
    } catch (err) {
        jilu.shangLian = { cuowu: `上链失败: ${err.message}` };
    }

    const liebiao = duquLiebiao(WENJIAN);
    liebiao.unshift(jilu);
    baocunShuju(WENJIAN, liebiao);

    const chenggong = Boolean(jilu.shangLian && jilu.shangLian.hash);
    xieShenji(req, '单证上传存证', `${suyuanMa} · ${jilu.danzhengMingcheng}`, chenggong ? `成功（区块 #${jilu.shangLian.index}）` : '仅本地保存');
    shijianZhongxin.jiluHuoDong('danzheng', {
        suyuanMa,
        danzhengBianhao: jilu.danzhengBianhao,
        danzhengMingcheng: jilu.danzhengMingcheng,
        yonghu: req.yonghu.xingming,
        shangLian: chenggong
    });

    res.send({
        xiaoxi: chenggong ? '单证已上传并完成上链存证' : '单证已上传，但上链未成功，可稍后补上链',
        shuju: jilu
    });
});

/**
 * POST /api/danzheng/heyan
 * 上传原件与链上指纹比对验真
 */
luyou.post('/heyan', jianQuan, shangchuan.single('wenjian'), async (req, res) => {
    if (!req.file) {
        res.status(400).send({ cuowu: '请选择要核验的单证文件（字段名 wenjian）' });
        return;
    }
    const suyuanMa = String((req.body || {}).suyuanMa || '').trim();
    const dangqianHash = wenjianZhaiyao(req.file.path);
    const yuanshiMing = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    fs.unlink(req.file.path, () => {}); // 核验用临时文件不长期保留

    try {
        const { qukuaiLiebiao, laiyuanJuese } = await quZuiChangLian();
        const pipei = qukuaiLiebiao.find((xiang) => {
            const shuju = xiang.data && typeof xiang.data === 'object' ? xiang.data : {};
            if (shuju.danzhengHash !== dangqianHash) {
                return false;
            }
            return suyuanMa ? shuju.suyuanMa === suyuanMa : true;
        });

        // 顺带核对本地记录，确认链上与链下指向同一份原件
        const bendi = duquLiebiao(WENJIAN).find((xiang) => xiang.danzhengHash === dangqianHash
            && (suyuanMa ? xiang.suyuanMa === suyuanMa : true));

        if (pipei) {
            res.send({
                shuju: {
                    yizhi: true,
                    dangqianHash,
                    lianShangHash: pipei.data.danzhengHash,
                    suyuanMa: pipei.data.suyuanMa || suyuanMa,
                    danzhengBianhao: pipei.data.danzhengBianhao || (bendi ? bendi.danzhengBianhao : ''),
                    danzhengMingcheng: bendi ? bendi.danzhengMingcheng : '',
                    qukuaiIndex: pipei.index,
                    qukuaiHash: pipei.hash,
                    laiyuanJuese,
                    xiaoxi: '原件指纹与链上存证一致，文件未被篡改'
                }
            });
            return;
        }

        res.send({
            shuju: {
                yizhi: false,
                dangqianHash,
                lianShangHash: '',
                suyuanMa,
                danzhengBianhao: '',
                danzhengMingcheng: '',
                qukuaiIndex: null,
                qukuaiHash: '',
                laiyuanJuese,
                xiaoxi: suyuanMa
                    ? `链上未找到该批次下指纹为 ${dangqianHash.slice(0, 12)}... 的存证记录`
                    : '全链未找到与该文件指纹一致的存证记录'
            }
        });
    } catch (err) {
        res.status(500).send({ cuowu: `核验失败: ${err.message}，请确认链节点是否已启动` });
    }
});

/**
 * POST /api/danzheng/shanglian/:bianhao
 * 补上链
 */
luyou.post('/shanglian/:bianhao', jianQuan, xieQuanXian, async (req, res) => {
    const liebiao = duquLiebiao(WENJIAN);
    const jilu = liebiao.find((xiang) => xiang.danzhengBianhao === req.params.bianhao || xiang.id === req.params.bianhao);
    if (!jilu) {
        res.status(404).send({ cuowu: `单证 ${req.params.bianhao} 不存在` });
        return;
    }
    if (jilu.shangLian && jilu.shangLian.hash) {
        res.send({ xiaoxi: '该单证已完成上链，无需重复操作', shuju: jilu });
        return;
    }
    try {
        jilu.shangLian = await danzhengShangLian(jilu);
        baocunShuju(WENJIAN, liebiao);
        xieShenji(req, '单证补上链', jilu.danzhengBianhao, `成功（区块 #${jilu.shangLian.index}）`);
        res.send({ xiaoxi: '单证补上链成功', shuju: jilu });
    } catch (err) {
        res.status(500).send({ cuowu: `上链失败: ${err.message}` });
    }
});

/**
 * GET /api/danzheng/yanzheng/:bianhao
 * 校验本地原件是否被篡改（重算指纹 + 验签）
 */
luyou.get('/yanzheng/:bianhao', jianQuan, (req, res) => {
    const jilu = duquLiebiao(WENJIAN).find((xiang) => xiang.danzhengBianhao === req.params.bianhao || xiang.id === req.params.bianhao);
    if (!jilu) {
        res.status(404).send({ cuowu: `单证 ${req.params.bianhao} 不存在` });
        return;
    }
    const wenjianLujing = path.join(SHANGCHUAN_MULU, jilu.wenjianMing);
    if (!fs.existsSync(wenjianLujing)) {
        res.send({ shuju: { cunzai: false, yizhi: false, xiaoxi: '原件文件丢失，无法核验' } });
        return;
    }
    const dangqianHash = wenjianZhaiyao(wenjianLujing);
    const qianmingJieguo = yanzhengDanzhengQianming({
        suyuanMa: jilu.suyuanMa,
        wenjianMing: jilu.wenjianMing,
        danzhengHash: dangqianHash
    }, jilu.qianming);

    res.send({
        shuju: {
            cunzai: true,
            yizhi: dangqianHash === jilu.danzhengHash && qianmingJieguo.valid,
            dangqianHash,
            lianShangHash: jilu.danzhengHash,
            qianmingYouxiao: qianmingJieguo.valid,
            xiaoxi: dangqianHash === jilu.danzhengHash ? qianmingJieguo.yuanyin : '文件指纹与存证不一致，原件可能已被篡改',
            shangLian: jilu.shangLian
        }
    });
});

/**
 * GET /api/danzheng/xiazai/:bianhao?token=
 * 下载单证原件（浏览器直接打开，支持用查询参数带令牌）
 */
luyou.get('/xiazai/:bianhao', jianQuanLingHuo, (req, res) => {
    const jilu = duquLiebiao(WENJIAN).find((xiang) => xiang.danzhengBianhao === req.params.bianhao || xiang.id === req.params.bianhao);
    if (!jilu) {
        res.status(404).send({ cuowu: `单证 ${req.params.bianhao} 不存在` });
        return;
    }
    const wenjianLujing = path.join(SHANGCHUAN_MULU, jilu.wenjianMing);
    if (!fs.existsSync(wenjianLujing)) {
        res.status(404).send({ cuowu: '原件文件不存在' });
        return;
    }
    res.download(wenjianLujing, jilu.yuanshiMing);
});

module.exports = luyou;
