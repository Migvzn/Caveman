#!/bin/sh
# Assemble le site servi par Vercel dans public/ (lancé par Vercel à chaque déploiement, voir vercel.json) :
#   /           → VAYNORA House (dossier vaynora/)
#   /location/  → l'ancien site de location de voitures (fichiers à la racine du dépôt)
#   /booboule/  → la maquette BooBoule (dossier booboule/)
# Sur la branche de la maquette, l'aperçu Vercel ne sert que BooBoule, à la racine :
# c'est le lien envoyé à la marque, il ne doit rien montrer d'autre.
set -e
rm -rf public
mkdir -p public
if [ "$VERCEL_GIT_COMMIT_REF" = "claude/dazzling-galileo-v7mxjj" ]; then
  cp -R booboule/. public/
  rm -rf public/source
else
  mkdir -p public/location public/booboule
  cp -R vaynora/. public/
  cp -R index.html standalone.html styles.css script.js assets public/location/
  cp -R booboule/. public/booboule/
  rm -rf public/booboule/source
fi
echo "site assemblé dans public/ : $(find public -type f | wc -l) fichiers"
