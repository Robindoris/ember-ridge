#!/bin/sh
set -eu
magick montage fx??.png -tile 4x3 -geometry +0+0 -background none -quality 91 blast.webp
for name in atlas mesa rock; do
 magick "$name.png" -quality 91 "$name.webp"
done
magick rockets.png -quality 96 rockets.webp
