@echo off
chcp 65001 >nul
title ChainTrace-qidong
cd /d "%~dp0"

echo [1/7] 启动存证链节点 1 · 海外供应商 (P2P 3727 / API 3101)
start "1-gongyingshang" cmd /k "cd /d %~dp0chain && npm run node:gongyingshang"
timeout /t 3 /nobreak >nul

echo [2/7] 启动存证链节点 2 · 保税物流仓 (P2P 3728 / API 3102)
start "2-wuliu" cmd /k "cd /d %~dp0chain && npm run node:wuliu"
timeout /t 3 /nobreak >nul

echo [3/7] 启动存证链节点 3 · 自贸港海关 (P2P 3729 / API 3103)
start "3-haiguan" cmd /k "cd /d %~dp0chain && npm run node:haiguan"
timeout /t 3 /nobreak >nul

echo [4/7] 启动凭证合约链 (Hardhat 8546)
start "4-hardhat" cmd /k "cd /d %~dp0contracts && npx hardhat node --port 8546"
timeout /t 8 /nobreak >nul

echo [5/7] 部署凭证合约（执行完自动关闭）
start "5-deploy" cmd /c "cd /d %~dp0contracts && npx hardhat run scripts/deploy.js --network localhost"
timeout /t 8 /nobreak >nul

echo [6/7] 启动业务后端 (4100)
start "6-backend" cmd /k "cd /d %~dp0backend && npm start"
timeout /t 4 /nobreak >nul

echo [7/7] 启动前端 (5273)
start "7-frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 8 /nobreak >nul

echo 正在打开浏览器...
start "" http://127.0.0.1:5273
echo.
echo 全部服务已启动。本窗口可以直接关闭，不影响已启动的服务。
echo 登录账号：gongyingshang / wuliu / haiguan / jianguan，默认密码 123456
pause
