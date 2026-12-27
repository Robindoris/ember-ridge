#!/bin/sh
set -eu
blood build --emit cdylib --target wasm32 --release -o game.wasm
{
  cat screen.html
  printf '<script>const binary="%s";\n' "$(base64 -w0 game.wasm)"
  for name in atlas mesa rock blast rockets; do
    printf "const %s=new Image();%s.src='data:image/webp;base64,%s';\n" "$name" "$name" "$(base64 -w0 "$name.webp")"
  done
  for name in engine cannon impact; do
    printf "const %s=new Audio('data:audio/mpeg;base64,%s');\n" "$name" "$(base64 -w0 "$name.mp3")"
  done
  printf "const modelBytes='%s';\n" "$(base64 -w0 models.gz)"
  cat renderer.js effects.js damage.js chassis.js display.js
  echo '</script>'
} > index.html
