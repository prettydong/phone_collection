#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
page='/?phone=5700'
# Reuse the running collection on the documented port when possible.
if curl -fsS --max-time 2 http://127.0.0.1:5175/eka2l1/SOURCE.txt 2>/dev/null | grep -q 'phone_collection\|EKA2L1-WEB powered by zixing'; then
  open "http://127.0.0.1:5175$page"
  exit 0
fi
echo '请保持此窗口打开，结束展示后按 Control+C 停止服务。'
exec npm run preview -- --port 5175 --open "$page"
