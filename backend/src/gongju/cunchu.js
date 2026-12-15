const fs = require('fs');
const path = require('path');

/**
 * 本地数据存储：商品档案、单证记录、凭证记录、审计日志、账号
 * 统一放在 backend/data 下，JSON 文件，原子写入
 */
const SHUJU_MULU = path.join(__dirname, '..', '..', 'data');
const SHANGCHUAN_MULU = path.join(__dirname, '..', '..', 'uploads');

function querenMuluCunzai(muluLujing) {
    if (!fs.existsSync(muluLujing)) {
        fs.mkdirSync(muluLujing, { recursive: true });
    }
}

querenMuluCunzai(SHUJU_MULU);
querenMuluCunzai(SHANGCHUAN_MULU);

function duquShuju(wenjianMing, morenZhi) {
    const lujing = path.join(SHUJU_MULU, wenjianMing);
    if (!fs.existsSync(lujing)) {
        return JSON.parse(JSON.stringify(morenZhi));
    }
    try {
        const neirong = fs.readFileSync(lujing, 'utf8');
        if (!neirong.trim()) {
            return JSON.parse(JSON.stringify(morenZhi));
        }
        return JSON.parse(neirong);
    } catch (err) {
        console.log('=-=-=-=-=-=', `读取数据文件 ${wenjianMing} 失败:`, err.message);
        return JSON.parse(JSON.stringify(morenZhi));
    }
}

function baocunShuju(wenjianMing, shuju) {
    querenMuluCunzai(SHUJU_MULU);
    const lujing = path.join(SHUJU_MULU, wenjianMing);
    const linshi = `${lujing}.tmp`;
    fs.writeFileSync(linshi, JSON.stringify(shuju, null, 2), 'utf8');
    fs.renameSync(linshi, lujing);
    return shuju;
}

/**
 * 读取「列表型」数据文件，异常结构一律回退为空数组
 */
function duquLiebiao(wenjianMing) {
    const shuju = duquShuju(wenjianMing, []);
    return Array.isArray(shuju) ? shuju : [];
}

/**
 * 生成业务主键：前缀 + 日期 + 随机位
 */
function shengchengBianhao(qianzhui) {
    const shijian = new Date();
    const nian = shijian.getFullYear();
    const yue = String(shijian.getMonth() + 1).padStart(2, '0');
    const ri = String(shijian.getDate()).padStart(2, '0');
    const suiji = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `${qianzhui}-${nian}${yue}${ri}-${suiji}`;
}

module.exports = {
    SHUJU_MULU,
    SHANGCHUAN_MULU,
    querenMuluCunzai,
    duquShuju,
    baocunShuju,
    duquLiebiao,
    shengchengBianhao
};
