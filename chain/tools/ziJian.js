/**
 * 链端自检：npm test
 * 覆盖：创世区块校验、挖矿、持久化恢复、篡改检测
 */
const path = require('path');
const fs = require('fs');
const Blockchain = require('../src/Blockchain.js');
const Block = require('../src/Block.js');

const linshiLujing = path.join(__dirname, '..', 'data', 'zijian-tmp.json');

function qingli() {
    if (fs.existsSync(linshiLujing)) {
        fs.unlinkSync(linshiLujing);
    }
}

let shibai = 0;
function jiancha(mingcheng, tiaojian) {
    if (tiaojian) {
        console.log(`  ✔ ${mingcheng}`);
    } else {
        shibai++;
        console.log(`  ✘ ${mingcheng}`);
    }
}

console.log('链端自检开始');
qingli();

const lian = new Blockchain(linshiLujing);
jiancha('创世区块校验通过', lian.jiaoyanXiangqing().valid === true);

const qukuai = lian.mine({ suyuanMa: 'FTP-TEST-0001', huanjie: 'chuchang_beian', caozuoJuese: 'gongyingshang' });
jiancha('挖矿出块且难度满足', qukuai.index === 1 && qukuai.hash.startsWith('000'));
jiancha('新区块入链后整链合法', lian.jiaoyanXiangqing().valid === true);

const lian2 = new Blockchain(linshiLujing);
jiancha('重启后从本地账本恢复', lian2.blockchain.length === 2 && lian2.jiaoyanXiangqing().valid === true);

// 篡改检测：改掉区块载荷后，哈希重算应失败
const beifen = JSON.stringify(lian2.blockchain[1].data);
lian2.blockchain[1].data = { suyuanMa: 'FTP-TEST-0001', huanjie: 'haiguan_fangxing', caozuoJuese: 'haiguan' };
const jiaoyan = lian2.jiaoyanXiangqing();
jiancha('篡改载荷后链校验失败', jiaoyan.valid === false);
jiancha('篡改定位到区块 #1', jiaoyan.xiangqing.find((xiang) => xiang.index === 1)?.valid === false);
lian2.blockchain[1].data = JSON.parse(beifen);
jiancha('还原后链恢复合法', lian2.jiaoyanXiangqing().valid === true);

// 拒绝非法区块入链
let jujue = false;
try {
    lian2.tianjiaQukuai(new Block(2, '0x00', Date.now(), { a: 1 }, 'deadbeef', 0));
} catch (err) {
    jujue = true;
}
jiancha('非法区块被拒绝入链', jujue === true);

qingli();
console.log(shibai === 0 ? '自检全部通过' : `自检失败 ${shibai} 项`);
process.exit(shibai === 0 ? 0 : 1);
