const express = require('express');
const cors = require('cors');

/**
 * 节点 HTTP 服务：对外提供账本查询、挖矿、校验、邻居管理与 SSE 事件流
 */
function qidongJiedianFuwu({ apiDuankou, jiedianJuese, blockchain, p2p, zongxian }) {
    const app = express();
    app.use(cors());
    app.use(express.json({ limit: '2mb' }));

    // 健康检查
    app.get('/health', (req, res) => {
        res.send({ zhuangtai: 'ok', juese: jiedianJuese, shijianchuo: Date.now() });
    });

    // 节点概要
    app.get('/nodeinfo', (req, res) => {
        const jiaoyan = blockchain.jiaoyanXiangqing();
        res.send({
            juese: jiedianJuese,
            p2pPort: p2p.serverPort,
            apiPort: apiDuankou,
            blockCount: blockchain.blockchain.length,
            latestIndex: blockchain.latestBlock.index,
            latestHash: blockchain.latestBlock.hash,
            nandu: blockchain.nandu,
            valid: jiaoyan.valid,
            peerCount: p2p.peers.length,
            sseDingyueShu: zongxian.dingyueShu
        });
    });

    // 完整账本
    app.get('/blocks', (req, res) => {
        res.send(blockchain.blockchain);
    });

    // 链校验详情（含逐块原因，用于篡改定位）
    app.get('/validate', (req, res) => {
        res.send(blockchain.jiaoyanXiangqing());
    });

    // 挖矿出块并广播
    app.post('/mineBlock', (req, res) => {
        const { data } = req.body || {};
        if (data === undefined || data === null || data === '') {
            res.status(400).send({ error: '缺少区块 data 参数' });
            return;
        }
        try {
            const xinQukuai = blockchain.mine(data);
            p2p.broadcastLatest();
            console.log('+++++++++++', `[${jiedianJuese}] 挖矿出块并广播 #${xinQukuai.index}`);
            res.send(xinQukuai);
        } catch (err) {
            console.log('=-=-=-=-=-=', '挖矿出块失败:', err.message);
            res.status(500).send({ error: err.message });
        }
    });

    // 邻居列表
    app.get('/peers', (req, res) => {
        res.send(p2p.linjuLiebiao());
    });

    // 手动添加邻居
    app.post('/addPeer', (req, res) => {
        const ti = req.body || {};
        let host = ti.host;
        let port = ti.port;
        if (!host && typeof ti.peer === 'string' && ti.peer.includes(':')) {
            [host, port] = ti.peer.split(':');
        }
        const duankou = Number(port);
        if (!host || !Number.isInteger(duankou) || duankou <= 0) {
            res.status(400).send({ error: '请传入有效的 host 和 port（或 peer: "host:port"）' });
            return;
        }
        try {
            p2p.connectToPeer(host, duankou);
            res.send({ xiaoxi: `正在连接 ${host}:${duankou}` });
        } catch (err) {
            res.status(400).send({ error: err.message });
        }
    });

    // 触发整链同步
    app.post('/sync', (req, res) => {
        if (!p2p.syncWithPeers()) {
            res.status(400).send({ error: '当前没有已连接的邻居节点，无法同步' });
            return;
        }
        res.send({ xiaoxi: '已向邻居节点发送同步请求，请稍后刷新查看区块状态' });
    });

    // 最近活动
    app.get('/activity', (req, res) => {
        const geshu = Math.min(Number(req.query.geshu) || 20, 60);
        res.send({ huodong: zongxian.zuixinHuoDong(geshu) });
    });

    // SSE 事件流：出块、邻居变化、链替换实时推送
    app.get('/events', (req, res) => {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        if (typeof res.flushHeaders === 'function') {
            res.flushHeaders();
        }
        zongxian.dingyue(res);
        req.on('close', () => {
            zongxian.quxiao(res);
        });
    });

    const httpFuwu = app.listen(apiDuankou, () => {
        console.log('+-+-+-+-+-+-+-+-+', `[${jiedianJuese}] HTTP API 已启动: http://127.0.0.1:${apiDuankou}`);
    });
    return httpFuwu;
}

module.exports = { qidongJiedianFuwu };
