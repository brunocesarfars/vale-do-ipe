# Biblioteca (Livros para Ler Juntos)
Aplicativo em https://brunocesarfars.github.io/vale-do-ipe/biblioteca/
- `src/` código, `pub/` tela e arquivos fixos, `monta.sh` gera o pacote publicado (npm: firebase, esbuild).
- `regras.modelo.json` + `node regras.js CODIGO` geram as regras do Realtime Database. O código da lista **não** pode entrar neste repositório, que é público.
- Banco: projeto `pulpito-6c835`, Realtime Database, caminho `/biblioteca`. Os sermões do Púlpito ficam no Firestore, separados.
