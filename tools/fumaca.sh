#!/usr/bin/env bash
# Teste de fumaca da V1 compilada, sem o original: roda o lancador (OPENSTRUT.exe) como o
# atalho do pacote, com uma pasta de usuario vazia e um roteiro de teclas (SISTRUT_ROTEIRO):
# o gerenciador abre, "L{ENTER}" faz o CHAIN para o LAJE, "2" abre o submodulo LAJEGEOM,
# "9" volta ao LAJE e "{F2}" retorna ao gerenciador, onde o roteiro acaba (RT_FIM). Confere que:
#   - o lancador montou a pasta C: do usuario (SISTRUT.INI com EXEC40 e EXEC40/ com os INI);
#   - SISTRUT -> LAJE -> LAJEGEOM -> LAJE -> SISTRUT acontece sem erro nem pedido de drive A:/B:;
#   - as telas gravadas mostram o menu do LAJE, o LAJEGEOM e a volta ao gerenciador.
# Uso: tools/fumaca.sh [pasta dos EXE | OpenStrut V1.app] [limite em s, padrao 60]
#   pasta dos EXE: padrao build/ (ou a pasta instalada por um pacote)
#   .app (macOS): roda o executavel do app, que copia a V1 para ~/Library/Application
#                 Support/OpenStrut/V1 (na pasta de usuario do teste) e abre o lancador de la
# No Linux sem tela, rode sob xvfb-run. Exit 0 se tudo conferiu.
set -u
DIST="$(cd "$(dirname "$0")/.." && pwd)"
alvo="$(cd "${1:-$DIST/build}" && pwd)" || exit 2
lim="${2:-60}"
T="$(mktemp -d)"
case "$alvo" in
    *.app)
        lancador="$alvo/Contents/MacOS/OpenStrut-V1"
        bin="$T/usuario/Library/Application Support/OpenStrut/V1"
        ;;
    *)
        lancador="$alvo/OPENSTRUT.exe"
        bin="$alvo"
        ;;
esac
[ -f "$lancador" ] || { echo "fumaca: $lancador nao existe (rode tools/build.sh)" >&2; exit 2; }

# caminho para o programa: C:/... no Windows (Git Bash), o mesmo fora dele
nativo() { cygpath -m "$1" 2>/dev/null || echo "$1"; }
windows=0; command -v cygpath > /dev/null && windows=1

mkdir -p "$T/usuario" "$T/saida"
printf '%s\n' \
    "# fumaca: gerenciador -> LAJE -> LAJEGEOM -> LAJE -> SISTRUT (F2)" \
    "{ESPERA Configuracao}{TELA menu}L{ENTER}{ESPERA LAJES EM REGIME}{ESPERA escolha opcao}{TELA laje}" \
    "2{ESPERA Geometria do Painel}{ESPERA escolha opcao}{TELA lajegeom}" \
    "9{ESPERA LAJES EM REGIME}{ESPERA escolha opcao}" \
    "{F2}{PAUSA 1}{ENTER}{ESPERA Configuracao|60}{TELA volta}" > "$T/roteiro.txt"

# Pasta do usuario vazia: o lancador cria <usuario>/OpenStrut. Sem SISTRUT_C herdado.
unset SISTRUT_C SISTRUT_DATA SISTRUT_DATA_REF
if [ "$windows" = 1 ]; then USERPROFILE="$(cygpath -w "$T/usuario")"; export USERPROFILE; else export HOME="$T/usuario"; fi
SISTRUT_ROTEIRO="$(nativo "$T/roteiro.txt")"
SISTRUT_SAIDA="$(nativo "$T/saida")/"
SISTRUT_LOG="$(nativo "$T/saida")/log.txt"
export SISTRUT_ROTEIRO SISTRUT_SAIDA SISTRUT_LOG
log="$T/saida/log.txt"

"$lancador"
rc=$?

# A cadeia acabou quando a ultima linha do log e "SISTRUT: fim" (volta pelo F2 e fim do roteiro).
t=0
while [ "$t" -lt "$lim" ]; do
    tail -1 "$log" 2> /dev/null | tr -d '\r' | grep -q 'SISTRUT: fim$' && break
    sleep 1
    t=$((t + 1))
done

if [ "$t" -ge "$lim" ]; then
    # encerra o que sobrou, so os processos desta pasta de EXE
    if [ "$windows" = 1 ]; then
        powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { \$_.ExecutablePath -like '$(cygpath -w "$bin")\\*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force }"
    else
        pkill -f "$bin/" 2> /dev/null
    fi
fi

falhas=0
confere() {  # confere <descricao> <comando...>
    local d="$1"; shift
    if "$@" > /dev/null 2>&1; then echo "OK   $d"; else echo "FAIL $d"; falhas=$((falhas + 1)); fi
}
c="$T/usuario/OpenStrut"
tela_menu="$(ls "$T"/saida/telas/*_menu.txt 2> /dev/null | head -1)"
tela_laje="$(ls "$T"/saida/telas/*_laje.txt 2> /dev/null | head -1)"
tela_geom="$(ls "$T"/saida/telas/*_lajegeom.txt 2> /dev/null | head -1)"
tela_volta="$(ls "$T"/saida/telas/*_volta.txt 2> /dev/null | head -1)"
confere "lancador saiu com 0 (saiu com $rc)" test "$rc" -eq 0
confere "programas em $bin" test -f "$bin/SISTRUT.exe"
confere "pasta C: com SISTRUT/SISTRUT.INI" test -f "$c/SISTRUT/SISTRUT.INI"
confere "SISTRUT.INI aponta para C:\\SISTRUT\\EXEC40\\" env LC_ALL=C grep -Fq 'C:\SISTRUT\EXEC40\=DRIVE IMPLANTACAO' "$c/SISTRUT/SISTRUT.INI"
confere "pasta C: com SISTRUT/EXEC40/LAJE.INI" test -f "$c/SISTRUT/EXEC40/LAJE.INI"
confere "SISTRUT iniciou" grep -q 'SISTRUT: inicio' "$log"
confere "CHAIN do SISTRUT para o LAJE" grep -q 'SISTRUT: CHAIN .*LAJE\.exe' "$log"
confere "CHAIN do LAJE para o LAJEGEOM" grep -q 'LAJE: CHAIN .*LAJEGEOM\.exe' "$log"
confere "RUN do LAJE de volta ao SISTRUT (F2)" grep -q 'LAJE: RUN .*SISTRUT\.exe' "$log"
confere "SISTRUT voltou e terminou em ate $lim s" grep -q 'SISTRUT: fim' "$log"
confere "menu inicial mostra C:\\SISTRUT\\EXEC40\\" env LC_ALL=C grep -a -Fq 'C:\SISTRUT\EXEC40\' "$tela_menu"
confere "tela do LAJE com o menu do modulo" env LC_ALL=C grep -a -q 'LAJES EM REGIME DE RUPTURA' "$tela_laje"
confere "tela do LAJEGEOM aberta (sem pedir disquete)" env LC_ALL=C grep -a -q 'Geometria do Painel' "$tela_geom"
confere "volta ao gerenciador mostra C:\\SISTRUT\\EXEC40\\" env LC_ALL=C grep -a -Fq 'C:\SISTRUT\EXEC40\' "$tela_volta"
confere "sem erro nem pedido de drive A:/B: nas telas" bash -c '! LC_ALL=C grep -a -qiE "erro no processamento|Erro de Operacao|Modulo nao encontrado|Drive [AB]:|em [AB]:" "$1"/saida/telas/*.txt' _ "$T"

echo
echo "-- log"
tr -d '\r' < "$log" 2> /dev/null
if [ -n "$tela_laje" ]; then
    echo "-- tela $(basename "$tela_laje")"
    # a tela e CP437: LC_ALL=C para o tr e o sed do macOS aceitarem os bytes
    LC_ALL=C tr -d '\r' < "$tela_laje" | LC_ALL=C sed 's/ *$//' | grep -a -v '^$' | head -25
fi
echo
if [ "$falhas" -eq 0 ]; then
    rm -rf "$T"
    echo "fumaca: OK"
else
    echo "fumaca: $falhas falha(s) (arquivos em $T)"
    exit 1
fi
