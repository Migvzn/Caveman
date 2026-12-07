#!/bin/bash
# Second series, run once the first measurements are finished: one thing at a time.
cd "$(dirname "$0")/.."
step() { echo "=== $1 $(date +%T)"; shift; "$@"; echo "exit $?"; }
H=(SEARCH='[data-drawer-open="SearchDrawer"]' BAG='#CartToggle')
case "$1" in
  hide)
    step "hide header" bash -c 'timeout 120 node tools/hide4.js > data/hide4.log 2>&1'
    for p in "hide-home http://localhost:4300/" "hide-collection http://localhost:4300/collections/all" "hide-product http://localhost:4300/products/kimono-signature"; do
      set -- $p; step "perf $1 d (again, with search)" bash -c "env SEARCH='[data-drawer-open=\"SearchDrawer\"]' BAG='#CartToggle' timeout 400 node tools/perf.js $1 $2 d 3 > data/perf/$1-d.log 2>&1"
    done
    step "cov hide-home" bash -c 'timeout 120 node tools/cov.js hide-home http://localhost:4300/ d > data/perf/cov-hide-home.log 2>&1'
    step "cov hide-product" bash -c 'timeout 120 node tools/cov.js hide-product http://localhost:4300/products/kimono-signature d > data/perf/cov-hide-product.log 2>&1'
    step "resp hide" bash -c 'timeout 300 node tools/resp.js hide > data/resp-hide.log 2>&1' ;;
  nc)
    step "nc phone product page" bash -c 'PDP=/products/darker-zip timeout 290 node tools/nc4a.js p > data/nc4a-p.log 2>&1'; sleep 20
    step "nc phone purchase path" bash -c 'ONLY=popup,gallery,zoom,size,guide,accordion,add,qty,cleanup timeout 290 node tools/nc4b.js p > data/nc4b-p.log 2>&1'; sleep 20
    step "cov nc-home" bash -c "timeout 200 node tools/cov.js nc-home 'https://noclout.fr/?country=FR' d > data/perf/cov-nc-home.log 2>&1"; sleep 20
    step "cov nc-product" bash -c "timeout 200 node tools/cov.js nc-product 'https://noclout.fr/products/darker-zip?country=FR' d > data/perf/cov-nc-product.log 2>&1"; sleep 20
    step "resp nc" bash -c 'timeout 560 node tools/resp.js nc > data/resp-nc.log 2>&1' ;;
esac
echo "=== finished $1 $(date +%T)"
