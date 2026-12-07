#!/bin/bash
# Runs every measurement one after another (never two at once), with a pause between sites so the reference site is not hammered.
cd "$(dirname "$0")/.."
mkdir -p data/perf
NCENV=(MENU='button.hamburger' BAG='button[aria-label="Panier"]' CLOSE_MENU='#DrawerMenu button[aria-label*="Fermer"], #DrawerMenu [class*="close"]' CLOSE_BAG='#moonbundle-cart-drawer [class*="close"]' POPUP_OPEN='.ncp.is-open' POPUP_CLOSE='button.ncp-fermer')
HENV=(MENU='[data-drawer-open="MenuDrawer"]' BAG='#CartToggle')
run() { # label url kind runs  + env from $E
  echo "=== $1 $3 $(date +%T)"; env "${E[@]}" timeout 900 node tools/perf.js "$1" "$2" "$3" "$4" > "data/perf/$1-$3.log" 2>&1; echo "exit $? $(tail -c 300 data/perf/$1-$3.log | head -c 0)"; }
case "$1" in
  hide)
    E=("${HENV[@]}")
    for k in d p; do
      run hide-home http://localhost:4300/ $k 3
      run hide-collection http://localhost:4300/collections/all $k 3
      run hide-product http://localhost:4300/products/kimono-signature $k 3
    done ;;
  live)
    E=("${HENV[@]}")
    for k in d p; do run live-home https://YOUR-STORE.myshopify.com/ $k 3; sleep 5; done ;;
  nc-home)
    E=("${NCENV[@]}")
    run nc-home 'https://noclout.fr/?country=FR' d 3; sleep 25
    run nc-home 'https://noclout.fr/?country=FR' p 3 ;;
  nc-inner)
    E=("${NCENV[@]}")
    run nc-collection 'https://noclout.fr/collections/all?country=FR' d 2; sleep 25
    run nc-collection 'https://noclout.fr/collections/all?country=FR' p 2; sleep 25
    run nc-product 'https://noclout.fr/products/darker-zip?country=FR' d 2; sleep 25
    run nc-product 'https://noclout.fr/products/darker-zip?country=FR' p 2 ;;
esac
echo "=== finished $1 $(date +%T)"
