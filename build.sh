#!/bin/sh
set -eu
if [ "${1:-}" != "--reuse-wasm" ]; then
 blood build --emit cdylib --target wasm32 --release -o game.wasm
fi
{
  cat screen.html
  echo '<script>/*! Tone.js 15.1.22'
  cat vendor/tone/LICENSE.md
  echo '*/'
  cat vendor/tone/Tone.js.LICENSE.txt
  sed '/^\/\/# sourceMappingURL=/d' vendor/tone/Tone.js
  echo '</script>'
  printf '<script>const binary="%s";\n' "$(base64 -w0 game.wasm)"
  for name in atlas mesa rock blast rockets; do
    printf "const %s=new Image();%s.src='data:image/webp;base64,%s';\n" "$name" "$name" "$(base64 -w0 "$name.webp")"
  done
  for name in engine cannon impact; do
    printf "const %s='%s';\n" "$name" "$(base64 -w0 "$name.mp3")"
  done
  printf "const modelBytes='%s';\n" "$(base64 -w0 models.gz)"
  printf "const arsenalBytes='%s';\n" "$(base64 -w0 arsenal.gz)"
  cat renderer.js effects.js damage.js chassis.js combat.js arsenal.js aiming.js display.js sound.js campaign.js
  echo '</script>'
} > index.html
