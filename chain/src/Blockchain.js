const Block = require('./Block.js');
const { duquZhangben, baocunZhangben } = require('./bendiCunchu.js');

/**
 * 区块链：负责挖矿、校验、替换与本地持久化
 * 通过 on() 注册监听器，区块入链或整链替换时对外广播事件（供 SSE 推送）
 */
class Blockchain {
    constructor(cunchuLujing, xuanxiang = {}) {
        this.cunchuLujing = cunchuLujing || null;
        this.nandu = xuanxiang.nandu || 3;
        this.blockchain = [Block.genesis];
        this.jiantingQi = [];
        this.huifuBendiZhangben();
    }

    /**
     * 注册事件监听器
     */
    on(huiDiao) {
        this.jiantingQi.push(huiDiao);
    }

    /**
     * 触发事件：shijian 取值 'block'（新区块入链）或 'chain'（整链被替换）
     */
    emit(shijian, shuju) {
        this.jiantingQi.forEach((huiDiao) => {
            try {
                huiDiao(shijian, shuju);
            } catch (err) {
                console.log('=-=-=-=-=-=', '事件回调异常:', err.message);
            }
        });
    }

    /**
     * 启动时从本地账本恢复：逐块做链式校验，任何一块不合法就整体回退到创世区块
     */
    huifuBendiZhangben() {
        const bendiQukuai = duquZhangben(this.cunchuLujing);
        if (!bendiQukuai) {
            console.log('+++++++++++', '首次初始化本地账本:', this.cunchuLujing || '（未开启持久化）');
            this.baocun();
            return;
        }
        try {
            const linshiLian = [Block.genesis];
            for (let i = 1; i < bendiQukuai.length; i++) {
                const qukuai = Block.fromJSON(bendiQukuai[i]);
                if (!this.jiaoyanXiaYigeQukuai(qukuai, linshiLian[linshiLian.length - 1])) {
                    throw new Error(`区块 #${qukuai.index} 未通过链式校验`);
                }
                linshiLian.push(qukuai);
            }
            this.blockchain = linshiLian;
            console.log('+++++++++++', `已从本地账本恢复 ${this.blockchain.length} 个区块`);
        } catch (err) {
            this.blockchain = [Block.genesis];
            console.log('=-=-=-=-=-=', '恢复本地账本失败，已回退到创世区块:', err.message);
            this.baocun();
        }
    }

    baocun() {
        baocunZhangben(this.cunchuLujing, this.blockchain);
    }

    get() {
        return this.blockchain;
    }

    get latestBlock() {
        return this.blockchain[this.blockchain.length - 1];
    }

    /**
     * 判断哈希是否满足难度要求
     */
    jiaoyanNandu(hash) {
        return String(hash).startsWith('0'.repeat(this.nandu));
    }

    /**
     * 工作量证明：自增 nonce 直至哈希满足难度
     */
    chanshengXiaYigeQukuai(data) {
        const xiaYigeSuoyin = this.latestBlock.index + 1;
        const qianYigeHash = this.latestBlock.hash;
        const shijianChuo = Date.now();
        let nonce = 0;
        let hash = Block.jisuanHash(xiaYigeSuoyin, qianYigeHash, shijianChuo, data, nonce);
        while (!this.jiaoyanNandu(hash)) {
            nonce++;
            hash = Block.jisuanHash(xiaYigeSuoyin, qianYigeHash, shijianChuo, data, nonce);
        }
        return new Block(xiaYigeSuoyin, qianYigeHash, shijianChuo, data, hash, nonce);
    }

    /**
     * 挖矿：生成新区块并上链，返回新区块
     */
    mine(data) {
        const xinQukuai = this.chanshengXiaYigeQukuai(data);
        this.tianjiaQukuai(xinQukuai);
        return xinQukuai;
    }

    /**
     * 区块入链：校验通过后追加、持久化并广播事件
     */
    tianjiaQukuai(xinQukuai) {
        const qukuai = xinQukuai instanceof Block ? xinQukuai : Block.fromJSON(xinQukuai);
        if (!this.jiaoyanXiaYigeQukuai(qukuai, this.latestBlock)) {
            throw new Error(`区块 #${qukuai.index} 校验失败，拒绝上链`);
        }
        this.blockchain.push(qukuai);
        this.baocun();
        console.log('**-*-*-*-*-*-*-*-*-*', `新区块 #${qukuai.index} 已上链, hash: ${qukuai.hash}`);
        this.emit('block', qukuai);
    }

    /**
     * 校验候选区块是否为前一区块的合法后继
     */
    jiaoyanXiaYigeQukuai(xinQukuai, qianYigeQukuai) {
        if (Number(qianYigeQukuai.index) + 1 !== Number(xinQukuai.index)) {
            return false;
        }
        if (qianYigeQukuai.hash !== xinQukuai.previousHash) {
            return false;
        }
        const chongxinJisuan = Block.jisuanHash(
            xinQukuai.index,
            xinQukuai.previousHash,
            xinQukuai.timestamp,
            xinQukuai.data,
            xinQukuai.nonce
        );
        if (chongxinJisuan !== xinQukuai.hash) {
            return false;
        }
        return this.jiaoyanNandu(xinQukuai.hash);
    }

    /**
     * 校验整条链：创世区块固定可信，从索引 1 开始逐块校验
     */
    jiaoyanZhengTiaoLian(qukuaiLian) {
        if (!Array.isArray(qukuaiLian) || qukuaiLian.length === 0) {
            return false;
        }
        if (JSON.stringify(qukuaiLian[0]) !== JSON.stringify(Block.genesis)) {
            return false;
        }
        for (let i = 1; i < qukuaiLian.length; i++) {
            if (!this.jiaoyanXiaYigeQukuai(qukuaiLian[i], qukuaiLian[i - 1])) {
                return false;
            }
        }
        return true;
    }

    /**
     * 输出校验详情：逐块给出是否合法与原因，用于篡改定位
     */
    jiaoyanXiangqing() {
        const xiangqing = [];
        let quanbuYouxiao = true;

        const chuangshi = Block.genesis;
        const chuangshiYouxiao = Block.jisuanHash(
            chuangshi.index,
            chuangshi.previousHash,
            chuangshi.timestamp,
            chuangshi.data,
            chuangshi.nonce
        ) === chuangshi.hash;
        if (!chuangshiYouxiao) {
            quanbuYouxiao = false;
        }
        xiangqing.push({
            index: chuangshi.index,
            hash: chuangshi.hash,
            valid: chuangshiYouxiao,
            yuanyin: chuangshiYouxiao ? '创世区块哈希匹配' : '创世区块哈希被篡改'
        });

        for (let i = 1; i < this.blockchain.length; i++) {
            const dangqian = this.blockchain[i];
            const shangyige = this.blockchain[i - 1];
            let yuanyin = '链式校验通过';
            let youxiao = true;

            if (Number(dangqian.index) !== Number(shangyige.index) + 1) {
                youxiao = false;
                yuanyin = '区块高度不连续';
            } else if (shangyige.hash !== dangqian.previousHash) {
                youxiao = false;
                yuanyin = '前序哈希指向不一致';
            } else if (Block.jisuanHash(dangqian.index, dangqian.previousHash, dangqian.timestamp, dangqian.data, dangqian.nonce) !== dangqian.hash) {
                youxiao = false;
                yuanyin = '本块哈希与载荷不匹配（数据被篡改）';
            } else if (!this.jiaoyanNandu(dangqian.hash)) {
                youxiao = false;
                yuanyin = '哈希不满足工作量证明难度';
            }

            if (!youxiao) {
                quanbuYouxiao = false;
            }
            xiangqing.push({ index: dangqian.index, hash: dangqian.hash, valid: youxiao, yuanyin });
        }

        return {
            valid: quanbuYouxiao,
            blockCount: this.blockchain.length,
            latestIndex: this.latestBlock.index,
            latestHash: this.latestBlock.hash,
            nandu: this.nandu,
            xiangqing
        };
    }

    /**
     * 用网络中最长且合法的链替换本地链
     */
    tihuanLian(xinLian) {
        const guifanLian = xinLian.map((xiang) => Block.fromJSON(xiang));
        if (guifanLian.length > this.blockchain.length && this.jiaoyanZhengTiaoLian(guifanLian)) {
            this.blockchain = guifanLian;
            this.baocun();
            console.log('+++++++++++', `本地区块链已被最长链替换，当前块高: ${this.latestBlock.index}`);
            this.emit('chain', { blockCount: guifanLian.length, latestHash: this.latestBlock.hash });
            return true;
        }
        return false;
    }
}

module.exports = Blockchain;
