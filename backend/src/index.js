const { chuangjianApp } = require('./app.js');
const { FUWU_DUANKOU, jiedianPeizhi, HETONG_RPC } = require('./peizhi.js');
const { querenMiyao } = require('./gongju/anquan.js');
const { querenZhanghao } = require('./luyou/auth.js');
const { dingyueJiedianShijian } = require('./gongju/lianKehu.js');
const shijianZhongxin = require('./gongju/shijian.js');

// 1. 初始化签名密钥与演示账号
querenMiyao();
querenZhanghao();

// 2. 启动 HTTP 服务
const app = chuangjianApp();
app.listen(FUWU_DUANKOU, () => {
    console.log('+-+-+-+-+-+-+-+-+ 链溯 ChainTrace 业务后端已启动');
    console.log(`+-+-+-+-+-+-+-+-+ 本地地址: http://127.0.0.1:${FUWU_DUANKOU}`);
    console.log('+-+-+-+-+-+-+-+-+ 对接存证链节点:');
    jiedianPeizhi.forEach((jiedian) => {
        console.log(`    [${jiedian.bianhao}] ${jiedian.juese}（${jiedian.mingcheng}） -> ${jiedian.api}  (P2P ${jiedian.p2pDuankou})`);
    });
    console.log(`+-+-+-+-+-+-+-+-+ 凭证合约链: ${HETONG_RPC}`);
});

// 3. 订阅三个链节点的 SSE 事件，转成业务活动流推送给前端
//    同一个区块会被三个节点各推一次，这里按哈希去重
const yikanQukuai = new Set();

jiedianPeizhi.forEach((jiedian) => {
    dingyueJiedianShijian(jiedian, (shijian, jilu) => {
        const shuju = jilu.shuju || {};
        if (shijian === 'block') {
            if (yikanQukuai.has(shuju.hash)) {
                return;
            }
            yikanQukuai.add(shuju.hash);
            if (yikanQukuai.size > 200) {
                const diyi = yikanQukuai.values().next().value;
                yikanQukuai.delete(diyi);
            }
            const data = shuju.data && typeof shuju.data === 'object' ? shuju.data : {};
            shijianZhongxin.jiluHuoDong('lian-block', {
                juese: jiedian.juese,
                mingcheng: jiedian.mingcheng,
                qukuaiIndex: shuju.index,
                hash: shuju.hash,
                suyuanMa: data.suyuanMa || '',
                huanjie: data.huanjie || ''
            });
        } else if (shijian === 'peer') {
            shijianZhongxin.jiluHuoDong('lian-peer', {
                juese: jiedian.juese,
                mingcheng: jiedian.mingcheng,
                leixing: shuju.leixing,
                host: shuju.host,
                port: shuju.port
            });
        } else if (shijian === 'chain') {
            shijianZhongxin.jiluHuoDong('lian-chain', {
                juese: jiedian.juese,
                mingcheng: jiedian.mingcheng,
                blockCount: shuju.blockCount,
                latestHash: shuju.latestHash
            });
        }
    });
});

console.log('+-+-+-+-+-+-+-+-+ 已订阅链节点事件流');
