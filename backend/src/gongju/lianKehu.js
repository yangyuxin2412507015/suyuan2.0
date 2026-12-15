const { jiedianPeizhi, quJueseMingcheng, quHuanjieMingcheng } = require('../peizhi.js');

/**
 * 存证联盟链客户端：通过 HTTP 与三个链节点通信，并可订阅节点 SSE 事件
 */
const QINGQIU_CHAOSHI = 3000;

async function qingqiu(url, options = {}) {
    const xiangying = await fetch(url, { ...options, signal: AbortSignal.timeout(QINGQIU_CHAOSHI) });
    const wenben = await xiangying.text();
    let shuju = null;
    try {
        shuju = wenben ? JSON.parse(wenben) : null;
    } catch (err) {
        shuju = { raw: wenben };
    }
    if (!xiangying.ok) {
        const cuowu = new Error((shuju && (shuju.error || shuju.message)) || `节点返回 HTTP ${xiangying.status}`);
        cuowu.status = xiangying.status;
        throw cuowu;
    }
    return shuju;
}

/**
 * 读取单节点概要；链校验不通过时额外定位首个异常区块
 */
async function quJiedianXinxi(jiedian) {
    try {
        const shuju = await qingqiu(`${jiedian.api}/nodeinfo`);
        const jieguo = {
            bianhao: jiedian.bianhao,
            juese: jiedian.juese,
            mingcheng: jiedian.mingcheng,
            jiedianShuoming: jiedian.jiedianShuoming,
            api: jiedian.api,
            apiPort: shuju.apiPort,
            p2pPort: shuju.p2pPort,
            zaixian: true,
            blockCount: shuju.blockCount,
            latestIndex: shuju.latestIndex,
            latestHash: shuju.latestHash,
            nandu: shuju.nandu,
            valid: Boolean(shuju.valid),
            peerCount: shuju.peerCount,
            invalidIndex: null,
            jiaoyanYuanyin: '',
            tihuanDingwei: '',
            cuowu: ''
        };
        if (!jieguo.valid) {
            try {
                const jiaoyan = await quJiaoyanXiangqing(jiedian);
                const yichang = (jiaoyan.xiangqing || []).find((xiang) => !xiang.valid);
                jieguo.invalidIndex = yichang ? yichang.index : null;
                jieguo.jiaoyanYuanyin = yichang ? `区块 #${yichang.index}：${yichang.yuanyin}` : '链校验未通过';
            } catch (err) {
                jieguo.jiaoyanYuanyin = `读取校验详情失败：${err.message}`;
            }
        }
        return jieguo;
    } catch (err) {
        return {
            bianhao: jiedian.bianhao,
            juese: jiedian.juese,
            mingcheng: jiedian.mingcheng,
            jiedianShuoming: jiedian.jiedianShuoming,
            api: jiedian.api,
            apiPort: Number(jiedian.api.split(':').pop()),
            p2pPort: jiedian.p2pDuankou,
            zaixian: false,
            blockCount: 0,
            latestIndex: 0,
            latestHash: '',
            nandu: 0,
            valid: false,
            peerCount: 0,
            invalidIndex: null,
            jiaoyanYuanyin: '',
            tihuanDingwei: '节点离线，无法比对',
            cuowu: err.message
        };
    }
}

/**
 * 三节点状态 + 全网一致性 + 篡改定位
 */
async function quQuanbuJiedianZhuangtai() {
    const jiedian = await Promise.all(jiedianPeizhi.map((xiang) => quJiedianXinxi(xiang)));
    const zaixian = jiedian.filter((xiang) => xiang.zaixian);
    const zuiGao = zaixian.reduce((zuiduo, xiang) => Math.max(zuiduo, xiang.blockCount || 0), 0);

    const quanwangYizhi = zaixian.length > 0 && zaixian.every((xiang) => xiang.valid
        && xiang.blockCount === zuiGao
        && xiang.latestHash === zaixian[0].latestHash);

    jiedian.forEach((xiang) => {
        if (!xiang.zaixian) {
            return;
        }
        if (!xiang.valid) {
            xiang.tihuanDingwei = '本节点链校验失败，数据可能被篡改';
        } else if (xiang.blockCount !== zuiGao) {
            xiang.tihuanDingwei = `块高落后 ${zuiGao - xiang.blockCount} 个区块，建议触发同步`;
        } else if (zaixian[0] && xiang.latestHash !== zaixian[0].latestHash) {
            xiang.tihuanDingwei = '最新哈希与其他节点不一致，存在分叉';
        }
    });

    return {
        quanwangYizhi,
        zongKuaiGao: zuiGao,
        zongshu: jiedian.length,
        zaixianShu: zaixian.length,
        jiedian,
        jiedianLiebiao: jiedian
    };
}

async function quQukuailian(jiedian) {
    const qukuai = await qingqiu(`${jiedian.api}/blocks`);
    return Array.isArray(qukuai) ? qukuai : [];
}

async function quJiaoyanXiangqing(jiedian) {
    return qingqiu(`${jiedian.api}/validate`);
}

async function shangLian(jiedian, data) {
    return qingqiu(`${jiedian.api}/mineBlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data })
    });
}

async function chufaTongbu(jiedian) {
    return qingqiu(`${jiedian.api}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    });
}

async function lianjieLinju(jiedian, host, port) {
    return qingqiu(`${jiedian.api}/addPeer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ host, port })
    });
}

/**
 * 取全网最长链；块高相同时以排在最后的节点（海关）为数据源，并做整链校验
 */
async function quZuiChangLian() {
    const jieguo = await Promise.allSettled(jiedianPeizhi.map((jiedian) => quQukuailian(jiedian)));
    let zuichang = { laiyuanJuese: null, laiyuanMingcheng: '', qukuaiLiebiao: [], lianYouxiao: false };
    jieguo.forEach((xiang, suoyin) => {
        if (xiang.status !== 'fulfilled') {
            return;
        }
        if (xiang.value.length >= zuichang.qukuaiLiebiao.length) {
            zuichang = {
                laiyuanJuese: jiedianPeizhi[suoyin].juese,
                laiyuanMingcheng: jiedianPeizhi[suoyin].mingcheng,
                qukuaiLiebiao: xiang.value,
                lianYouxiao: false
            };
        }
    });

    if (zuichang.laiyuanJuese) {
        try {
            const jiedian = jiedianPeizhi.find((xiang) => xiang.juese === zuichang.laiyuanJuese);
            const jiaoyan = await quJiaoyanXiangqing(jiedian);
            zuichang.lianYouxiao = Boolean(jiaoyan.valid);
        } catch (err) {
            zuichang.lianYouxiao = false;
        }
    }
    return zuichang;
}

/**
 * 区块归一化为前端时间轴事件
 */
function guifanHuaJilu(qukuai, laiyuanJuese) {
    const shuju = qukuai.data && typeof qukuai.data === 'object' ? qukuai.data : { shuoming: qukuai.data };
    const juese = shuju.caozuoJuese || shuju.juese || '';
    const huanjie = shuju.huanjie || '';
    return {
        index: qukuai.index,
        hash: qukuai.hash,
        previousHash: qukuai.previousHash,
        timestamp: qukuai.timestamp,
        shijian: new Date(qukuai.timestamp).toLocaleString('zh-CN', { hour12: false }),
        nonce: qukuai.nonce,
        suyuanMa: shuju.suyuanMa || '',
        shangpinMingcheng: shuju.shangpinMingcheng || '',
        huanjie,
        huanjieMingcheng: quHuanjieMingcheng(huanjie),
        juese,
        jueseMingcheng: quJueseMingcheng(juese),
        caozuoRen: shuju.caozuoRen || '',
        didian: shuju.didian || '',
        beizhu: shuju.beizhu || '',
        danzhengBianhao: shuju.danzhengBianhao || '',
        danzhengHash: shuju.danzhengHash || '',
        qianming: shuju.qianming || '',
        laiyuanJiedian: laiyuanJuese || '',
        yuanshiShuju: shuju
    };
}

/**
 * 按溯源码聚合全链事件（按高度排序、同一哈希去重）
 */
async function quSuyuanShijianzhou(suyuanMa) {
    const { laiyuanJuese, qukuaiLiebiao } = await quZuiChangLian();
    if (!qukuaiLiebiao.length) {
        return { laiyuanJuese, shijianzhou: [], zongQukuai: 0 };
    }
    const yikanHash = new Set();
    const shijianzhou = [];
    qukuaiLiebiao.forEach((xiang) => {
        const shuju = xiang.data && typeof xiang.data === 'object' ? xiang.data : {};
        if (!shuju.suyuanMa || (suyuanMa && shuju.suyuanMa !== suyuanMa)) {
            return;
        }
        if (yikanHash.has(xiang.hash)) {
            return;
        }
        yikanHash.add(xiang.hash);
        shijianzhou.push(guifanHuaJilu(xiang, laiyuanJuese));
    });
    shijianzhou.sort((a, b) => a.index - b.index);
    return { laiyuanJuese, shijianzhou, zongQukuai: qukuaiLiebiao.length };
}

/**
 * 全部溯源码汇总
 */
async function quSuyuanHuiZong() {
    const { laiyuanJuese, shijianzhou, zongQukuai } = await quSuyuanShijianzhou('');
    const huiZong = new Map();
    shijianzhou.forEach((xiang) => {
        if (!huiZong.has(xiang.suyuanMa)) {
            huiZong.set(xiang.suyuanMa, {
                suyuanMa: xiang.suyuanMa,
                shangpinMingcheng: xiang.shangpinMingcheng,
                shijianShu: 0,
                huanjieLiebiao: [],
                zuixinShijian: xiang.shijian,
                zuixinHash: xiang.hash,
                zuixinHuanjie: xiang.huanjieMingcheng
            });
        }
        const xiangmu = huiZong.get(xiang.suyuanMa);
        xiangmu.shijianShu += 1;
        xiangmu.huanjieLiebiao.push(xiang.huanjie);
        xiangmu.zuixinShijian = xiang.shijian;
        xiangmu.zuixinHash = xiang.hash;
        xiangmu.zuixinHuanjie = xiang.huanjieMingcheng;
    });
    return {
        laiyuanJuese,
        zongQukuai,
        liebiao: Array.from(huiZong.values()).sort((a, b) => (a.suyuanMa > b.suyuanMa ? 1 : -1))
    };
}

/**
 * 订阅某个节点的 SSE 事件流；断线自动重连，返回停止函数
 */
function dingyueJiedianShijian(jiedian, huiDiao) {
    let yunxing = true;
    const kongzhiQi = new AbortController();

    (async () => {
        while (yunxing) {
            try {
                const xiangying = await fetch(`${jiedian.api}/events`, { signal: kongzhiQi.signal });
                if (!xiangying.ok || !xiangying.body) {
                    throw new Error(`HTTP ${xiangying.status}`);
                }
                const duzhe = xiangying.body.getReader();
                const jieMaQi = new TextDecoder();
                let huancun = '';
                while (yunxing) {
                    const { done, value } = await duzhe.read();
                    if (done) {
                        break;
                    }
                    huancun += jieMaQi.decode(value, { stream: true });
                    let bianjie = huancun.indexOf('\n\n');
                    while (bianjie !== -1) {
                        const kuai = huancun.substring(0, bianjie);
                        huancun = huancun.substring(bianjie + 2);
                        const hang = kuai.split('\n');
                        const shijian = (hang.find((l) => l.startsWith('event:')) || '').slice(6).trim();
                        const shujuHang = hang.find((l) => l.startsWith('data:'));
                        if (shijian && shujuHang) {
                            try {
                                huiDiao(shijian, JSON.parse(shujuHang.slice(5).trim()));
                            } catch (err) {
                                // 忽略无法解析的事件帧
                            }
                        }
                        bianjie = huancun.indexOf('\n\n');
                    }
                }
            } catch (err) {
                if (!yunxing) {
                    return;
                }
            }
            await new Promise((jiejue) => setTimeout(jiejue, 3000));
        }
    })();

    return () => {
        yunxing = false;
        kongzhiQi.abort();
    };
}

module.exports = {
    qingqiu,
    quJiedianXinxi,
    quQuanbuJiedianZhuangtai,
    quQukuailian,
    quJiaoyanXiangqing,
    shangLian,
    chufaTongbu,
    lianjieLinju,
    quZuiChangLian,
    guifanHuaJilu,
    quSuyuanShijianzhou,
    quSuyuanHuiZong,
    dingyueJiedianShijian
};
