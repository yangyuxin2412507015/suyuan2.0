@echo off
chcp 65001 >nul
for %%p in (3727 3728 3729 3101 3102 3103 8546 4100 5273) do (
  for /f "tokens=5" %%a in ('netstat -ano ^| findstr "LISTENING" ^| findstr ":%%p "') do (
    echo 关闭端口 %%p 对应进程 %%a
    taskkill /PID %%a /F >nul 2>&1
  )
)
echo 已尝试关闭全部服务端口。
pause
