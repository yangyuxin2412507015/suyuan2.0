#!/usr/bin/env node
const path = require('path');
const Blockchain = require('./Blockchain.js');
const PeerToPeer = require('./P2p.js');
const ShijianZongxian = require('./shijianZongxian.js');
const { qidongJiedianFuwu } = require('./jiedianFuwu.js');

/**
 * 解析启动参数：--juese / --p2p / --api / --peers / --nandu
 */
function jiexiQidongCanshu(canshuShuzu) {
    const jieguo = {
        juese: 'gongyingshang',
        p2pDuankou: null,
        apiDuankou: null,
        linjuLiebiao: [],
        nandu: 3
    };
    for (let i = 0; i < canshuShuzu.length; i++) {
        const dangqian = canshuShuzu[i];
        const xiayige = canshuShuzu[i + 1];
        if (dangqian === '--juese' && xiayige) {
            jieguo.juese = xiayige;
            i++;
        } else if (dangqian === '--p2p' && xiayige) {
            jieguo.p2pDuankou = Number(xiayige);
            i++;
        } else if (dangqian === '--api' && xiayige) {
            jieguo.apiDuankou = Number(xiayige);
            i++;
        } else if (dangqian === '--peers' && xiayige) {
            jieguo.linjuLiebiao = xiayige.split(',').map((xiang) => xiang.trim()).filter(Boolean);
            i++;
        } else if (dangqian === '--nandu' && xiayige) {
            jieguo.nandu = Number(xiayige) || 3;
            i++;
        }
    }
    return jieguo;
}

const qidongCanshu = jiexiQidongCanshu(process.argv.slice(2));

if (!qidongCanshu.p2pDuankou && !qidongCanshu.apiDuankou) {
    console.log('请通过 npm run node:gongyingshang / node:wuliu / node:haiguan 启动节点');
    console.log('或手动指定参数：node src/index.js --juese gongyingshang --p2p 2727 --api 3001');
    process.exit(0);
} else {
    const p2pDuankou = qidongCanshu.p2pDuankou || 3727;
    const apiDuankou = qidongCanshu.apiDuankou || 3101;
    const cunchuLujing = path.join(__dirname, '..', 'data', `chain-${p2pDuankou}.json`);

    // 1. 初始化事件总线、区块链与 P2P 实例
    const zongxian = new ShijianZongxian();
    const blockchain = new Blockchain(cunchuLujing, { nandu: qidongCanshu.nandu });
    const p2p = new PeerToPeer(blockchain);

    // 2. 把链与网络事件接到事件总线，供前端实时订阅
    blockchain.on((shijian, shuju) => {
        if (shijian === 'block') {
            zongxian.tuixiao('block', {
                index: shuju.index,
                hash: shuju.hash,
                previousHash: shuju.previousHash,
                timestamp: shuju.timestamp,
                nonce: shuju.nonce,
                data: shuju.data
            });
        } else if (shijian === 'chain') {
            zongxian.tuixiao('chain', shuju);
        }
    });
    p2p.on((shijian, shuju) => {
        if (shijian === 'peer') {
            zongxian.tuixiao('peer', shuju);
        }
    });

    // 3. 启动 P2P 监听与 HTTP API
    p2p.startServer(p2pDuankou);
    qidongJiedianFuwu({
        apiDuankou,
        jiedianJuese: qidongCanshu.juese,
        blockchain,
        p2p,
        zongxian
    });

    // 4. 延迟连接启动参数指定的邻居节点
    if (qidongCanshu.linjuLiebiao.length > 0) {
        setTimeout(() => {
            qidongCanshu.linjuLiebiao.forEach((linju) => {
                const [host, port] = linju.split(':');
                if (host && port) {
                    p2p.connectToPeer(host, Number(port));
                }
            });
        }, 500);
    }
}
