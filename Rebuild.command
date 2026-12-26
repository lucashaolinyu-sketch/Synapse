#!/bin/zsh
set -e
cd "$(dirname "$0")"
python3 build.py
echo '已生成 docs/index.html。请检查网页后再提交更新。'
