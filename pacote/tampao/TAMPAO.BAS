' TAMPAO - tela no lugar dos modulos que o menu do gerenciador oferece mas que nao fazem
' parte do SISTRUT 4.0 (nao faz parte da retraducao). O tools/build.sh compila este fonte
' uma vez e grava a copia com o nome de cada modulo ausente (a lista TAMPOES do build.sh):
' PORTICO, GRELHA, TRELICA, DIAGRAMA, LDESENHO, LPLOTA, PDESENHO e PPLOTA.
'
' Sem ele, o CHAIN do gerenciador para esses modulos da erro 53 e a tela "Erro de Operacao"
' (no original tambem: a instalacao do 4.0 nao tem esses EXE). O gerenciador acha o tampao
' como acha os outros modulos (RT_ACHA_EXE do RT45, pasta do executavel), e o tampao:
'   1. le a pasta dos modulos da linha 5 da tela que o gerenciador deixou (como o LAJE);
'   2. diz que o modulo nao faz parte do 4.0 e espera uma tecla (ou a do roteiro);
'   3. volta ao gerenciador com RUN <pasta acima de EXEC40>\SISTRUT, como o F2 do LAJE.
' A versao web faz o mesmo em JavaScript (web/site/v1-nucleo.js, TAMPOES).
'$INCLUDE: '../../src-original/comum/RT45.BI'
'$INCLUDE: '../../src-original/comum/RT45GFX.BI'
DIM nome AS STRING, dirx AS STRING, k AS STRING, i AS INTEGER

' nome do modulo = nome deste executavel (PORTICO.exe -> PORTICO)
nome = COMMAND$(0)
FOR i = LEN(nome) TO 1 STEP -1
    IF MID$(nome, i, 1) = "\" OR MID$(nome, i, 1) = "/" THEN EXIT FOR
NEXT
nome = MID$(nome, i + 1)
IF UCASE$(RIGHT$(nome, 4)) = ".EXE" THEN nome = LEFT$(nome, LEN(nome) - 4)
nome = UCASE$(nome)

ON ERROR GOTO RT_ERRO_FATAL
RT_INICIO nome
' linha 5 do gerenciador: "CGA LPT1: COM1: C:\SISTRUT\EXEC40\" (a pasta comeca na coluna 17)
FOR i = 1 TO 39
    dirx = dirx + CHR$(SCREEN(5, i))
NEXT
dirx = RTRIM$(MID$(dirx, 17))
' pasta do gerenciador: a de cima da dos modulos (C:\SISTRUT\EXEC40\ -> C:\SISTRUT\)
IF LEN(dirx) > 7 THEN dirx = LEFT$(dirx, LEN(dirx) - 7) ELSE dirx = ""

COLOR 7, 0
RT_CLS 0
centra 10, "Modulo " + nome + " nao incluido no SISTRUT 4.0"
IF nome = "PORTICO" OR nome = "GRELHA" OR nome = "TRELICA" THEN centra 11, "(era da versao 3.2)"
centra 13, "Qualquer tecla volta ao menu"
DO
    k = RT_INKEY$
    IF k = "" AND RT_ROT_ATIVO = 0 THEN _LIMIT 30
LOOP UNTIL k <> ""

RT_CLS 0
PRINT " Aguarde ..."
PRINT ""
PRINT " Retorno ao Modulo Gerenciador"
ON ERROR GOTO sem_gerenciador
IF dirx <> "" THEN RT_RUN dirx + "SISTRUT"
sem_gerenciador:
PRINT " Modulo nao encontrado em "; dirx
RT_FIM

RT_ERRO_FATAL:
RT_ERRO_SEM_TRATADOR

' texto centrado na linha r
SUB centra (r AS INTEGER, t AS STRING)
    LOCATE r, (80 - LEN(t)) \ 2 + 1
    PRINT t;
END SUB

' ganchos que o RT45 chama (este programa nao tem COMMON nem variaveis a zerar)
SUB RT_COMMON_LE (f AS INTEGER)
END SUB
SUB RT_COMMON_GRAVA (f AS INTEGER)
END SUB
SUB RT_COMMON_LIMPA
END SUB
SUB RT_PROG_LIMPA
END SUB
SUB RT_REARMA_ERRO
END SUB
'$INCLUDE: '../../src-original/comum/RT45.BM'
'$INCLUDE: '../../src-original/comum/RT45GFX.BM'
