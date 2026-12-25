#!/usr/bin/env bash
# Rebuild the model files end to end, every layer in the registry (M15 plan decision 3):
#   1. scripts/models/build-plan.ts  -> the layers with a build.json, registry order
#   2. Blender (one Python run)      -> $BUILD/<stem>-{high,low}.glb + manifests in $MANIFESTS
#      (scripts/blender/build_layer.py; a layer whose source is a generator runs that instead)
#   3. gltfpack                      -> $OUT/<stem>-{high,low}.glb (scripts/compress-models.sh, -vp from build.json)
#   4. check-models                  -> the packed files against the new manifests (an outside
#      $OUT or $MANIFESTS starts as a copy of the committed files, for a `--layer` run)
# Usage: npm run build-models [-- --layer <id> …] [-- --ao cycles|raycast] [-- --write-manifests]
#   --layer <id>        only these layers (repeatable; a layer builds all its files, overlays included)
#   --ao <method>       override every build.json's ao.method
#   --write-manifests   write the manifests to assets/build (default: $BUILD/manifests, so a
#                       rebuild can't overwrite the committed ones)
#   BUILD=<dir>         uncompressed build (default .cache/build)
#   OUT=<dir>           packed files (default public/models)
#   MANIFESTS=<dir>     manifests (default $BUILD/manifests; --write-manifests wins)
#   SKV_REGISTRY=fixture  the test registry (the fixture's widgets: `--layer widgets`)
# A parity run (M15 plan decision 1):
#   P=.cache/parity/x; BUILD=$P/build OUT=$P/models MANIFESTS=$P/manifests npm run build-models
#   npm run models:parity -- $P
# Needs `bash scripts/setup-blender.sh` first (bpy venv + pinned source) for any Blender layer.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=".cache/z-anatomy/Z-Anatomy/Startup.blend"
BUILD="${BUILD:-.cache/build}"
OUT="${OUT:-public/models}"
MANIFESTS="${MANIFESTS:-$BUILD/manifests}"
PLAN_ARGS=()
PY_ARGS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --layer) PLAN_ARGS+=(--layer "$2"); shift 2 ;;
    --ao) PY_ARGS+=(--ao "$2"); shift 2 ;;
    --write-manifests) MANIFESTS="assets/build"; shift ;;
    *) echo "build-models: unknown argument $1" >&2; exit 2 ;;
  esac
done
mkdir -p "$BUILD" "$MANIFESTS" "$OUT"
# check-models reads every file: start an outside directory from the committed
# files, so a `--layer` run is checked against the rest as they are (membership reads the centrelines too)
[ "$(realpath "$MANIFESTS")" = "$(realpath assets/build)" ] || cp assets/build/manifest*.json assets/build/centrelines-*.json "$MANIFESTS"/
[ "$(realpath "$OUT")" = "$(realpath public/models)" ] || cp public/models/*.glb "$OUT"/
PLAN="$BUILD/plan.json"
mapfile -t LINES < <(npx tsx scripts/models/build-plan.ts "${PLAN_ARGS[@]}" --json "$PLAN")
[ ${#LINES[@]} -gt 0 ] || { echo "build-models: no layers to build" >&2; exit 1; }
printf '%s\n' "${LINES[@]}"

BLEND=0
for line in "${LINES[@]}"; do [ "${line%%$'\t'*}" = blend ] && BLEND=1; done
if [ "$BLEND" = 1 ]; then
  .cache/venv/bin/python -I scripts/blender/build_layer.py "$SRC" "$BUILD" --plan "$PLAN" \
    --manifest-dir "$MANIFESTS" "${PY_ARGS[@]}" 2>&1 \
    | tee "$BUILD/log.txt" | grep -E '^\[build\]|FAILED|Error'
  test "${PIPESTATUS[0]}" -eq 0
fi

# A new region-chunked layer's first build (M21 DZ): its structures have no home
# coarse region yet, and the splitter needs one. Place them from the raw build
# (--from-build), pack, then place them again from the packed chunks.
PLACED=0
for line in "${LINES[@]}"; do
  IFS=$'\t' read -r kind id config extra stems <<<"$line"
  [ "$kind" = blend ] || continue
  for stem in $stems; do
    status=0
    npx tsx scripts/models/chunk-homes.ts "$stem" || status=$?
    [ "$status" = 0 ] && continue
    [ "$status" = 3 ] || exit "$status"
    [ "$PLACED" = 1 ] && continue
    npx tsx scripts/regions/volumes.ts --from-build "$BUILD"
    npx tsx scripts/regions/membership.ts --from-build "$BUILD" --manifests "$MANIFESTS"
    PLACED=1
  done
done

GENERATED=0
for line in "${LINES[@]}"; do
  IFS=$'\t' read -r kind id config extra stems <<<"$line"
  if [ "$kind" = generator ]; then
    npx tsx "$extra"   # writes and packs its own files (the fixture's generate.ts)
    GENERATED=1
  else
    # shellcheck disable=SC2086 # stems are space-separated words
    OUT="$OUT" VP="$extra" bash scripts/compress-models.sh "$BUILD" $stems
  fi
done
# homes placed from the raw build: place them again from the packed chunks
# (quantisation can move a vertex across a boundary; check-models then fails)
if [ "$PLACED" = 1 ]; then
  if [ "$(realpath "$OUT")" = "$(realpath public/models)" ]; then npm run -s regions
  else echo "build-models: homes placed from $BUILD; run npm run regions once the packed files are in public/models" >&2; fi
fi
# the registry's real files; then, for a generator layer, the test registry's own (where it wrote them)
[ "$BLEND" = 0 ] || env -u SKV_REGISTRY npx tsx scripts/check-models.ts --models "$OUT" --manifests "$MANIFESTS"
[ "$GENERATED" = 0 ] || npx tsx scripts/check-models.ts
