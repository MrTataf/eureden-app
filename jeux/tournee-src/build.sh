set -e
cd /home/claude/tournee; A=/home/claude/eureden-app; mkdir -p $A/jeux/tournee-src
npx esbuild src/jeu.js --bundle --minify --format=iife --target=es2021 --outfile=$A/jeux/tournee.js --legal-comments=none --log-level=warning
npx esbuild src/pn_jeu.js --bundle --minify --format=iife --target=es2021 --outfile=$A/jeux/panne.js --legal-comments=none --log-level=warning
cp tournee.html panne.html $A/; cp src/*.js $A/jeux/tournee-src/
ls -la $A/jeux/tournee.js
