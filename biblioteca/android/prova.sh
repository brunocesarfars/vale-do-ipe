#!/bin/bash
# Abre o aplicativo num Android de verdade (emulado) e fotografa cada passo.
mkdir -p saida; P=com.brunocesarfars.biblioteca
foto(){ adb exec-out screencap -p > saida/$1.png; }
toca(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml /tmp/u.xml >/dev/null 2>&1; python3 - "$1" <<'PY' > /tmp/xy
import re,sys
s=open('/tmp/u.xml',encoding='utf-8').read()
for n in re.findall(r'<node [^>]*>',s):
    t=re.search(r' text="([^"]*)"',n).group(1) or re.search(r'content-desc="([^"]*)"',n).group(1)
    if t.strip()==sys.argv[1]:
        a,b,c,d=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups());print((a+c)//2,(b+d)//2);break
PY
echo "toque '$1' em $(cat /tmp/xy)"; [ -s /tmp/xy ] && adb shell input tap $(cat /tmp/xy); }
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n $P/.Tela; sleep 20; foto 1-abre
toca Bruno; sleep 4; foto 2-conta
toca "Entrar com o Google"; sleep 8; foto 3-google
adb shell input keyevent 4; sleep 4; foto 4-voltou
adb shell input keyevent 4; sleep 3; foto 5-lista
adb shell am force-stop $P; adb shell svc wifi disable; adb shell svc data disable; sleep 5
adb shell am start -W -n $P/.Tela; sleep 12; foto 6-sem-internet-segunda-vez
adb shell pm clear $P; adb shell am start -W -n $P/.Tela; sleep 8; foto 7-sem-internet-primeira-vez
adb shell svc wifi enable; adb shell svc data enable; sleep 12; toca Recarregar; sleep 12; foto 8-recarregou
adb logcat -d | grep -E "AndroidRuntime|FATAL|chromium|CredMan|$P" | tail -150 > saida/registro.txt
adb shell dumpsys webviewupdate | grep -i "current" >> saida/registro.txt
exit 0
