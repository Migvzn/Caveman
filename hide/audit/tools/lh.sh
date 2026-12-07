#!/bin/bash
# Lighthouse, run locally on both sites: phone profile (Lighthouse default, simulated slow 4G and 4x slower processor) and desktop preset.
# Nothing is sent to an outside measuring service. Reports: data/perf/lh-<label>-<form>.json
cd "$(dirname "$0")/.."
export CHROME_PATH=/opt/pw-browsers/chromium
LH=lh/node_modules/.bin/lighthouse
run() {
  for form in mobile desktop; do
    extra=""; [ "$form" = desktop ] && extra="--preset=desktop"
    timeout 300 $LH "$2" $extra --quiet --no-enable-error-reporting --output=json --output-path="data/perf/lh-$1-$form.json" \
      --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage" --only-categories=performance,accessibility,best-practices,seo \
      --max-wait-for-load=60000 > "data/perf/lh-$1-$form.log" 2>&1
    echo "$1 $form exit $? $(date +%T)"
    sleep "${PAUSE:-4}"
  done
}
case "$1" in
  hide) run hide-home http://localhost:4300/; run hide-product http://localhost:4300/products/kimono-signature ;;
  live) run live-home https://YOUR-STORE.myshopify.com/ ;;
  nc) PAUSE=20; run nc-home 'https://noclout.fr/?country=FR'; run nc-product 'https://noclout.fr/products/darker-zip?country=FR' ;;
esac
