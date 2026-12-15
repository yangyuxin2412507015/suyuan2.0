const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
const { HETONG_RPC, HETONG_SIYAO } = require('../peizhi.js');

/**
 * 凭证合约客户端：通过 ethers v6 调用 Hardhat 本地链上的 Credential 合约
 * 合约地址与 ABI 由 contracts/scripts/deploy.js 写入 backend/data/hetong.json
 */
const PEIZHI_LUJING = path.join(__dirname, '..', '..', 'data', 'hetong.json');

let huancun = { dizhi: null, hetong: null, tiGong: null, qianmingRen: null };

/**
 * 清空合约实例缓存
 * 链被重置（hardhat node 重启并重新部署）或 nonce 失配时调用，下次调用会重新建立连接与签名器
 */
function qingkongHuancun() {
    huancun = { dizhi: null, hetong: null, tiGong: null, qianmingRen: null };
}

/**
 * 发送交易的统一包装：遇到 nonce 相关错误时清缓存重试一次
 * 原因：ethers 的 NonceManager 会本地计数，链重置或连续交易时可能与链上 nonce 不一致
 */
async function daiChongshi(zhixing) {
    try {
        return await zhixing();
    } catch (err) {
        const xinxi = `${err && err.message ? err.message : ''} ${err && err.info ? JSON.stringify(err.info) : ''}`;
        if (/nonce/i.test(xinxi)) {
            qingkongHuancun();
            return zhixing();
        }
        throw err;
    }
}

function duquHetongPeizhi() {
    if (!fs.existsSync(PEIZHI_LUJING)) {
        return null;
    }
    try {
        const peizhi = JSON.parse(fs.readFileSync(PEIZHI_LUJING, 'utf8'));
        if (!peizhi.address || !Array.isArray(peizhi.abi)) {
            return null;
        }
        return peizhi;
    } catch (err) {
        console.log('=-=-=-=-=-=', '读取合约配置失败:', err.message);
        return null;
    }
}

/**
 * 获取合约实例（带缓存）；未部署或节点不可用时返回 null
 */
async function huoquHetong() {
    const peizhi = duquHetongPeizhi();
    if (!peizhi) {
        return null;
    }
    if (huancun.dizhi === peizhi.address && huancun.hetong) {
        return huancun.hetong;
    }
    try {
        const tiGong = new ethers.JsonRpcProvider(peizhi.rpcUrl || HETONG_RPC);
        // NonceManager 本地维护 nonce，连续发交易时不会因为节点状态缓存而重复使用同一个 nonce
        const qianmingRen = new ethers.NonceManager(new ethers.Wallet(HETONG_SIYAO, tiGong));
        const hetong = new ethers.Contract(peizhi.address, peizhi.abi, qianmingRen);
        // 确认地址上确实有合约代码，避免链被重置后调用空地址
        const daima = await tiGong.getCode(peizhi.address);
        if (!daima || daima === '0x') {
            return null;
        }
        huancun = { dizhi: peizhi.address, hetong, tiGong, qianmingRen };
        return hetong;
    } catch (err) {
        console.log('=-=-=-=-=-=', '连接凭证合约失败:', err.message);
        return null;
    }
}

/**
 * 溯源指纹：keccak256(abi.encodePacked(suyuanMa, blockHash))，与合约 computeTraceHash 一致
 */
function jisuanTraceHash(suyuanMa, blockHash) {
    const guifanHash = blockHash.startsWith('0x') ? blockHash : `0x${blockHash}`;
    return ethers.solidityPackedKeccak256(['string', 'bytes32'], [suyuanMa, guifanHash]);
}

/**
 * 合约概况：地址、链 ID、已签发数量、已锚定数量、管理员、当前区块高度
 */
async function hetongXinxi() {
    const peizhi = duquHetongPeizhi();
    if (!peizhi) {
        return { keyong: false, cuowu: '尚未部署凭证合约，请先执行 npm run deploy' };
    }
    const hetong = await huoquHetong();
    if (!hetong) {
        return { keyong: false, address: peizhi.address, cuowu: '凭证合约不可用：请确认 hardhat node 正在运行且已重新部署' };
    }
    try {
        const [admin, totalIssued, totalAnchored, blockNumber] = await Promise.all([
            hetong.admin(),
            hetong.totalIssued(),
            hetong.totalAnchored(),
            huancun.tiGong.getBlockNumber()
        ]);
        return {
            keyong: true,
            address: peizhi.address,
            chainId: peizhi.chainId,
            rpcUrl: peizhi.rpcUrl || HETONG_RPC,
            admin,
            qianmingZhanghu: huancun.qianmingRen.address,
            totalIssued: Number(totalIssued),
            totalAnchored: Number(totalAnchored),
            blockNumber,
            deployedAt: peizhi.deployedAt
        };
    } catch (err) {
        return { keyong: false, address: peizhi.address, cuowu: `读取合约状态失败: ${err.message}` };
    }
}

/**
 * 签发凭证
 */
async function qianfaPingzheng({ suyuanMa, blockHash, role }) {
    const traceHash = jisuanTraceHash(suyuanMa, blockHash);

    const shouju = await daiChongshi(async () => {
        const hetong = await huoquHetong();
        if (!hetong) {
            throw new Error('凭证合约不可用，请确认 hardhat node 正在运行且已部署合约');
        }
        const jiaoyi = await hetong.issue(traceHash, suyuanMa, role);
        return jiaoyi.wait();
    });

    // 从事件里取凭证编号
    let id = null;
    try {
        const jiekou = huancun.hetong.interface;
        const shijian = shouju.logs
            .map((log) => {
                try {
                    return jiekou.parseLog(log);
                } catch (err) {
                    return null;
                }
            })
            .find((xiang) => xiang && xiang.name === 'CredentialIssued');
        if (shijian) {
            id = Number(shijian.args.id);
        }
    } catch (err) {
        id = null;
    }

    return {
        id,
        traceHash,
        txHash: shouju.hash,
        blockNumber: shouju.blockNumber,
        gasUsed: shouju.gasUsed ? Number(shouju.gasUsed) : null
    };
}

/**
 * 按指纹核验凭证
 */
async function yanzhengPingzheng(traceHash) {
    const hetong = await huoquHetong();
    if (!hetong) {
        throw new Error('凭证合约不可用');
    }
    const jieguo = await hetong.verify(traceHash);
    return {
        exists: Boolean(jieguo[0]),
        id: Number(jieguo[1]),
        issuedAt: Number(jieguo[2]),
        issuer: jieguo[3],
        revoked: Boolean(jieguo[4])
    };
}

/**
 * 读取凭证详情
 */
async function pingzhengXiangqing(id) {
    const hetong = await huoquHetong();
    if (!hetong) {
        throw new Error('凭证合约不可用');
    }
    const shuju = await hetong.credential(id);
    return {
        id: Number(id),
        traceHash: shuju.traceHash,
        suyuanMa: shuju.suyuanMa,
        role: shuju.role,
        issuer: shuju.issuer,
        issuedAt: Number(shuju.issuedAt),
        revoked: Boolean(shuju.revoked)
    };
}

/**
 * 把存证链区块哈希锚定到合约
 */
async function maodingQukuai(blockIndex, blockHash) {
    const guifanHash = blockHash.startsWith('0x') ? blockHash : `0x${blockHash}`;
    const shouju = await daiChongshi(async () => {
        const hetong = await huoquHetong();
        if (!hetong) {
            throw new Error('凭证合约不可用');
        }
        const jiaoyi = await hetong.anchor(blockIndex, guifanHash);
        return jiaoyi.wait();
    });
    return { txHash: shouju.hash, blockNumber: shouju.blockNumber };
}

/**
 * 校验某个区块高度的锚定是否与给定哈希一致
 */
async function yanzhengMaoding(blockIndex, blockHash) {
    const hetong = await huoquHetong();
    if (!hetong) {
        throw new Error('凭证合约不可用');
    }
    const guifanHash = blockHash.startsWith('0x') ? blockHash : `0x${blockHash}`;
    const jieguo = await hetong.verifyAnchor(blockIndex, guifanHash);
    return {
        matched: Boolean(jieguo[0]),
        anchoredHash: jieguo[1],
        anchoredTime: Number(jieguo[2])
    };
}

module.exports = {
    PEIZHI_LUJING,
    duquHetongPeizhi,
    qingkongHuancun,
    jisuanTraceHash,
    hetongXinxi,
    qianfaPingzheng,
    yanzhengPingzheng,
    pingzhengXiangqing,
    maodingQukuai,
    yanzhengMaoding
};
