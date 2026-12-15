const net = require('net');
const messageType = require('./messages-type.js');
const Messages = require('./messages.js');

const {
    REQUEST_LATEST_BLOCK,
    RECEIVE_LATEST_BLOCK,
    REQUEST_LATEST_BLOCKCHAIN,
    RECEIVE_LATEST_BLOCKCHAIN,
    HANDSHAKE
} = messageType;

/**
 * P2P 网络：TCP 长连接、握手、区块广播、整链同步
 * 消息采用「一行一个 JSON」的帧格式，避免 TCP 粘包导致的解析错误
 */
class PeerToPeer {
    constructor(blockchain) {
        this.peers = [];
        this.blockchain = blockchain;
        this.serverPort = null;
        this.server = null;
        this.jiantingQi = [];
    }

    on(huiDiao) {
        this.jiantingQi.push(huiDiao);
    }

    emit(shijian, shuju) {
        this.jiantingQi.forEach((huiDiao) => {
            try {
                huiDiao(shijian, shuju);
            } catch (err) {
                console.log('=-=-=-=-=-=', 'P2P 事件回调异常:', err.message);
            }
        });
    }

    /**
     * 启动 P2P 服务端
     */
    startServer(port) {
        this.serverPort = port;
        this.server = net.createServer((socket) => {
            this.initConnection(socket);
        }).listen(port);
        this.server.on('error', (err) => {
            console.log('=-=-=-=-=-=', 'P2P 服务启动失败:', err.message);
        });
        console.log('+++++++++++', `P2P 服务已启动，监听端口: ${port}`);
    }

    /**
     * 主动连接邻居节点；已连接则直接复用
     */
    connectToPeer(host, port) {
        const duankou = Number(port);
        if (!host || !Number.isInteger(duankou) || duankou <= 0) {
            throw new Error('邻居节点地址不合法');
        }
        const yilian = this.peers.find((peer) => peer.peerInfo
            && String(peer.peerInfo.host) === String(host)
            && Number(peer.peerInfo.port) === duankou);
        if (yilian) {
            return yilian;
        }
        const socket = net.connect(duankou, host, () => {
            console.log('+++++++++++', `已连接到邻居节点 ${host}:${duankou}`);
            socket.targetHost = host;
            socket.targetPort = duankou;
            this.initConnection(socket);
        });
        socket.on('error', (err) => {
            console.log('=-=-=-=-=-=', `连接邻居节点 ${host}:${duankou} 失败:`, err.message);
        });
        return socket;
    }

    /**
     * 登记新连接、绑定处理器、握手并索要最新区块
     */
    initConnection(connection) {
        if (this.peers.includes(connection)) {
            return;
        }
        connection.peerInfo = {
            host: connection.targetHost || connection.remoteAddress,
            port: connection.targetPort || connection.remotePort,
            connectedAt: new Date()
        };
        this.peers.push(connection);
        this.initMessageHandler(connection);
        this.initErrorHandler(connection);

        if (this.serverPort) {
            this.write(connection, Messages.sendHandshake(this.serverPort));
        }
        this.write(connection, Messages.getLatestBlock());
        this.emit('peer', { leixing: 'connect', host: connection.peerInfo.host, port: connection.peerInfo.port });
    }

    /**
     * 按行切分缓冲区，逐条解析 JSON 消息
     */
    initMessageHandler(connection) {
        let huancun = '';
        connection.on('data', (data) => {
            huancun += data.toString('utf8');
            let bianjie = huancun.indexOf('\n');
            while (bianjie !== -1) {
                const hang = huancun.substring(0, bianjie).trim();
                huancun = huancun.substring(bianjie + 1);
                if (hang) {
                    this.chuliXiaoxiZifuchuan(connection, hang);
                }
                bianjie = huancun.indexOf('\n');
            }
        });
    }

    chuliXiaoxiZifuchuan(connection, hang) {
        try {
            this.handleMessage(connection, JSON.parse(hang));
        } catch (err) {
            console.log('=-=-=-=-=-=', '消息解析失败:', err.message);
        }
    }

    initErrorHandler(connection) {
        const yichu = () => {
            if (!this.peers.includes(connection)) {
                return;
            }
            this.peers = this.peers.filter((peer) => peer !== connection);
            this.emit('peer', {
                leixing: 'disconnect',
                host: connection.peerInfo?.host || connection.remoteAddress,
                port: connection.peerInfo?.port || connection.remotePort
            });
        };
        connection.on('error', (err) => {
            console.log('=-=-=-=-=-=', '邻居连接异常:', err.message);
            yichu();
        });
        connection.on('close', yichu);
    }

    broadcastLatest() {
        if (this.peers.length === 0) {
            return;
        }
        this.broadcast(Messages.sendLatestBlock(this.blockchain.latestBlock));
    }

    broadcast(xiaoxi) {
        this.peers.forEach((peer) => this.write(peer, xiaoxi));
    }

    write(peer, xiaoxi) {
        try {
            peer.write(`${JSON.stringify(xiaoxi)}\n`);
        } catch (err) {
            console.log('=-=-=-=-=-=', '消息发送失败:', err.message);
        }
    }

    /**
     * 向所有邻居请求完整区块链，用于手动触发同步
     */
    syncWithPeers() {
        if (this.peers.length === 0) {
            return false;
        }
        this.broadcast(Messages.getBlockchain());
        return true;
    }

    handleMessage(peer, xiaoxi) {
        switch (xiaoxi.type) {
            case HANDSHAKE:
                if (peer.peerInfo && xiaoxi.data && xiaoxi.data.port) {
                    peer.peerInfo.port = xiaoxi.data.port;
                }
                break;
            case REQUEST_LATEST_BLOCK:
                this.write(peer, Messages.sendLatestBlock(this.blockchain.latestBlock));
                break;
            case REQUEST_LATEST_BLOCKCHAIN:
                this.write(peer, Messages.sendBlockchain(this.blockchain.get()));
                break;
            case RECEIVE_LATEST_BLOCK:
                this.chuliShoudaoZuixinQukuai(peer, xiaoxi);
                break;
            case RECEIVE_LATEST_BLOCKCHAIN:
                this.chuliShoudaoZhengTiaoLian(xiaoxi);
                break;
            default:
                console.log('=-=-=-=-=-=', '收到无法识别的消息类型:', xiaoxi.type);
        }
    }

    chuliShoudaoZuixinQukuai(peer, xiaoxi) {
        const shoudaoQukuai = xiaoxi.data;
        if (!shoudaoQukuai) {
            return;
        }
        const bendiZuixin = this.blockchain.latestBlock;

        if (bendiZuixin.hash === shoudaoQukuai.hash) {
            return; // 已同步过
        }
        if (bendiZuixin.hash === shoudaoQukuai.previousHash) {
            try {
                this.blockchain.tianjiaQukuai(shoudaoQukuai);
                this.broadcastLatest(); // 继续扩散，保证全网收敛
            } catch (err) {
                console.log('=-=-=-=-=-=', '接收区块失败:', err.message);
            }
            return;
        }
        if (Number(shoudaoQukuai.index) > Number(bendiZuixin.index)) {
            this.write(peer, Messages.getBlockchain());
        }
    }

    chuliShoudaoZhengTiaoLian(xiaoxi) {
        if (!Array.isArray(xiaoxi.data)) {
            return;
        }
        try {
            this.blockchain.tihuanLian(xiaoxi.data);
        } catch (err) {
            console.log('=-=-=-=-=-=', '链替换失败:', err.message);
        }
    }

    /**
     * 邻居列表（供 /peers 接口与前端拓扑展示）
     */
    linjuLiebiao() {
        return this.peers.map((peer) => ({
            host: peer.peerInfo?.host || peer.remoteAddress,
            port: peer.peerInfo?.port || peer.remotePort,
            connectedAt: peer.peerInfo?.connectedAt || null
        }));
    }

    closeConnection() {
        this.peers.forEach((peer) => {
            try {
                peer.end();
            } catch (err) {
                console.log('=-=-=-=-=-=', '关闭连接失败:', err.message);
            }
        });
        this.peers = [];
    }
}

module.exports = PeerToPeer;
