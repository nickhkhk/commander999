#!/bin/bash
# 將上一層嘅遊戲打包成 Mac 獨立程式，成品喺 mac/dist。要有 Python 3.9+ 同 Pillow（pip3 install pillow）
# Intel Mac 用：./build.sh --arch x64
set -e
cd "$(dirname "$0")"
rm -rf game && mkdir game
for n in index.html manifest.webmanifest css js lib tex data font icon; do cp -R "../$n" game/; done
python3 build_mac.py app.json --out dist "$@"
python3 verify.py "dist/999 指揮官.app" | tail -1
