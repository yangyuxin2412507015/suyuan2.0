# 链溯 ChainTrace · 自贸港跨境电商溯源与存证平台（Pro Max）

在两个课程项目基础上做的增强版：**自写 Node.js 联盟链**负责溯源存证，**Solidity 智能合约**负责凭证签发与区块锚定，业务后端做账号权限与签名，前端是 Vue 3 深色控制台。

| 端 | 技术栈 | 目录 |
| --- | --- | --- |
| 区块链端（存证链） | Node.js 原生实现 P2P 联盟链（`.js`） | `chain/` |
| 区块链端（凭证链） | Solidity 0.8.24 + Hardhat（`.sol`） | `contracts/` |
| 后端 | Node.js + Express + ethers v6（`.js`） | `backend/` |
| 前端 | Vue 3 + Vite + Element Plus（`.vue`） | `frontend/` |

## 一、整体架构

```
                    ┌──────────────── 前端 Vue3 深色控制台 ────────────────┐
                    │  总览 · 监控 · 录入 · 溯源 · 凭证 · 审计 · 账号 · 登录  │
                    └───────────────┬────────────────────────────────────┘
                                    │ REST + SSE（/api 代理）
                    ┌───────────────▼────────────────────────────────────┐
                    │  业务后端 Express 4100                                │
                    │  登录鉴权 · 角色权限 · Ed25519 签名 · 审计日志 · 报告   │
                    └───────┬───────────────────────────────┬────────────┘
                            │ HTTP                          │ ethers
        ┌───────────────────▼──────────────┐   ┌────────────▼─────────────┐
        │ 存证联盟链（自写 .js，三节点 P2P） │   │ 凭证合约链（Hardhat .sol） │
        │ 3727/3101 供应商 · 3728/3102 物流 │   │ 8546                      │
        │ 3729/3103 海关 · 账本落盘 + SSE  │   │ 凭证签发 · 区块哈希锚定   │
        └──────────────────────────────────┘   └──────────────────────────┘
                     双链互证：存证链区块哈希 → 锚定写入凭证合约
```

## 二、端口

| 服务 | 端口 | 说明 |
| --- | --- | --- |
| 存证链节点 1（海外供应商） | P2P 3727 / API 3101 | |
| 存证链节点 2（保税物流仓） | P2P 3728 / API 3102 | |
| 存证链节点 3（自贸港海关） | P2P 3729 / API 3103 | |
| 凭证合约链（Hardhat） | 8546 | 避开其它项目默认的 8545 |
| 业务后端 | 4100 | |
| 前端开发服务器 | 5273 | 避开其它项目的 5173 |

## 三、启动

依赖已安装。**最简单：双击 `qidong.bat`**，它会按顺序拉起 7 个窗口并打开浏览器。

手动启动（7 个终端，顺序不能乱）：

```bash
# 1 存证链节点 1
cd chain && npm run node:gongyingshang
# 2 存证链节点 2
cd chain && npm run node:wuliu
# 3 存证链节点 3
cd chain && npm run node:haiguan
# 4 凭证合约链
cd contracts && npx hardhat node --port 8546
# 5 部署凭证合约（执行完可关闭）
cd contracts && npx hardhat run scripts/deploy.js --network localhost
# 6 业务后端
cd backend && npm start
# 7 前端
cd frontend && npm run dev
```

浏览器打开 <http://127.0.0.1:5273>（vite 只监听 127.0.0.1，不要用 localhost）。

### 登录账号

**课程设计小组成员（账号为姓名，密码为学号）**

| 账号 | 姓名 | 学号（即密码） | 角色 | 权限 |
| --- | --- | --- | --- | --- |
| `孙和彤` | 孙和彤 | 2412507017 | 海外供应商 | 可写：建档、出厂备案、海外离港发货 |
| `盖英杰` | 盖英杰 | 2412507013 | 海外供应商 | 可写：建档、出厂备案、海外离港发货 |
| `王慧` | 王慧 | 2412507016 | 保税物流仓 | 可写：国际海运、保税入库、温控巡检 |
| `杨雨欣` | 杨雨欣 | 2412507015 | 保税物流仓 | 可写：国际海运、保税入库、温控巡检 |
| `刘千赫` | 刘千赫 | 2412507018 | 自贸港海关 | 可写：报关单证核验、海关查验放行、单证存证 |
| `徐浩然` | 徐浩然 | 2412507037 | 监管方 | 只读：查询、核验、导出报告 |

**角色演示账号（密码均为 `123456`）**

| 账号 | 姓名 | 角色 | 权限 |
| --- | --- | --- | --- |
| `gongyingshang` | 张伟 | 海外供应商 | 可写：建档、出厂备案、海外离港发货 |
| `wuliu` | 李娜 | 保税物流仓 | 可写：国际海运、保税入库、温控巡检 |
| `haiguan` | 王强 | 自贸港海关 | 可写：报关单证核验、海关查验放行、单证存证 |
| `jianguan` | 赵敏 | 监管方 | 只读：查询、核验、导出报告 |

账号定义在 `backend/src/peizhi.js`，启动时与 `backend/data/users.json` 幂等合并：缺的自动补上，已有的不覆盖密码哈希（改过密码依然有效）。

登录页左栏展示三亚学院校徽（`frontend/public/sanya-xiaohui.png`）与课程信息，侧边栏底部有小号校徽与「三亚学院 · 数字经济课程设计」标识。

### 灌入演示数据

```bash
cd backend && npm run shuju
```

幂等：已有的环节不会重复写入，只补齐缺失的单证、凭证与锚定。

## 四、功能

| 页面 | 说明 |
| --- | --- |
| 登录 | 左右两栏：左栏校徽 + 课程信息 + 成员名单，右栏账号密码登录（JWT）、演示账号一键填入、主题切换 |
| 运行总览 | 6 项 KPI、近 7 日上链趋势、环节分布、节点拓扑、实时活动流、凭证合约概况 |
| 联盟链监控 | 三节点卡片（块高 / 邻居 / 校验 / 手动同步）、拓扑图、逐块校验明细、区块账本（展开看 JSON、点击看抽屉详情） |
| 跨境流转与存证 | 批次建档、流转事件上链（角色决定可写环节）、单证上传存证、批次档案管理 |
| 溯源查询与验真 | 全链路时间轴（逐笔校验哈希与 Ed25519 签名）、二维码、单证验签与原件核验、导出核验报告 |
| 凭证中心 | 凭证合约概况、签发链上凭证、锚定存证链区块、合约核验 |
| 审计日志 | 谁在何时做了什么、结果如何，可按角色与账号筛选 |
| 账号与设置 | 当前身份、修改密码、深浅主题切换、系统账号列表 |

全局能力：`Ctrl + K` 命令面板（搜索页面与批次）、SSE 实时事件流、深色 / 浅色主题。

## 五、核心机制

1. **存证链**：区块哈希 `sha256(index | previousHash | timestamp | JSON.stringify(data) | nonce)`，难度 3 个前导 0；创世区块固定；账本落盘为 JSON，重启自动恢复并逐块校验。
2. **角色权限**：登录账号决定可写环节，供应商写不了「海关放行」；监管方只读。越权请求被后端拒绝并记入审计日志。
3. **Ed25519 签名**：每条上链数据的 `qianming` 字段是「除 qianming 外全部字段」的签名值，溯源页逐笔验签。
4. **单证存证**：原件留链下 `backend/uploads/`，SHA-256 指纹随数据上链；核验时重算指纹与链上比对。
5. **双链互证**：凭证合约的 `anchor(blockIndex, blockHash)` 把存证链区块哈希写入合约；`verifyAnchor` 可反查存证链是否被篡改。
6. **凭证**：溯源指纹 `keccak256(abi.encodePacked(suyuanMa, 区块哈希))`，签发时绑定批次在存证链上的最新区块，合约上可独立核验。

## 六、接口概览

| 模块 | 路径 |
| --- | --- |
| 认证 | `POST /api/auth/denglu`、`GET /api/auth/me`、`PUT /api/auth/mima` |
| 批次 | `GET/POST /api/pici`、`PUT/DELETE /api/pici/:suyuanMa` |
| 溯源 | `POST /api/suyuan/shijian`、`GET /api/suyuan/:suyuanMa`、`GET /api/suyuan/huizong` |
| 单证 | `POST /api/danzheng/shangchuan`、`POST /api/danzheng/heyan`、`GET /api/danzheng/yanzheng/:bianhao`、`GET /api/danzheng/xiazai/:bianhao` |
| 节点 | `GET /api/jiedian/zhuangtai`、`/qukuai`、`/jiaoyan`、`POST /api/jiedian/tongbu/:juese` |
| 凭证 | `GET /api/pingzheng/hetong`、`POST /api/pingzheng/qianfa`、`GET /api/pingzheng/yanzheng`、`POST /api/pingzheng/maoding` |
| 统计与审计 | `GET /api/tongji/gaikuang`、`GET /api/shenji/log`、`GET /api/shenji/huodong` |
| 报告 | `GET /api/baogao/:suyuanMa`（HTML，可另存 PDF） |
| 实时 | `GET /api/events`（SSE） |

## 七、自检与测试

```bash
cd chain && npm test                 # 链端自检：挖矿、恢复、篡改检测、拒绝非法区块
cd contracts && npx hardhat test     # 凭证合约 6 项单元测试
cd backend && npm run ceshi          # 后端接口冒烟测试（需后端已启动）
```

## 八、常见问题

1. **凭证功能报「合约不可用」**：确认 `hardhat node` 在运行且已重新部署合约。**每次重启 hardhat node 都会清空合约链状态，必须重新部署**。
2. **页面提示节点离线**：三个 `npm run node:*` 终端都要开着。
3. **端口被占用**：双击 `tingzhi.bat` 一键清理，或改 `chain/package.json`、`backend/src/peizhi.js`、`frontend/vite.config.js` 中的端口。
4. **想从零演示**：删除 `chain/data/*.json`、`backend/data/*.json`、`backend/uploads/*`、`contracts/artifacts` 后重启各服务。
5. **PowerShell 报「禁止运行脚本」**：把 `npm` / `npx` 换成 `npm.cmd` / `npx.cmd`，或把终端切成 Command Prompt。
