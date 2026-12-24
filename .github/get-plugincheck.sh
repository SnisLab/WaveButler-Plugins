#!/bin/sh
# Downloads the program that checks plugins exactly as the bot loads them.
set -e
sum=6fd7301ef599df55f817b74067ad36be330fecba3b10356ca33c63c7671b4780
curl -fsSL -o "$1" "https://github.com/SnisLab/wavebutler-plugins/releases/download/plugincheck-1/plugincheck-linux-amd64"
echo "$sum  $1" | sha256sum -c -
chmod +x "$1"
