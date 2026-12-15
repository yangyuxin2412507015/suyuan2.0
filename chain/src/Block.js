const crypto = require('crypto');

/**
 * 区块：描述链上单个区块的数据结构
 * 哈希算法：sha256(index | previousHash | timestamp | JSON.stringify(data) | nonce)
 */
class Block {
    constructor(index, previousHash, timestamp, data, hash, nonce) {
        this.index = index;               // 区块高度
        this.previousHash = previousHash; // 前一区块哈希
        this.timestamp = timestamp;       // 出块时间戳（毫秒）
        this.data = data;                 // 区块载荷（结构化溯源事件）
        this.hash = hash;                 // 本块哈希
        this.nonce = nonce;               // 工作量证明随机数
    }

    /**
     * 计算区块哈希：data 统一 JSON 序列化，保证字符串与对象在多节点上结果一致
     */
    static jisuanHash(index, previousHash, timestamp, data, nonce) {
        return crypto
            .createHash('sha256')
            .update(`${index}|${previousHash}|${timestamp}|${JSON.stringify(data)}|${nonce}`)
            .digest('hex');
    }

    /**
     * 创世区块：全局固定，保证所有节点启动时链完全一致
     */
    static get genesis() {
        return new Block(
            0,
            '0',
            1508270000000,
            'first block',
            '000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab',
            1030
        );
    }

    /**
     * 把网络传输来的普通对象还原成 Block 实例
     */
    static fromJSON(xiang) {
        return new Block(xiang.index, xiang.previousHash, xiang.timestamp, xiang.data, xiang.hash, xiang.nonce);
    }
}

module.exports = Block;
