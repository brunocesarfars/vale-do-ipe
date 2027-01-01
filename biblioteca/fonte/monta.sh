set -e; cd /home/claude/bib; node --check pub/sw.js; npx esbuild leitor/leitor.js --bundle --minify --target=chrome100 --format=iife --outfile=pub/leitor/leitor.js --log-level=error; rm -rf dist teste; cp -r pub dist; cp -r pub teste
npx esbuild src/app.js --bundle --minify --target=es2017 --format=iife --define:__TESTE__=false --outfile=dist/app.js --log-level=warning
npx esbuild src/app.js --bundle --target=es2017 --format=iife --define:__TESTE__=true --outfile=teste/app.js --log-level=warning
L=$(cat pub/leitor/*.js | sha256sum | cut -c1-10); sed -i "s/__L__/$L/" dist/sw.js teste/sw.js
V=$(cat dist/app.js dist/estilo.css dist/index.html | sha256sum | cut -c1-10); sed -i "s/__V__/$V/" dist/sw.js teste/sw.js dist/index.html teste/index.html; ls -la dist
