/**
 * 命令行交互录入工具：npm run shuru
 * 直接调用三个链节点的 HTTP API，不经过业务后端
 */
const readline = require('readline');

const jiedianPeizhi = [
    { bianhao: 1, juese: 'gongyingshang', mingcheng: '海外供应商', api: 'http://127.0.0.1:3101', morenDidian: '澳大利亚墨尔本工厂', yunxuHuanjie: ['chuchang_beian', 'haiwai_fahuo'] },
    { bianhao: 2, juese: 'wuliu', mingcheng: '保税物流仓', api: 'http://127.0.0.1:3102', morenDidian: '海口自贸港保税仓库', yunxuHuanjie: ['haiyun_yunshu', 'baoshui_ruku', 'wenkong_xunjian'] },
    { bianhao: 3, juese: 'haiguan', mingcheng: '自贸港海关', api: 'http://127.0.0.1:3103', morenDidian: '海口综合保税区查验场', yunxuHuanjie: ['baoguan_heyan', 'haiguan_fangxing'] }
];

const huanjieMingcheng = {
    chuchang_beian: '出厂备案',
    haiwai_fahuo: '海外离港发货',
    haiyun_yunshu: '国际海运运输',
    baoshui_ruku: '自贸港保税入库',
    wenkong_xunjian: '保税仓温控巡检',
    baoguan_heyan: '报关单证核验',
    haiguan_fangxing: '自贸港海关查验放行'
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const huanchongHang = [];
let dengdaiHang = null;
let shuruLiuGuanbi = false;

rl.on('line', (hang) => {
    if (dengdaiHang) {
        const huiDiao = dengdaiHang;
        dengdaiHang = null;
        huiDiao(hang);
    } else {
        huanchongHang.push(hang);
    }
});

rl.on('close', () => {
    shuruLiuGuanbi = true;
    if (dengdaiHang) {
        const huiDiao = dengdaiHang;
        dengdaiHang = null;
        huiDiao(null);
    }
});

function duYiHang() {
    if (huanchongHang.length > 0) {
        return Promise.resolve(huanchongHang.shift());
    }
    return new Promise((jiejue) => {
        dengdaiHang = jiejue;
    });
}

async function tiWen(wenti, morenZhi) {
    const tishi = morenZhi === undefined || morenZhi === '' || wenti.includes('默认')
        ? `${wenti}: `
        : `${wenti}（默认 ${morenZhi}）: `;
    process.stdout.write(tishi);
    const hang = await duYiHang();
    if (hang === null) {
        return morenZhi === undefined ? '' : morenZhi;
    }
    const zhi = hang.trim();
    return zhi === '' ? (morenZhi === undefined ? '' : morenZhi) : zhi;
}

async function quJiedianZhuangtai(jiedian) {
    try {
        const xiangying = await fetch(`${jiedian.api}/nodeinfo`, { signal: AbortSignal.timeout(2000) });
        if (!xiangying.ok) {
            throw new Error(`HTTP ${xiangying.status}`);
        }
        return { ...jiedian, zaixian: true, shuju: await xiangying.json() };
    } catch (err) {
        return { ...jiedian, zaixian: false, cuowu: err.message };
    }
}

async function luruBingShangLian() {
    console.log('\n---------- 请选择目标节点 ----------');
    jiedianPeizhi.forEach((jiedian) => {
        console.log(`[${jiedian.bianhao}] ${jiedian.juese}（${jiedian.mingcheng}）`);
    });
    const bianhao = await tiWen('请输入节点编号', '1');
    const jiedian = jiedianPeizhi.find((xiang) => String(xiang.bianhao) === String(bianhao)) || jiedianPeizhi[0];

    console.log(`\n${jiedian.mingcheng} 可写环节：`);
    jiedian.yunxuHuanjie.forEach((huanjie, suoyin) => {
        console.log(`[${suoyin + 1}] ${huanjie}（${huanjieMingcheng[huanjie]}）`);
    });
    const huanjieBianhao = await tiWen('请输入环节序号', '1');
    const huanjie = jiedian.yunxuHuanjie[Number(huanjieBianhao) - 1] || jiedian.yunxuHuanjie[0];

    const suyuanMa = await tiWen('请输入溯源码 suyuanMa', 'FTP-2026-0001');
    const shangpinMingcheng = await tiWen('请输入商品名称 shangpinMingcheng', '澳洲进口成人奶粉');
    const didian = await tiWen('请输入操作地点 didian', jiedian.morenDidian);
    const beizhu = await tiWen('请输入备注 beizhu（可留空）', '');

    const data = { suyuanMa, shangpinMingcheng, huanjie, caozuoJuese: jiedian.juese, didian };
    if (beizhu) {
        data.beizhu = beizhu;
    }

    console.log(`\n即将发送到 ${jiedian.api}/mineBlock 的数据：`);
    console.log(JSON.stringify({ data }, null, 2));

    const queren = await tiWen('确认提交上链吗？(Y/n，默认 Y)', 'y');
    if (String(queren).toLowerCase() === 'n') {
        console.log('已取消本次录入');
        return;
    }

    try {
        const xiangying = await fetch(`${jiedian.api}/mineBlock`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data }),
            signal: AbortSignal.timeout(8000)
        });
        const jieguo = await xiangying.json();
        if (!xiangying.ok) {
            throw new Error(jieguo.error || `HTTP ${xiangying.status}`);
        }
        console.log(`+++++++++++ 上链成功！区块 #${jieguo.index}, hash: ${jieguo.hash}`);
    } catch (err) {
        console.log('=-=-=-=-=-=', `上链失败：${err.message}`);
    }
}

async function chakanJiedianZhuangtai() {
    console.log('\n*-*-*-*-*-*-*-*-*-* 3 个港口节点状态巡检 ----');
    const quanbu = await Promise.all(jiedianPeizhi.map((jiedian) => quJiedianZhuangtai(jiedian)));
    quanbu.forEach((jiedian) => {
        if (jiedian.zaixian) {
            const { blockCount, latestHash, valid, peerCount } = jiedian.shuju;
            console.log(`[${jiedian.juese} - ${jiedian.api}] 在线 | 块高: ${blockCount} | 邻居数: ${peerCount} | 状态: ${valid ? '正常' : '异常'} | 最新哈希: ${latestHash}`);
        } else {
            console.log(`[${jiedian.juese} - ${jiedian.api}] 离线 | ${jiedian.cuowu}`);
        }
    });
}

async function chufaTongbu() {
    console.log('\n---------- 请选择要同步的节点 ----------');
    jiedianPeizhi.forEach((jiedian) => {
        console.log(`[${jiedian.bianhao}] ${jiedian.juese}（${jiedian.mingcheng}）`);
    });
    const bianhao = await tiWen('请输入节点编号', '1');
    const jiedian = jiedianPeizhi.find((xiang) => String(xiang.bianhao) === String(bianhao)) || jiedianPeizhi[0];
    try {
        const xiangying = await fetch(`${jiedian.api}/sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
            signal: AbortSignal.timeout(5000)
        });
        const jieguo = await xiangying.json();
        if (!xiangying.ok) {
            throw new Error(jieguo.error || `HTTP ${xiangying.status}`);
        }
        console.log(`+++++++++++ ${jiedian.juese}：${jieguo.xiaoxi}`);
    } catch (err) {
        console.log('=-=-=-=-=-=', `同步失败：${err.message}`);
    }
}

function dayinBiaoti() {
    console.log('\n================================');
    console.log('[1] 录入流转事件并挖矿上链');
    console.log('[2] 查看 3 个节点状态与校验结果');
    console.log('[3] 触发指定节点同步恢复 (/sync)');
    console.log('[0] 退出');
}

async function zhunChengXu() {
    console.log('\n+-+-+-+-+-+-+-+-+ 链溯 ChainTrace 链端交互录入工具');
    let jixu = true;
    while (jixu) {
        if (shuruLiuGuanbi && huanchongHang.length === 0) {
            break;
        }
        dayinBiaoti();
        const xuanze = await tiWen('请选择操作', '1');
        if (xuanze === '1') {
            await luruBingShangLian();
        } else if (xuanze === '2') {
            await chakanJiedianZhuangtai();
        } else if (xuanze === '3') {
            await chufaTongbu();
        } else if (xuanze === '0') {
            jixu = false;
            console.log('已退出录入工具');
        } else {
            console.log('输入有误，请输入 0 / 1 / 2 / 3');
        }
    }
    rl.close();
}

zhunChengXu().catch((err) => {
    console.log('=-=-=-=-=-=', '工具运行异常:', err.message);
    rl.close();
});
