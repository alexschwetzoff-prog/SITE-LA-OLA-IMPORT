#!/usr/bin/env bash
# Prépare les vidéos B-roll de l'atelier : boucle sans coupure (fondu enchaîné entre la fin et le début), sans son,
# recadrées en 4:5, H.264 léger (< 2 Mo). Usage : scripts/media/preparer-videos.sh <dossier-des-originaux>
# Les originaux (WhatsApp) restent hors du dépôt. Sortie : public/media/*.mp4 + *.jpg (affiche).
set -euo pipefail
SRC="${1:?dossier des vidéos originales}"
OUT="$(cd "$(dirname "$0")/../.." && pwd)/public/media"
mkdir -p "$OUT"

# boucle <fichier> <nom> <début> <durée> <fondu>
boucle() {
  local f="$1" nom="$2" debut="$3" duree="$4" d="$5"
  local corps; corps=$(python3 -c "print($duree-$d)")
  local off; off=$(python3 -c "print($duree-2*$d)")
  ffmpeg -v error -y -ss "$debut" -t "$duree" -i "$f" -an -filter_complex "
    [0:v]crop=iw:iw*5/4,setsar=1,eq=contrast=1.06:saturation=1.12,unsharp=3:3:0.4,split[a][b];
    [a]trim=start=$d,setpts=PTS-STARTPTS[fin];
    [b]trim=end=$d,setpts=PTS-STARTPTS[debut];
    [fin][debut]xfade=transition=fade:duration=$d:offset=$off,format=yuv420p[v]" \
    -map "[v]" -c:v libx264 -preset slow -crf 27 -movflags +faststart -r 25 "$OUT/$nom.mp4"
  ffmpeg -v error -y -i "$OUT/$nom.mp4" -frames:v 1 -q:v 4 "$OUT/$nom.jpg"
}

boucle "$SRC/8d1796f2-WhatsApp_Video_2026-12-07_at_15.22.46.mp4"       atelier-dtf-accueil 3 10 1
boucle "$SRC/0019ed5c-WhatsApp_Video_2026-12-07_at_15.22.45_4.mp4"    impression-dtf     0 4.7 0.6
boucle "$SRC/36ab92c2-WhatsApp_Video_2026-12-07_at_15.22.44_5.mp4"    impression-uv      2 10 1
ls -la "$OUT"
