const fs = require('fs');
const path = require('path');

/**
 * 确保目录存在，不存在时递归创建
 */
function querenMuluCunzai(muluLujing) {
    if (!fs.existsSync(muluLujing)) {
        fs.mkdirSync(muluLujing, { recursive: true });
    }
}

/**
 * 从本地 JSON 文件读取账本；文件不存在、为空或解析失败时返回 null
 */
function duquZhangben(wenjianLujing) {
    if (!wenjianLujing || !fs.existsSync(wenjianLujing)) {
        return null;
    }
    try {
        const neirong = fs.readFileSync(wenjianLujing, 'utf8');
        if (!neirong.trim()) {
            return null;
        }
        const qukuaiShuzu = JSON.parse(neirong);
        if (!Array.isArray(qukuaiShuzu) || qukuaiShuzu.length === 0) {
            return null;
        }
        return qukuaiShuzu;
    } catch (err) {
        console.log('=-=-=-=-=-=', '读取本地账本失败:', err.message);
        return null;
    }
}

/**
 * 把账本写入本地 JSON 文件（原子写入：先写临时文件再改名，避免写一半被读到）
 */
function baocunZhangben(wenjianLujing, qukuaiShuzu) {
    if (!wenjianLujing) {
        return;
    }
    querenMuluCunzai(path.dirname(wenjianLujing));
    const linshiLujing = `${wenjianLujing}.tmp`;
    fs.writeFileSync(linshiLujing, JSON.stringify(qukuaiShuzu, null, 2), 'utf8');
    fs.renameSync(linshiLujing, wenjianLujing);
}

module.exports = {
    querenMuluCunzai,
    duquZhangben,
    baocunZhangben
};
