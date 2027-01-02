pkill -f servidor.cjs; cd /home/claude/fbs; (node servidor.cjs > /tmp/fb.log 2>&1 &); sleep 2; cd /home/claude/bib; python3 testes/ouvir.py 2>&1 | grep -v "agent-proxy" | cut -c1-600
