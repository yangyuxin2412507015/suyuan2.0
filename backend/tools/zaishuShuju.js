/**
 * 演示数据灌入工具：npm run shuju
 * 前提：三个链节点、合约链（已部署）、业务后端均已启动
 * 幂等：已有的环节不会重复写入，只补齐缺失的单证、凭证与锚定
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const JICHU = process.env.BACKEND_URL || 'http://127.0.0.1:4100';

async function qingqiu(lujing, xuanxiang = {}, token = '') {
    const headers = { ...(xuanxiang.headers || {}) };
    // FormData 由浏览器/运行时自动带边界，不能手动设 Content-Type
    const shiFormData = typeof FormData !== 'undefined' && xuanxiang.body instanceof FormData;
    if (!shiFormData) {
        headers['Content-Type'] = 'application/json';
    }
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    const xiangying = await fetch(`${JICHU}${lujing}`, { ...xuanxiang, headers });
    const wenben = await xiangying.text();
    let shuju = null;
    if (wenben) {
        try {
            shuju = JSON.parse(wenben);
        } catch (err) {
            shuju = { raw: wenben };
        }
    }
    if (!xiangying.ok) {
        throw new Error((shuju && shuju.cuowu) || `HTTP ${xiangying.status}`);
    }
    return shuju;
}

async function denglu(zhanghao) {
    const jieguo = await qingqiu('/api/auth/denglu', {
        method: 'POST',
        body: JSON.stringify({ zhanghao, mima: '123456' })
    });
    return jieguo.token;
}

function biaoti(wenben) {
    console.log(`\n========== ${wenben} ==========`);
}

async function zhixing() {
    const suyuanMa = process.env.SUYUAN_MA || 'FTP-2026-0001';

    biaoti('1. 登录四个角色');
    const token = {
        gongyingshang: await denglu('gongyingshang'),
        wuliu: await denglu('wuliu'),
        haiguan: await denglu('haiguan'),
        jianguan: await denglu('jianguan')
    };
    console.log('四个角色登录成功');

    // 先看链上是否已有该批次，决定要补哪些内容
    const xiangqing = await qingqiu(`/api/suyuan/${encodeURIComponent(suyuanMa)}`, {}, token.jianguan)
        .catch(() => null);
    const yiyouShijian = xiangqing && xiangqing.shijianzhou ? xiangqing.shijianzhou.length : 0;
    console.log(`链上已有事件：${yiyouShijian} 笔`);

    if (yiyouShijian === 0) {
        biaoti('2. 批次建档（海外供应商）');
        const jieguo = await qingqiu('/api/pici', {
            method: 'POST',
            body: JSON.stringify({
                suyuanMa,
                shangpinMingcheng: '澳洲进口成人奶粉',
                pinpai: 'OzCare 澳可瑞',
                guige: '900g/罐',
                yuanchandi: '澳大利亚',
                shengchanRiqi: '2026-09-15',
                baozhiqi: '24 个月',
                gongyingshang: '澳大利亚墨尔本工厂',
                huohao: 'OZ-2026-0915',
                beizhu: '首批跨境保税备货'
            })
        }, token.gongyingshang);
        console.log(jieguo.xiaoxi, jieguo.shangLian ? `区块 #${jieguo.shangLian.index}` : '');

        biaoti('3. 六个流转环节上链');
        const shijianLiebiao = [
            { juese: 'gongyingshang', huanjie: 'chuchang_beian', didian: '澳大利亚墨尔本工厂', beizhu: '完成出厂检验与备案' },
            { juese: 'gongyingshang', huanjie: 'haiwai_fahuo', didian: '墨尔本港', beizhu: '整柜离港，柜号 MSKU1234567' },
            { juese: 'wuliu', huanjie: 'haiyun_yunshu', didian: '南太平洋航线', beizhu: '海运在途，预计 12 天抵港' },
            { juese: 'wuliu', huanjie: 'baoshui_ruku', didian: '海口自贸港保税仓库', beizhu: '入库完成，库位 A-03-11' },
            { juese: 'haiguan', huanjie: 'baoguan_heyan', didian: '海口综合保税区查验场', beizhu: '报关单证齐全，核验通过' },
            { juese: 'haiguan', huanjie: 'haiguan_fangxing', didian: '海口综合保税区查验场', beizhu: '查验放行，准予出区' }
        ];
        for (const shijian of shijianLiebiao) {
            const jieguo = await qingqiu('/api/suyuan/shijian', {
                method: 'POST',
                body: JSON.stringify({ suyuanMa, ...shijian })
            }, token[shijian.juese]);
            console.log(`${jieguo.jiedianMingcheng} · ${jieguo.huanjieMingcheng} -> 区块 #${jieguo.qukuai.index}`);
        }
    } else {
        console.log('批次与流转环节已存在，跳过写入');
    }

    const yiyouDanzheng = xiangqing && xiangqing.danzheng ? xiangqing.danzheng.length : 0;
    if (yiyouDanzheng === 0) {
        biaoti('4. 单证上传存证（海关）');
        const linshiWenjian = path.join(os.tmpdir(), `yuandizheng-${Date.now()}.txt`);
        fs.writeFileSync(linshiWenjian, [
            'CERTIFICATE OF ORIGIN',
            '',
            'Certificate No.: CO-AU-2026-0001',
            'Exporter: Melbourne Dairy Factory Pty Ltd',
            'Consignee: Hainan Free Trade Port Cross-border E-commerce Co., Ltd.',
            'Product: Adult Milk Powder (900g/can)',
            'Origin: Australia',
            `Trace Code: ${suyuanMa}`,
            'Issue Date: 2026-09-20',
            ''
        ].join('\n'), 'utf8');

        const biaodan = new FormData();
        biaodan.append('wenjian', new Blob([fs.readFileSync(linshiWenjian)]), '原产地证明-澳洲奶粉.txt');
        biaodan.append('suyuanMa', suyuanMa);
        biaodan.append('danzhengLeixing', 'yuandiZheng');
        biaodan.append('danzhengMingcheng', '原产地证明（澳洲进口奶粉）');
        const shangchuan = await qingqiu('/api/danzheng/shangchuan', { method: 'POST', body: biaodan }, token.haiguan);
        console.log(shangchuan.xiaoxi, shangchuan.shuju.shangLian ? `区块 #${shangchuan.shuju.shangLian.index}` : '');
        fs.unlinkSync(linshiWenjian);
    } else {
        console.log(`单证已存在（${yiyouDanzheng} 份），跳过上传`);
    }

    biaoti('5. 签发链上凭证（海关）');
    const yiyouPingzheng = xiangqing && xiangqing.pingzheng ? xiangqing.pingzheng.length : 0;
    try {
        // 合约链重启后旧凭证记录会失效：先到合约上核验，不存在就清理本地记录再重签
        const yanzheng = await qingqiu(`/api/pingzheng/yanzheng?suyuanMa=${encodeURIComponent(suyuanMa)}`, {}, token.haiguan)
            .catch(() => null);
        const yiyouXiao = yanzheng && yanzheng.shuju && yanzheng.shuju.cunzai;

        if (yiyouXiao) {
            console.log('凭证已在合约上核验通过，跳过签发');
        } else {
            if (yiyouPingzheng > 0) {
                const qingkong = await qingqiu(`/api/pingzheng/${encodeURIComponent(suyuanMa)}`, { method: 'DELETE' }, token.haiguan);
                console.log(`清理失效凭证记录 ${qingkong.shanchu} 条`);
            }
            const jieguo = await qingqiu('/api/pingzheng/qianfa', {
                method: 'POST',
                body: JSON.stringify({ suyuanMa })
            }, token.haiguan);
            console.log(`${jieguo.xiaoxi}，凭证 #${jieguo.shuju.id}，交易 ${jieguo.shuju.txHash.slice(0, 18)}…`);
        }
    } catch (err) {
        console.log('签发失败（合约链可能未启动）：', err.message);
    }

    biaoti('6. 锚定存证链最新区块（海关）');
    try {
        // 同样先核验：合约链重置后旧锚定失效，需要清空本地记录再重新锚定
        const maodingLiebiao = await qingqiu('/api/pingzheng/maoding', {}, token.haiguan).catch(() => null);
        const zuixin = maodingLiebiao && maodingLiebiao.shuju && maodingLiebiao.shuju[0];
        let xuyaoChongxin = true;
        if (zuixin) {
            const jiaoYan = await qingqiu(`/api/pingzheng/maoding/${zuixin.blockIndex}`, {}, token.haiguan).catch(() => null);
            xuyaoChongxin = !(jiaoYan && jiaoYan.shuju && jiaoYan.shuju.yizhi);
        }
        if (!xuyaoChongxin) {
            console.log('锚定记录已在合约上核验通过，跳过锚定');
        } else {
            if (zuixin) {
                const qingkong = await qingqiu('/api/pingzheng/maoding/qingkong', { method: 'DELETE' }, token.haiguan);
                console.log(`清理失效锚定记录 ${qingkong.shanchu} 条`);
            }
            const jieguo = await qingqiu('/api/pingzheng/maoding', { method: 'POST', body: JSON.stringify({}) }, token.haiguan);
            console.log(jieguo.xiaoxi);
        }
    } catch (err) {
        console.log('锚定跳过：', err.message);
    }

    biaoti('7. 汇总');
    const gaikuang = await qingqiu('/api/tongji/gaikuang', {}, token.jianguan);
    console.log(JSON.stringify(gaikuang.kpi, null, 2));
    console.log('\n演示数据灌入完成。');
}

zhixing().catch((err) => {
    console.log('=-=-=-=-=-=', '灌入失败:', err.message);
    console.log('请确认：三个链节点、hardhat node（已部署合约）、业务后端均已启动');
});
