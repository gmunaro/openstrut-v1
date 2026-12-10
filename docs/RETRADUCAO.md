# OpenStrut V1: retradução do SISTRUT 4.0 para QB64 PE (fiel ao original)

O OpenStrut é uma engenharia reversa independente do SISTRUT 4.0 (1991). A V1 é gerada a partir do pseudo-BASIC recuperado do próprio EXE original (`dump/<EXE>/*.lift.txt`, fora do repositório). Cada comando do QB64 corresponde a um comando do original, com o endereço dele no fim da linha. A árvore nova é `src-original/`; `src-reconstructed/` fica como referência e não é editada. Os textos de marca do original (fornecedor, autor, licenciado) saem trocados pelos do OpenStrut, com a mesma largura (seção "Marca OpenStrut"); o resto é o original.

Este documento traz as convenções que todos os tradutores seguem. Cada uma cita o teste que a sustenta. "TESTADO" quer dizer que um programa rodou e a saída foi conferida; "COMPILADO" quer dizer que o QB64 PE 4.7.0 aceitou, sem conferência de comportamento; "NÃO TESTADO" fica para a família que usar o recurso.

## De que EXE vem cada programa

Os programas vêm dos EXE dos disquetes oficiais (`install_source/`), com uma exceção: o PILAR vem do `PILAR.EXE` de 19/12/1995 da instalação de um cliente, e não do `PILAR.EXE` de 27/10/1999 dos disquetes.

| | 1995 (base da V1) | 1999 (disquetes) |
|---|---|---|
| sha256 do EXE empacotado | `9d2c9c02eb88a4ec7a9686c7dca0508168cb4e8b45d3a144edd70a941e2e4961` | `36f59578bca47a9006a3b0ac6400362c6a81755eb0f0c2d44188a27793682863` |
| sha256 desempacotado (cabeçalho do `.BAS`) | `352f823280770d384f96b10965feee81ec7808c99ad88b4e4b81a4fcb73c47aa` | `3c05487700e3df9591481a13118689c3b78636c8d9561c2eeb0a4ce6af435f62` |

**Por quê.** As duas versões têm o mesmo código nos módulos PILAR, PILAUX, PILDADOS, NOM e MIXT (só os endereços DS mudam). Elas diferem só no módulo PILVERIF, que faz a opção 6 (verificação NB-1/78), em 7 trechos:

- **Busca do momento resistente.** A de 1999 para a varredura de 1/r no primeiro ponto em que M1 − M2 passa do momento solicitante e imprime esse ponto em "Esforcos resistentes do Pilar". O valor sai 50 a 63% abaixo da capacidade da seção. A de 1995 começa a varredura em 0,0035/(13·h), limita a faixa de x/h pela curvatura (2‰ e 10‰) e para perto do máximo.
- **"ok/NAO".** A de 1999 exige que cada eixo passe, além do momento total; a de 1995 olha só o total.
- **"M(Atuante)".** A de 1999 divide pelos coeficientes de unidade do PILAR.INI (1 na configuração padrão); a de 1995 não divide.

Na conta independente pela NB-1/78, a de 1995 é a que acerta o resistente:

| caso | 1999 | 1995 | conta |
|---|---|---|---|
| P5 da obra E2E | 0,52 tm | 1,01 tm | 1,03 tm |
| P3 da Alpha1, Mx | 0,42 tm | 0,84 tm | 0,81 tm |
| P3 da Alpha1, My | 0,78 tm | 2,11 tm | 2,09 tm |

Nos casos rodados, o "ok/NAO" saiu igual nas duas versões.

**Conferência.** Fiz 8 casos da opção 6 no oráculo com o PILAR.EXE de 1995:

- P5 da obra E2E, com a configuração do cliente e com a de fábrica;
- P3 da Alpha1;
- 5 seções com Mk, flexão oblíqua, barras laterais, um caso que passa e três que não passam.

A V1 sai igual em todos. As telas são iguais, fora o texto de marca. A impressora é igual byte a byte, fora a linha do licenciado.

**Regenerar.** O `.BAS` sai do dump desse EXE. O `regenera.sh` com o dump `$REA_WORK/dump/PILAR` do EXE de 1999 volta o PILAR para a versão de 1999. Para regenerar o de 1995:

```sh
python -I tools/unexepack.py <PILAR.EXE de 1995> unpacked/PILAR95.EXE
python -I $REA_WORK/tools/preparar.py unpacked/PILAR95.EXE $REA_WORK/prep
bash $REA_WORK/tools/pipeline.sh PILAR95 && python -I $REA_WORK/tools/lift.py PILAR95
# pasta <W> com dump/PILAR = cópia de $REA_WORK/dump/PILAR95 e prep/PILAR.{EXE,prep.json,seeds} = cópias de prep/PILAR95.*
python -I tools/retraduz.py PILAR --familia pilar --dump <W>/dump --common src-original/pilar/COMUM_PILAR.json --comum-nome PILAR
```

## Resultado do piloto (LAJEPROC)

- `src-original/laje/LAJEPROC.BAS` (2.143 linhas) sai inteiro do tradutor, com uma correção manual (SWAP em 0x1919a) e os trechos de verificação de licença do original desativados. Compila no QB64 PE 4.7.0 sem erro.
- Conferido contra o oráculo (original no DOSBox-X, instalação oficial, obra E2E gravada pelo original). Caso `tests/retraducao/lajeproc_e2e.oraculo.txt`; resultado em `tests/retraducao/lajeproc_e2e.comparacao.txt`. **27 de 29 itens iguais**: as 26 telas do LAJEPROC e do LAJE (texto e atributos de cor), o desenho das armaduras positivas em CGA 640x200 (4.703 pixels acesos, nenhum diferente) e a saída da impressora (14.557 bytes iguais, LPRINT e cópia da tela gráfica). Os 2 itens diferentes são o "Kbytes livres" do LAJEGRAV, que vem de FRE(-1) e depende da memória do DOS (466 e 412 no oráculo).
- Para chegar ao LAJEPROC com a obra, o teste roda a cadeia LAJE → LAJEGRAV (lê E2E.LAJ) → LAJE → LAJEPROC → LAJE, toda retraduzida. `LAJE.BAS` e `LAJEGRAV.BAS` são rascunhos do tradutor, sem revisão contra os livros U; entram no repositório porque o teste depende deles.

## Estrutura

```
src-original/
  marca.json               trocas de marca (texto do original -> texto do OpenStrut)
  comum/RT45.BI, RT45.BM   apoio ao runtime (o que o BRUN45 faz e o QB64 não faz igual)
  comum/MIXT.BM            módulo MIXT, traduzido uma vez para os 28 EXE
  comum/MIXT_MOD.BI        nível de módulo do MIXT (tratador de erro)
  <familia>/<EXE>.BAS      um programa por EXE
  <familia>/COMUM_<FAM>.BI/.BM/.json   bloco COMMON da família (gerado)
  <familia>/nomes.json     apelidos legíveis das variáveis (opcional)
```

Ordem dentro do `.BAS` (o QB64 exige o nível de módulo antes das SUBs):

1. `'$INCLUDE: '../comum/RT45.BI'` e `'$INCLUDE: 'COMUM_<FAM>.BI'`.
2. `DIM SHARED`/`REDIM SHARED` de todas as variáveis DS do EXE que não estão no COMMON. No QB4.5 elas ficam no DGROUP e as SUBs as enxergam por `SHARED`; como o lift as nomeia pelo endereço, todas são `SHARED`.
3. `RT_INICIO "<EXE>"` e o nível de módulo de todos os módulos QuickBASIC do EXE, menos o MIXT, em ordem de endereço. Rótulos `L_xxxxx` são os do lift. O fim do nível de módulo (`B$CENP`) vira `RT_FIM`.
4. `'$INCLUDE: '../comum/MIXT_MOD.BI'` (rótulo `MIXT_0030`, ver "ON ERROR").
5. SUBs geradas: `RT_PROG_LIMPA` (CLEAR) e `RT_REARMA_ERRO` (ON ERROR).
6. As SUB/FUNCTION do programa, `S_<endereço>` (ex.: `S_195d2`), com locais `L_BPxx` e parâmetros `P_BPxx`.
7. `'$INCLUDE:'` de `RT45.BM`, `COMUM_<FAM>.BM` e `MIXT.BM`.

Módulos secundários. O LAJEPROC tem só LAJEPROC + MIXT. Quando um EXE tiver mais módulos (ex.: ARMADURA, com a rotina 3000:0042), o nível de módulo de cada um entra no passo 3, na ordem do endereço, e as SUBs no passo 6. Rótulos não colidem porque levam o endereço linear.

SUBs. A entrada `B$ENRA`/`B$ENSA` do lift abre a SUB; o `RETF n` a fecha. Rotinas do dump sem entrada própria (cauda de SUB, ex.: `F_1ab99`) continuam a SUB aberta. `B$ENSA` = SUB STATIC. Parâmetros: `RETF n` dá n/2 parâmetros por referência; o primeiro é o de maior deslocamento (`P_BP0a`, `P_BP08`, `P_BP06` para `RETF 6`). DECLAREs não são necessários no QB64 (COMPILADO).

Matrizes locais. Toda matriz `L_BPxx` é declarada no início da SUB como "não dimensionada" (`REDIM L_BPxx!(-32768 TO -32768)`) e o `DIM` dela no corpo vira `REDIM`: o QB4.5 aceita `ERASE` de matriz dinâmica antes do `DIM`, o QB64 não compila (LAJECALC 0x531d4). Perde-se só o erro "Array already dimensioned" de um `DIM` repetido.

DATA, DEF FN. READ aparece em ARMADURA, DESENHO e PILAR. O texto dos DATA fica no EXE como registros `[palavra][texto]\0` terminados por `FF FF 01h` (ARMADURA, arquivo 0x1c412: `" 3.2,4,5,6.3,..."`); o tradutor copia esse texto para linhas `DATA`, na ordem, depois do nível de módulo, com o deslocamento no arquivo num comentário na linha de cima (o QB64 não aceita comentário depois de DATA). COMPILADO; READ não conferido contra o oráculo. Nenhuma DEF FN apareceu nos lifts.

FUNCTION. Rotina chamada dentro de expressão (`L_BP82$ = FUN_6000_33c1(V_162a)`, PILAREDI) vira `FUNCTION S_633c1$`; o valor de retorno é a variável que o lift mostra em `END SUB / EXIT SUB  ' AX = L_BP12$` e é gravado no nome da FUNCTION antes de cada saída. COMPILADO.

Escopo de rótulos. GOTO/GOSUB para rótulo de outro escopo (SUB × nível de módulo) não compila no QB64. Dois casos:
- SUB que acaba em laço sem END SUB (tela de erro do FORMA 0x16558, DESDIM 0x4742a): o trecho seguinte do lift é a cadeia de GOTO do nível de módulo até o fim do módulo, e o tradutor fecha a SUB antes dele (o rótulo de entrada só é usado por arquivos do nível de módulo).
- Salto que o lift não explica: a linha sai como `'RETRAD? rotulo ... fora do escopo` e entra em COBERTURA.md (único caso: PILAR 0x44a33 `JMP 4000:e5cb`, que no EXE derivado cai em zeros; o módulo NOM tem 48 parágrafos no `realinhamento` do prep e código até 0x4e5cb, ponto a conferir no prep).

## Nomes e rastreabilidade

Decisão: o identificador mantém o endereço do lift e pode ganhar um apelido. `V_0dcc_placa$`, `A_0e8c_bitola!(i)`. Sem apelido, fica `V_0f18$`.

- Por quê: o endereço no nome deixa qualquer linha comparável com o lift e com os livros (que citam `0x12FC(i,1)`, `fe70`...). Trocar tudo por nomes "bonitos" exige ler cada variável e erra onde o livro é só INFERIDO.
- Apelidos ficam em `src-original/<familia>/nomes.json`, com a evidência de cada um. Só entra o que o código mostra sem ambiguidade (ex.: `V_0dcc` é comparada com "HER"/"CGA"/"EGA"/"VGA" antes do SCREEN). O tradutor e o gerador do COMMON aplicam os apelidos.
- Cada comando termina com `'@xxxxx`: endereço linear do comando no EXE derivado (`prep/`, igual ao do lift e dos livros), seguido das constantes de DS usadas (`DS:1bc0,1bd8`).
- SUBs: `S_<endereço linear>`; SUBs do MIXT: `MIXT_<deslocamento no módulo>_<Nome>`.
- Correções à mão ficam em `tools/retraduz.py`, tabela `CORRECOES` (endereço → linhas), com a evidência. O `.BAS` não é editado à mão: regenerar tem que reproduzir o arquivo.

## Ponto flutuante

O QB4.5 calcula a expressão inteira na pilha do x87, com palavra de controle 1332h (64 bits de mantissa, arredondamento ao par), e só arredonda no `FSTP` para a variável. O QB64 PE calcula SINGLE em `float` e DOUBLE em `double` (SSE, sem precisão estendida).

Testes (fontes e saídas em `tests/retraducao/`; o QB4.5 é o BC.EXE/LINK.EXE do repositório qb40/qb-4.5, commit 25bc1fb, com o BRUN45.EXE do SISTRUT, rodando no DOSBox-X do oráculo, casos `retrad_t1`/`retrad_t2`):

| teste | QB4.5 | QB64 sem promoção | QB64 com promoção |
|---|---|---|---|
| `(2^24+1) - 2^24` em SINGLE (T1) | 1 | 0 | 1 |
| `(2^53+1) - 2^53` em DOUBLE (T1) | 1 | 0 | 1 |
| x da flexão (`(80*d*.85*fck/gc - SQR(...)) / (...)`) (T1/T2) | 405365F8 | 405365F9 | 405365F8 (com a constante exata) |
| `1.1^3`, `1.1^2.5`, `1.1!^7`, `1.1!^-2`, `1.1#^10` (T2) | iguais | iguais | iguais |
| `EXP`, `LOG`, `SQR`, `SIN(100)` (T2) | iguais | iguais | iguais |
| `COS(1E10)` (T2) | 0 | não medido | 3FEBF098:901D6FED (argumento enorme; o BRUN45 devolve 0) |
| `_FLOAT` tem 64 bits de mantissa no Windows x64 (QB64_T0) | | | `(1+2^-60)-1 = 8.67E-19` |

Regras do tradutor (testadas em T1Q/T2Q/T3Q e no piloto):

1. Toda operação de ponto flutuante tem pelo menos um operando `_FLOAT`. O tradutor envolve um operando em `FX##(...)` (RT45; devolve o valor como `_FLOAT`) quando nenhum dos dois já é estendido. Em C++, `long double op float` faz a conta em `long double`. Funções matemáticas (`SQR`, `SIN`, `ABS`, `INT`...) recebem o argumento estendido, como o x87.
2. Constantes SINGLE que não são exatas em decimal curto saem como o decimal exato do `float` com `##`: `0.85` vira `0.85000002384185791015625##`. O QB64 trata `.85`, `.85!`, `CSNG(.85)` e `CONST x! = .85` como o double 0,85 dentro de expressões (T3Q: só o literal `##` exato reproduz o QB4.5). Constantes exatas (`2100.0`, `0.5`) ficam como estão. DOUBLE fica com `#`. `CDBL(1.14!)` do lift vira o exato do float.
3. A expressão volta ao tipo do QB4.5 onde o QB4.5 passa o valor tipado: `STR$`, itens de `PRINT`/`LPRINT`/`PRINT #`, argumentos de SUB que são expressão, `CSNG(...)` nas coordenadas gráficas (o runtime recebe SINGLE: `B$N1R4`). Atribuição a variável não precisa (a conversão do C++ arredonda ao par).
4. `CINT`, `CLNG`, atribuição a `%`/`&`, `INT`, `FIX`: iguais ao QB4.5 (T1: 2.5→2, 3.5→4, -2.5→-2, INT(-2.5)=-3, FIX(-2.5)=-2).
5. `VAL` devolve DOUBLE nos dois (T1: 10 casos iguais, inclusive `"1,5"`=1, `" 12 3"`=123, `"1d2"`=100, `"&H10"`=16).
6. Comparações: o QB64 compara no tipo MENOS preciso dos dois lados (SINGLE × DOUBLE em SINGLE, `_FLOAT` × DOUBLE em DOUBLE, LONG × SINGLE/DOUBLE em SINGLE), mesmo com `FX##` só de um lado; o x87 do QB4.5 compara exato. Quando os dois lados têm tipos diferentes e um deles é ponto flutuante, todo lado de ponto flutuante que ainda não é `_FLOAT` vira `FX##(...)`. INTEGER × SINGLE/DOUBLE fica como está (o QB64 acerta). Vale para IF, WHILE e DO, que passam pelo mesmo tradutor de expressões. Teste T5 (`tests/retraducao/QB45_T5.BAS`, oráculo `runs/retrad_t5-20261014-205521`) × `QB64_T5.BAS`: com `d# = .15#: x! = .15`, o QB4.5 dá `d >= x` = 0, `d = x` = 0, `IF d >= x` não entra, `VAL("0.15") >= x` = 0, `e# + 2^-60 > e#` = -1, WHILE/DO `d = x` não entram; o QB64 sem promoção erra todos e com promoção acerta todos.
7. FOR: o QB4.5 guarda o limite e o passo no tipo da variável do FOR (T5: `FOR j! = 0 TO d# STEP x!` dá 2 voltas; o QB64, que compara com o DOUBLE, dá 1). O tradutor converte: variável SINGLE com limite/passo DOUBLE ou estendido → `RT_SNG!(...)`; DOUBLE com estendido → `RT_DBL#(...)`; INTEGER/LONG com ponto flutuante → `CINT`/`CLNG`. `SELECT CASE` não aparece no lift (o BC compila em comparações).
8. `CSNG`/`CDBL` de um `_FLOAT` no QB64 só muda o tipo para o compilador: passado a um parâmetro DOUBLE o valor chega sem arredondar (LAJECALC 0x13589: `RT_PU#(CSNG(e), ...)` imprimia 0.18; o original, 0.17). A regra 3 usa `RT_SNG!(...)`/`RT_DBL#(...)` (RT45: a função grava numa variável do tipo, como o `FSTP`). Teste: QB64_T6 (`RT_PU#(RT_SNG!(0.15##))` = .1500000059604645).
9. Potência `^` (B$POW4 e B$POW8, o mesmo código, BRUN45 0E7B:065D → 0B75 → 0E07 → 0EC4; tabelas em DS:0AF1 e DS:0B44, a área de dados do runtime no início do DGROUP). Não há caso especial para expoente inteiro: `x ^ 2` não é `x * x`. Algoritmo, com a palavra de controle 13xxh durante a rotina (64 bits de mantissa, arredondamento ao par, OM/UM/PM mascaradas; a do programa, 1332h, volta no fim com FNCLEX/FLDCW):
   1. Classe de cada operando pelo FXAM (0 normal, 2 zero ou denormal, 4 NaN/vazio/não suportado, 6 infinito) e desvio pela tabela `[DS:0B44 + classe(expoente) + 4·classe(base)]`.
   2. Expoente zero: 1, qualquer base finita (`0 ^ 0` = 1). Base zero (ou denormal): +0 com expoente positivo; expoente negativo dá código 2 → erro 5. NaN em qualquer lado: código 1 → erro 5. Infinitos: caminhos próprios, não reproduzidos (`RT_POT##` dá erro 5).
   3. Base negativa: o expoente tem de ser inteiro com 1 ≤ |b| < 2^64, o que a rotina confere nos bits da mantissa guardada em DS:0B2A (senão erro 5); a conta segue com |a| e o sinal sai no fim (FCHS) se o expoente é ímpar.
   4. Caso normal: `FYL2X` (t = b · log2 a, um arredondamento); se |t| ≥ 32767,5 (constante em DS:0B16), t < 0 dá +0 sem erro e t > 0 dá código 3 → erro 6; senão `FLD ST0; FRNDINT` (n, ao par), `FXCH; FSUB ST,ST1` (f = t − n, exato), `FTST` (sinal de f), `FABS; F2XM1` (2^|f| − 1), `FLD1; FADDP` (2^|f|), se f < 0 `FLD1; FDIVRP` (1 / 2^|f|), se n ≠ 0 `FSCALE` (× 2^n, exato), e por fim `FXCH; FSTP ST0` (tira n).
   5. O resultado volta em ST0, em precisão estendida (64 bits); o arredondamento para SINGLE/DOUBLE é só o `FSTP` de quem chamou (B$POW4 não arredonda para SINGLE).

   O oráculo é o DOSBox-X 2025.02.01 de 64 bits, compilado com o núcleo de FPU x86 (`C_FPU_X86`, padrão do `configure` no x86_64): FYL2X, F2XM1, FSCALE, FRNDINT e FSQRT rodam no x87 do processador da máquina do oráculo, um AMD Ryzen 5 3600 (Zen 2). FYL2X e F2XM1 não são corretamente arredondados e o último bit muda de um processador para outro (Intel e outras gerações AMD dão outros bits). **Decisão do dono (16/10/2026): a V1 e a V2 usam o mesmo modelo fixo em software, não o hardware**, para o resultado não depender da CPU. O modelo está em `src-original/comum/RT45X87.h` (C, inteiros de 64 bits e `unsigned __int128`, por `DECLARE LIBRARY`), o mesmo do `src/calculo/sistrut/base/x87.ts` da V2:
   - FYL2X(y, x) = arredondamento ao par em 64 bits de y·L(x), um só arredondamento, com L(x) o log2 interno de 68 bits do Zen 2: x = 2^k·m com m em [1, 2) (m > √2, mantissa > 0xb504f333f9de6484: m/2 e k + 1); s = r68((m − 1)/(m + 1)); z = r68(s²); q = a10, q = r68(r68(q·z) + a_i) para i = 9..1; R = r68(z·r68(s·q)); L = r68(r68(k + r68(s·C)) + R), com C = r68(2/ln 2) e os 10 coeficientes a_i do `x87.ts` (série ímpar de atanh de grau 21, sem tabela; r68 = arredondamento ao par em 68 bits). Medido pela V2 contra o hardware do oráculo: igual em 3.000 de 3.000 nas amostras de teste (`__x87__/fyl2x_zen2.bin`) e em 199.999 de 200.000 entradas aleatórias (99.988 de 100.000 perto de 1).
   - F2XM1(x) = 2^x − 1 exato, arredondado ao par em 64 bits (ponto flutuante de 512 bits, ln 2 pela série de atanh(1/3)). O Zen 2 difere disso em ~2,5 % das entradas; a V2 não reproduziu o microcódigo.
   - FRNDINT, a subtração f = t − n, FLD1/FADDP, FDIVRP, FSCALE e FCHS: exatos com arredondamento ao par, como o x87.
   - `rt45_pot` faz a sequência inteira (passos 1 a 5) e devolve o erro (5 ou 6) por `rt45_pot_erro`; `RT_POT##` só dispara o `ERROR`.
   Conferência (16/10/2026): o C bate com os vetores da V2 (gerados do `x87.ts`, fora do repositório): FYL2X 25.061/25.061, F2XM1 19.009/19.009, FSQRT 10.008/10.008, potência SINGLE 20.549/20.549 e DOUBLE 20.159/20.159 (erro, estendido e valor final), `X − SQR(X^2 − Y)` 15.137/15.137 em SINGLE e em DOUBLE no valor final (no estendido, 50 e 39 registros diferem só no sinal do NaN de `X − NaN`, que é a subtração do C++ e não o modelo); e com 200 mil vetores aleatórios de cada instrução e da potência gerados pelo mesmo `x87.ts`, 0 diferenças. Sonda `tests/retraducao/QB45_T20.BAS` (oráculo `runs/retrad_t20-20261015-191529`; 130 valores SINGLE com `x^2`, `x^3`, `x^1.5`, `x^-2`, `CDBL(x)^.37#`, cada um com o resto `x^y − CDBL(x^y)`, que guarda os bits do estendido, e `x − SQR(x^2)`): o lado V1, `tests/retraducao/QB64_T20.BAS` (`QB64_T20.saida.txt`), dá 1.558 de 1.560 campos iguais; os dois que diferem são o resto de `x^1.5` dos valores 11 e 13 (x = 43,3577 e 51,4153), que vêm do F2XM1 do Zen 2 (com as instruções do hardware, na máquina do oráculo, eram 1.560 de 1.560), os mesmos dois da V2. Os erros 5 e os casos `(-2)^2`, `(-2)^3`, `0^0`, `10^400` das sondas T13/T17 continuam iguais. O `^` do QB64 (`powl`) dá `x^2` exato; no original, `x − SQR(x^2)` dá negativo em 47 dos 130 valores, zero em 31 e positivo em 52. O `DECLARE LIBRARY "../comum/RT45X87"` é procurado pelo qb64pe primeiro em relação à pasta corrente do compilador (o `tools/qbcompile.sh` entra em `C:/qb64pe/qb64pe`) e só depois em relação ao `RT45.BI`: uma cópia velha de `RT45X87.h` em `C:/qb64pe/comum` seria usada sem aviso.
10. `SQR` (FSQRT, no programa): o `SQR` do QB64 converte o `_FLOAT` para double (`func_sqr(double)` no libqb), e `x − SQR(x * x)` sai diferente de 0 em 86% dos casos. `RT_SQR##` usa FSQRT em long double (`rt45_fsqrt`, `RT45X87.h`). FSQRT é corretamente arredondado (IEEE) em qualquer x87, então é o próprio modelo fixo: igual aos 10.008 vetores da V2. `EXP` e `LOG` do QB64 também não são as rotinas do BRUN45 (EXP: `FLDL2E; FMULP` e o mesmo passo 4; LOG: `FLDLN2; FXCH; FYL2X`; o `LOG` do QB64 calcula em double): não conferidos bit a bit nem trocados (não apareceram em diferença).

Divisão por zero, estouro e argumento fora do domínio (sondas `QB45_T13.BAS`, `T17` e `T19` no oráculo; o mesmo programa no QB64 em `QB64_T17.saida.txt`). A V1 segue o oráculo:

| operação | QB4.5 no oráculo | QB64 sem o RT45 | V1 |
|---|---|---|---|
| `1/0`, `-1/0`, `0/0` (ponto flutuante) | `1.#INF`, `-1.#INF`, `-1.#IND`, sem erro | `INF`, sem erro | igual ao oráculo (`RT_STR8$` escreve `1.#INF`/`-1.#IND`; SINGLE ainda sai `inf`) |
| `a% \ 0`, `a% MOD 0` | erro 11 | o programa trava (e o `ERROR 11` do QB64 também trava) | `RT_IDIVI%`/`RT_IDIVL&`/`RT_IMODI%`/`RT_IMODL&` dão erro **6** (o único jeito de o ON ERROR pegar) |
| `CINT`/`CLNG` fora da faixa ou de NaN, atribuição de ponto flutuante a INTEGER/LONG fora da faixa | -32768 / -2147483648, sem erro (FISTP) | erro 6, ou 0 na atribuição | `RT_CINT%`/`RT_CLNG&` em todo CINT/CLNG de ponto flutuante e em toda atribuição de ponto flutuante a INTEGER/LONG |
| aritmética INTEGER/LONG que estoura (`32767 + 1`, `i% = 100000&`) | dá a volta, sem erro | dá a volta | igual |
| SINGLE/DOUBLE que estoura (`x! = 1D+300`, `EXP(1000)`, `10 ^ 400`) | infinito, sem erro | infinito; `EXP` dá erro 6 | `RT_EXP##` |
| `LOG(0)`, `LOG(-1)`, base negativa com expoente fracionário | erro 5 | erro 5 | igual |
| `0 ^ -1` | erro 5 | infinito | `RT_POT##` |
| `SQR(-1)` | NaN, sem erro | erro 5 | `RT_SQR##` |
| `SIN`, `COS`, `TAN` com \|x\| ≥ 2^31 (2,147E9 calcula, 2,2E9 não) | erro 5 | calcula | `RT_SIN##`, `RT_COS##`, `RT_TAN##`; abaixo disso, a partir de \|x\| ≈ 1E5 os valores diferem nos últimos algarismos (o x87 reduz o argumento com um π de 66 bits) |

Limitação: quando o erro sai de dentro de uma rotina do RT45 e o tratador do programa faz `RESUME NEXT`, o QB64 volta para dentro da rotina, e o comando que chamou termina com o valor 0 (no original o comando inteiro fica sem efeito e a variável não muda).

## COMMON e CHAIN

O QB64 PE não passa o COMMON para outro EXE como o BRUN45 (que mantém o bloco na memória) e não há garantia de leiaute. Mecanismo adotado (TESTADO na cadeia LAJE → LAJEGRAV → LAJE → LAJEPROC → LAJE):

- O bloco COMMON de uma família é o intervalo de DS que todos os EXE da família usam com o mesmo tipo em cada endereço. Família LAJE: DS:0DC0 a DS:1341, 117 variáveis, sem conflito de tipo nos 6 EXE (`tools/common_familia.py`). DS:1342 já diverge (INTEGER no LAJECALC/LAJEMONT, SINGLE no LAJEPROC) e marca o fim.
- O bloco é achado por `tools/common_familia.py ... auto auto`: começa em DS:0DC0 (onde começam as variáveis do programa em todos os 27 EXE com dump) e acaba no primeiro endereço em que dois EXE da família discordam (tipo diferente, ou um endereço caindo dentro de uma variável de outro EXE). Família LAJE: DS:0DC0..1341, o mesmo do levantamento à mão. Os grupos que trocam COMMON seguem os CHAIN do lift: SISTRUT chama LAJE, VIGA, ARMADURA, FORMA, PILAR, DESENHO, VPLOTA e SISEDIT (e ainda PORTICO, GRELHA, TRELICA, DIAGRAMA, LDESENHO, PDESENHO, LPLOTA, PPLOTA, que não estão nesta distribuição) e todos voltam por RUN, sem COMMON; dentro das famílias, LAJE ↔ LAJEGEOM/LAJECALC/LAJEGRAV/LAJEPROC, LAJEGEOM ↔ LAJEMONT, PILAR ↔ PILAREDI → PILGEEDI/PIPROEDI/PIGRAEDI, FORMA ↔ FORMEDCA/FORMIMP/FORMPLOT, DESENHO → DES*. VIGA e VPLOTA não se chamam (VPLOTA sai do menu do SISTRUT) e discordam já em DS:0DC0: cada um tem o seu bloco (`COMUM_VIGA`, `COMUM_VPLOTA`). Família de um EXE (ARMADURA) não tem bloco.
- `CHAIN prog$` vira `RT_CHAIN prog$`: grava um arquivo de troca em `%TEMP%`, roda `prog.exe /CHAIN:<arquivo>` e termina. O programa novo lê o arquivo em `RT_INICIO` e o apaga.
- Cada item do arquivo leva o deslocamento dentro do bloco COMMON (não o endereço DS), o tipo, as dimensões e limites das matrizes e os dados. Quem lê só aceita itens com o mesmo deslocamento e tipo; o resto fica zerado, como num COMMON mais curto do QB4.5. O SISTRUT.EXE tem outro leiaute de DS (variáveis em 0DC6, 0DCA, 0DCE); o início do bloco dele fica para a família do gerenciador.
- O arquivo leva também a tela de texto (80x25, caractere e atributo), o cursor e a posição do roteiro. O CHAIN do QB4.5 não limpa a tela, e o LAJE depende disso: ele lê na linha 5 a configuração (placa, impressora, serial, pasta dos EXE) que o gerenciador deixou. Sem levar a tela, o LAJE não funciona.
- Se o EXE não existe: `ERROR 53`, que o `ON ERROR` do programa trata (" Modulo nao encontrado em "), como no original. O EXE é procurado no caminho pedido e, se não estiver lá, com o mesmo nome na pasta do executável corrente (os caminhos DOS do original não existem no Windows).
- `RUN prog$` vira `RT_RUN` (sem COMMON). `CLEAR` (B$SCLR) vira `RT_CLEAR`: fecha arquivos e zera, uma a uma, as variáveis do programa (`RT_PROG_LIMPA`, gerada) e do COMMON (`RT_COMMON_LIMPA`, gerada). O `CLEAR` do QB64 apagaria o estado do RT45 (roteiro, impressora); no original esse estado fica no BRUN45. O LAJE faz CLEAR na primeira entrada, e é por isso que ele lê a configuração da tela e não do COMMON.
- Pasta corrente: o QB64 muda para a pasta do EXE ao iniciar; `RT_INICIO` volta para `_STARTDIR$`, que é a pasta herdada de quem chamou, como no DOS.

## Tabela das rotinas do runtime (B$) usadas no LAJEPROC

Coluna "QB64": como a linha sai. Situação conforme o rótulo do início do documento.

| B$ (índice) | comando | QB64 | situação |
|---|---|---|---|
| B$EVCK (EF) | início de comando (os módulos foram compilados com /V) | some; o endereço vai no `'@`. Em programa com ON KEY, antes de cada salto para trás: `IF RT_ROT_ATIVO THEN RT_EVCK` e o desvio do ON KEY (ver "ON KEY pelo roteiro") | TESTADO (`v2par_laje_r3`, `v2par_pilar_trava`) |
| B$PSSD/PESD/PSR4/PER4/PSI2/PEI2 (A5/98/A3/96/A1/93) | PRINT | `PRINT` com o item tipado (regra 3) | TESTADO (T1: 24 valores de STR$ e PRINT iguais; telas do piloto) |
| B$USNG (DF) | PRINT USING / LPRINT USING | `PRINT USING f$; RT_PU#(x, f$, k)` | TESTADO. O QB4.5 arredonda pelo decimal de 16 algarismos, metade para longe do zero (2.675# → 2.68, 1.005# → 1.01); o QB64 arredonda o binário. `RT_PU#` acerta 11 de 12 casos do T1 (QB64_T4); só o campo estourado por muitos dígitos (1E10 em `######.##`) sai diferente (`%10000000000.00` × `% 10000.00E+06`). −0 sai " 0.00" no QB4.5 e "-0.00" no QB64: `RT_PU#` devolve +0 para zero de qualquer sinal; negativo que arredonda a zero sai "-0.00" nos dois (sonda T20, linhas U1 a U4; VIGA f*EJ) |
| B$STR4/STR8 | STR$ | `STR$` | TESTADO (T1) |
| B$FVAL (5A) | VAL | `VAL` | TESTADO (T1) |
| B$FIS2/FIST, INT, FIX | CINT, CLNG, INT, FIX | iguais | TESTADO (T1) |
| B$LNIN (6E) | LINE INPUT "p"; v$ | `RT_LINEINPUT "p", v$` (opção 1: avança linha) | TESTADO com roteiro; sem roteiro usa o LINE INPUT do QB64 (edição pode diferir) |
| INPUT$, B$INKY (62) | INPUT$(n), INKEY$ | `RT_INPUT$(n)`, `RT_INKEY$` | TESTADO com roteiro |
| B$LOCT, B$COLR, B$SCLS, B$VWPT | LOCATE, COLOR, CLS n, VIEW PRINT | iguais | TESTADO (telas e atributos iguais ao oráculo) |
| B$CSCN (0B) | SCREEN n | `RT_SCREEN n` | TESTADO modo 0 e 2 (CGA). Modo 9 (EGA/VGA) COMPILADO. Modo 3 (Hercules) emulado com 720x350 e fonte 8x14 (o original tem célula 9x14): NÃO TESTADO |
| B$WIND (E6) | WINDOW [SCREEN] | decodificado no tradutor (4 SINGLE + indicador; ≠0 = SCREEN, BRUN45 017D:9F4F) | TESTADO (desenho igual pixel a pixel) |
| B$LINE (6D), B$PSET (A0) | LINE -(x,y), cor, , estilo; PSET | iguais, coordenadas `CSNG` | TESTADO (estilo &H4444 e &H1111 no desenho) |
| B$GGET/B$GPUT (60/61) | GET/PUT gráfico | iguais; ação 0=OR 1=AND 2=PRESET 3=PSET 4=XOR (INFERIDO pelo MIXT 08C4, que usa 0 no modo "OR" e 4 no "XOR") | TESTADO (rótulos do desenho saem pelo MIXT 08C4) |
| rotinas em assembly no segmento do runtime (`CALL SUB_x` no lift) | cópia da tela gráfica para a impressora | o tradutor reconhece a rotina pelos primeiros bytes, lê do código e do DS os parâmetros (tamanho da tela por modo, margem, ESC L/ESC K n, CR LF, entrelinha) e gera `RT_ROTINA_xxxx`, que chama `RT_COPIA_TELA`. Três versões: A = faixas de 8 linhas (LAJEPROC 0x30aea), B = faixas de 8 colunas, página deitada (VIGA 0x7109c, DESGRAF 0x4109c), C = duas faixas de colunas por linha (DESIMP/DESINIT 0x?0f20, FORMIMP 0x40c66). O deslocamento muda de EXE para EXE (0AEAh no LAJEPROC, 0F20h no PILAR) | A TESTADO em CGA (bytes iguais ao oráculo). B e C COMPILADO. EGA lê só o bit 0 da cor (plano 0, INFERIDO). Hercules NÃO TESTADO |
| B$LPRT (72) | LPRINT | `RT_LPTABRE: PRINT #RT_LPT, ...` | TESTADO (bytes iguais). Quebra automática na coluna 80 da LPT1 (e na largura do `WIDTH LPRINT`, B$LWID): `RT_LPTQUEBRA` reescreve os bytes do LPRINT antes de fechar a impressora e antes da cópia da tela (o `PRINT #` do QB64 não quebra e o `WIDTH #` não funciona em arquivo). CR zera a coluna, BS volta uma, outros caracteres de controle não contam |
| B$SCHN (FF05) | CHAIN | `RT_CHAIN` | TESTADO |
| B$CEND (E9), B$CENP | END, fim do programa | `RT_FIM` (o END do QB64 espera tecla) | TESTADO |
| B$ONKA (80), KEY, KEY(n) ON/OFF/STOP | ON KEY(n) GOSUB, KEY 15..22 | nativos do QB64 e, em paralelo, `RT_ONKEY n, i` / `RT_KEYESTADO` / `RT_KEYDEF` para o roteiro (ver "ON KEY pelo roteiro") | COMPILADO; disparo pelo roteiro TESTADO no LAJEPROC (Esc+ENTER e F2+ENTER, semântica do oráculo) |
| B$OEGA (F8), B$RESA/RESN/RES0 | ON ERROR GOTO, RESUME | iguais + `RT_ONERR = &Hxxxx` | COMPILADO; o caminho de erro não foi exercitado |
| B$RELA | RETURN rótulo | `RETURN L_x` | COMPILADO |
| B$FRE (FRE) | FRE("") / FRE(n) | `RT_FRE&` / `RT_FREN&` (valor fixo) | não reproduzível (depende da memória do DOS; é a única diferença do piloto) |
| B$FILS (3F) | FILES | `RT_FILES` (pasta em forma DOS, `NOME    .EXT`, espaço livre de `SISTRUT_LIVRE` ou 2013265920, valor do DOSBox-X) | TESTADO (telas do LAJEGRAV iguais) |
| B$OOPN (86), INPUT#, LINE INPUT#, B$CHOU (07) PRINT#, CLOSE | arquivos de texto | iguais, nome por `RT_ARQ$` | TESTADO na leitura do E2E.LAJ pelo LAJEGRAV |
| SHELL | SHELL | `RT_SHELL` (não roda com roteiro) | COMPILADO |
| B$PCPY, DEF SEG/PEEK/POKE em B000 | PCOPY, cópia do texto do Hercules (MIXT 0DBE) | `PCOPY`; `RT_DEFSEG` troca B000 por B800 | COMPILADO |
| B$GET/B$PUT de registro (`GET #1, r, V_12f8 ' registro de 855 bytes`) | registro de TYPE em DS (.VIG 855, .SEC 346, .FOR 616, 70 bytes) | `RT_REG_<end>_LE/_GRAVA f, r`: o registro é um `STRING * n` (`RG_<end>`); os campos são as variáveis do EXE dentro do intervalo, desempacotadas com CVI/CVL/CVS/CVD/MID$ depois do GET e empacotadas com MKI$.../RT_FIX$ antes do PUT. Bytes sem variável conhecida ficam como vieram do último GET | COMPILADO (VIGA, DESENHO, LAJEMONT...) |
| B$ASSN para string fixa (`V_168a = x ' bloco/string fixa: 0 -> 20 bytes`), `FIXSTR$(V_x, n)` | campo de string de comprimento fixo | `V_168a$ = RT_FIX$(x, 20)` (completa com espaços ou corta); leitura `RT_FIXL$(V_x$, n)` (zeros até a primeira atribuição) | COMPILADO |
| B$OOPN com modo (`OPEN f$ FOR modo(4) AS #3`), `OPEN "COM..."` | arquivos e porta serial | `OPEN RT_ARQ$(f$) FOR RANDOM ...`; a porta serial vira o nome que estiver no programa (sem mapeamento ainda) | COMPILADO; serial NÃO TESTADO |
| B$VIEW (E2), B$VEW0, B$WIN0, B$CIRC (08) | VIEW [SCREEN], VIEW, WINDOW, CIRCLE | decodificados dos argumentos crus (VIEW: indicador ≠ 0 = SCREEN, BRUN45 017D:41E7; CIRCLE: raio e cor) | COMPILADO |
| B$LWID (75) | WIDTH LPRINT n | `RT_LPTLARGURA n` (guarda; a quebra de linha não é reproduzida) | COMPILADO |
| READ, RESTORE | DATA | `READ`, `RESTORE`, `DATA` do EXE | COMPILADO |
| FIELD, LSET, CVS/MKS$ diretos | (não aparecem nos lifts) | — | — |

Caminhos de arquivo: `RT_ARQ$` deixa o caminho como está; com `SISTRUT_C=<pasta>`, troca `C:\` por essa pasta. Assim um teste roda com a obra numa pasta qualquer sem mudar o programa.

## ON KEY pelo roteiro

Semântica do original, provada no oráculo com um programa QB4.5 mínimo (`runs/teclas_qb-20261014-195816`): o BRUN45 só atende o ON KEY entre comandos. Com INPUT$/INPUT/LINE INPUT esperando, a tecla presa (F2, Esc...) é engolida, a leitura continua e devolve a tecla seguinte, e o GOSUB roda depois do comando. Com INKEY$ a tecla não chega ao programa (INKEY$ = "") e o GOSUB roda logo depois.

O RT45 faz o mesmo com o roteiro (`SISTRUT_ROTEIRO`). Só tecla de hardware pode ser presa, como no oráculo: `{ESC}` e `{F1}`..`{F12}` (sempre), `{HW tecla}`; letras, `{ENTER}`, setas e `{BIOS tecla}` vão direto ao buffer e nunca disparam ON KEY. A tecla de hardware que bate com uma tecla ligada (F1-F10 = 1-10, setas = 11-14, `KEY 15..25, CHR$(flags) + CHR$(scan)`, F11/F12 = 30/31; as teclas do roteiro vão sem flags de Shift/Ctrl/Lock) marca `RT_EVENTO` com o índice do GOSUB e é engolida. Depois de cada comando de leitura (e de cada CALL) do nível de módulo o tradutor põe
`IF RT_EVENTO THEN RT_EV = RT_EVENTO: RT_EVENTO = 0: ON RT_EV GOSUB <rótulos dos ON KEY>`.
No roteiro, como no oráculo: em menu ou pergunta, a tecla presa vai seguida de outra (`{F2}{ENTER}`, `{ESC}{ENTER}`). Leitura dentro de SUB também engole a tecla. No original o BRUN45 roda o tratador (que está no nível de módulo) entre dois comandos da SUB: com `RETURN` simples volta para dentro dela, com `RETURN rótulo`, CHAIN, RUN ou END sai. O QB64 não deixa a SUB fazer GOSUB para o nível de módulo, então o tradutor gera a FUNCTION `RT_ONKEY_FICA%(i)` por programa:
  - tratador simples (só BEEP/SOUND, um GOSUB para um trecho que apenas religa as teclas, e `RETURN` simples): o BEEP/SOUND roda ali, dentro da SUB, e a leitura segue (o rearme é omitido: as teclas continuam ligadas). Ex.: F1 do ARMADURA (`L_116a3`).
  - os demais: devolve 0 e a SUB sai (`EXIT SUB`/`EXIT FUNCTION`), e cada SUB que a chamou também sai logo depois do CALL, até o nível de módulo, onde o `ON RT_EV GOSUB` roda o tratador. Ex.: F2 do ARMADURA (RUN do gerenciador).

  Depois de cada leitura e de cada `CALL MIXT_` dentro de SUB: `IF RT_EVENTO THEN IF RT_ONKEY_FICA%(RT_EVENTO) THEN RT_EVENTO = 0 ELSE EXIT SUB`; depois dos outros CALL dentro de SUB: `IF RT_EVENTO THEN EXIT SUB`. Diferença conhecida: o trecho da SUB entre a leitura e o fim dela não roda quando o tratador sai (no original também não roda, porque o tratador não volta). Programa sem ON KEY não recebe essas linhas. Sem roteiro vale o ON KEY nativo do QB64. Teste: `tests/retraducao/onkey_lajeproc.txt` (Esc+ENTER volta ao menu do LAJEPROC, F2+ENTER volta ao LAJE).

Laço sem leitura de teclado (B$EVCK). Os módulos do SISTRUT foram compilados com /V: o BC põe `CALL B$EVCK` no início de cada comando (está no `.asm` de todos os 27 EXE com dump), e o BRUN45 atende o ON KEY ali, também num laço que não lê o teclado (LAJECALC R3: o F2 volta ao LAJE; PILAR opção 6, flexão oblíqua que não termina: o F2 faz o RUN do gerenciador). O tradutor põe, antes de cada salto para trás (`GOTO` e `IF ... THEN GOTO` para endereço menor ou igual ao do comando, e `NEXT`), por onde todo laço passa:
`IF RT_ROT_ATIVO THEN RT_EVCK: IF RT_EVENTO THEN RT_EV = RT_EVENTO: RT_EVENTO = 0: ON RT_EV GOSUB <rótulos>` no nível de módulo e `IF RT_ROT_ATIVO THEN RT_EVCK: IF RT_EVENTO THEN IF RT_ONKEY_FICA%(RT_EVENTO) THEN RT_EVENTO = 0 ELSE EXIT SUB` dentro de SUB (a cascata de saída é a mesma das leituras). `RT_EVCK` (RT45) entrega a próxima tecla presa do roteiro (`{ESC}`, `{Fn}`, `{HW x}` de uma tecla ligada; antes dela só `{TELA}`) como o KEYFEED do oráculo a entrega: o programa não consulta o teclado há 0,3 s e a tela (texto ou gráfico) está parada há 0,3 s (o KEYFEED espera 5 tiques de tela parada); se a tela não para (o laço do PILAR escreve "Aguarde ..." alternando COLOR 4 e COLOR 3), a tecla sai 10 s depois da última consulta ao teclado, o limite do KEYFEED (`maxset`). As `{TELA}` pendentes são gravadas nesse momento. Um `{ESPERA texto}` antes da tecla tem de estar na tela, como no KEYFEED (o carregador do roteiro guarda a marca; a leitura de teclado a pula); em modo gráfico o texto não é conferido e a tecla não é adiantada. A conta do tempo sem leitura começa no primeiro `RT_EVCK` de cada EXE (CHAIN/RUN abrem processo novo). Outras teclas não são adiantadas: ficam para a próxima leitura, como no buffer do BIOS. O laço `L: GOTO L` continua com `RT_ESPERA_EVENTO`. Sem roteiro, o ON KEY nativo do QB64. Custo: uma comparação de variável por volta de laço sem roteiro; com roteiro, a hora e a tela são consultadas a cada 1.000 voltas e no máximo a cada 50 ms. Diferenças conhecidas: no original o tratador roda no comando em que a tecla chega (depende do tempo); na V1, no próximo salto para trás. O QB4.5 suspende a tecla enquanto o tratador dela roda (até o RETURN); a V1 não, e um laço dentro do tratador poderia receber a mesma tecla de novo (não visto). Laço dentro de FUNCTION sairia com `EXIT FUNCTION` sem gravar o valor de retorno (hoje nenhuma FUNCTION recebe a linha).

## Mudanças do RT45 que afetam todas as famílias

- **15/10/2026, ON KEY entre comandos** (acima). Roteiros da V1 escritos com `{F2}` ou `{ESC}` sozinhos num INPUT$/LINE INPUT precisam da tecla seguinte, como os do oráculo. Programas precisam ser regenerados (o tradutor não emite mais o `GOTO` que repetia a leitura).
- **Roteiro com a sintaxe do oráculo** (`docker/rot2bin.py` do oráculo, fora do repositório): `{HW x}`, `{BIOS x}`, `{SPACE}`, `{CHAVE}`, `{F11}`, `{F12}`, `{ALT x}`, `{CTRL x}`; `{ESPERA}`, `{PAUSA}`, `{ESTAVEL}`, `{LIMITE}` e `{DISCO n}` não se aplicam à V1. Marca que o RT45 não entende vai para o log (`roteiro: marca nao entendida {...}`) e é ignorada.
- **RUN leva o roteiro**: `RT_RUN` grava um arquivo de troca só com o cabeçalho (posição do roteiro, número de telas, tela de texto) e abre o EXE com `/CHAIN:`; o COMMON não passa (o RUN do QB4.5 apaga as variáveis). Teste: `tests/retraducao/run_sisedit.txt` (Fim do SISEDIT volta ao SISTRUT na tela 019).
- **Achar o EXE de um CHAIN/RUN** (`RT_ACHA_EXE`): o caminho pedido (depois de `RT_ARQ$`); se não existe, o mesmo nome na pasta do executável, mas só quando a pasta pedida existe no original: a pasta dos módulos (`SISTRUT_EXEC`, padrão `C:\SISTRUT\EXEC40\`), a do gerenciador (a pasta acima, `C:\SISTRUT\`) ou uma pasta que exista de fato depois de `RT_ARQ$`. `C:\SISTRUT\EXEC32\` (versão 3.2, não instalada) dá erro 53 e "Erro de Operacao", como no original. Teste: `tests/retraducao/exec32_laje.txt`.
- **Relógio fixo**: `DATE$`, `TIME$` e `TIMER` do original viram `RT_DATE$`, `RT_TIME$`, `RT_TIMER`. Com `SISTRUT_DATA="AAAA-MM-DD HH:MM:SS"` o relógio começa nesse instante; o instante real de partida vai em `SISTRUT_DATA_REF` e é herdado pelos EXE do CHAIN/RUN. `SISTRUT_RELOGIO=congelado` (padrão do `tools/roda_retrad.sh`, como o `ORACULO_RELOGIO=congelado` do oráculo): `DATE$` e `TIME$` ficam parados em `SISTRUT_DATA` e o `TIMER` anda com o tempo real (há laços de espera por TIMER no LAJEGEOM, LAJECALC, LAJEMONT, SISEDIT e no VPLOTA; nenhum programa espera DATE$/TIME$ mudar). `SISTRUT_RELOGIO=anda`: data e hora também andam. `tools/roda_retrad.sh` usa `2026-10-14 12:00:00` (`SISTRUT_DATA=host` desliga). O `compara_retrad.py` mantém a regra "igual (relógio)", mas conta à parte quantos itens só batem por ela ("N iguais só pela regra do relógio").
- **Arquivo de troca do CHAIN com versão** (`SISTRUT CHAIN 3`): o EXE que lê outra versão (a não ser a 1, a da semente de `tools/troca_semente.py`) escreve "Arquivo de troca do CHAIN de outra versao do RT45" e termina. Todos os EXE de uma cadeia têm de ser compilados com o mesmo `src-original/comum` (um DESDIM antigo lendo o arquivo de um DESGRAF novo parou em erro 9). Mude o número quando mudar o que se grava.
- **Atributos de cada célula**: `RT_GRAVA_TELA` grava também `NNN_nome.atr.txt` (25 linhas, atributo em hexadecimal). `tools/compara_retrad.py` compara com o atributo que o oráculo grava em `telas.raw` (o mesmo de `tests/retraducao/sistema/atr_oraculo.py`).
- **Cursor piscando**: no `compara_retrad.py`, se a única diferença de texto de uma tela é uma célula com `_` de um lado, a tela sai como `OK ... (igual (cursor) na linha l, coluna c)` (o oráculo grava a tela em qualquer fase do pisca; o realce e o atributo dessa célula também não contam).
- **`tools/roda_retrad.sh` espera `: fim`** na última linha do log por 3 s seguidos, em vez de olhar os processos (entre o SYSTEM de quem faz CHAIN e o início do próximo o Windows chegou a levar 5 s; outros agentes rodam EXE com o mesmo nome).
- **Pedidos da família ARMACAO** (`tests/retraducao/armacao/PEDIDOS-TRADUTOR.md`). Programas precisam ser regenerados. Conferido com o `correcoes.json` reduzido às marcas de PROTECAO: os 8 casos (dim, dim2, lista, menu, param, secoes, teclas, uma) sem nenhuma diferença.
  - A1, matrizes estáticas: o BC acessa o elemento de índice constante de uma matriz estática (`ST_xxxx`, elemento 0 em DS:xxxx) como variável simples, e o lift mostra `V_yyyy`. O tradutor declara `DIM SHARED ST_xxxx<sufixo>(0 TO n-1)` e troca cada `V_yyyy` do mesmo tipo dentro da matriz por `ST_xxxx(k)`, k = (yyyy - xxxx) / tamanho do elemento. A matriz vai até a próxima `ST_` ou até a primeira variável de outro tipo. Índice `i - 1`/`i + 1` aparece como outra base a um elemento de distância (VIGA: `ST_19a0!(i)` = `ST_19a4!(i - 1)`): bases do mesmo tipo a um elemento uma da outra são a mesma matriz, que começa na menor, e `ST_19a4!(x)` vira `ST_19a0!(1 + x)`. Se `correcoes.json` já declara a matriz (`DIM SHARED ST_...` escrito à mão), vale o tamanho de lá e o tradutor não declara de novo. O tamanho vem do descritor da matriz que o BC deixa no DS (procurado no EXE original pelo `prep/<EXE>.prep.json`: dados, segmento, 0, n. de dimensões, 40h, dados, tamanho do elemento e, por dimensão, n. de elementos e limite inferior; VIGA DS:4B50 = 14 × 2 em DS:1A8C, VPLOTA DS:3182 = 22 × 3 em DS:15FE). Sem descritor (o BC só o cria quando a matriz é apagada ou passada inteira), o tamanho sai do uso no lift: o maior índice constante; para índice `v + k`, o limite do FOR de v que envolve o acesso, quando é constante; sem FOR conhecido, um padrão de linhas `v`, `v + s`, `v + 2s`... (matriz de 2 dimensões com s colunas) dá max(k) + s. Se algum acesso não cabe nessas regras, a matriz vai até a próxima `ST_`, a primeira variável de outro tipo ou a primeira variável de FOR (o QB64 não aceita elemento de matriz como variável de FOR; VIGA `V_1c00!` em 0x422a6). Varredura dos 27 EXE com dump (15/10/2026): 20 matrizes estáticas, em ARMADURA (8), PILAR (1), VIGA (10) e VPLOTA (1); 4 têm descritor (VIGA ST_1a1c, ST_1a54, ST_1a8c e VPLOTA ST_15fe; a matriz de DS:1998 do VIGA só aparece no ERASE e nos escalares); nenhuma aparece em LBOUND/UBOUND, passada inteira para SUB, no COMMON ou dentro de registro de GET/PUT; todo ERASE de matriz estática tem descritor. Pelo uso: VIGA ST_1b78 = 20 (antes engolia `V_1bc8!`..`V_1bfc!`), ARMADURA ST_0f7a/ST_11e2 = 132, ST_0ece/ST_0f06 = 13, ST_0f3e/ST_0f4e/ST_144a$ = 3, ST_0f5e = 6, PILAR ST_123c = 12; as de índice só `v` com FOR de limite variável (VIGA ST_19a0, ST_19e0, ST_1b00, ST_1b28, ST_1b50) ficam com o espaço até a matriz seguinte, que é a mesma memória no original. `ERASE A_xxxx` cujo operando é um descritor estático (flag 40h) zera os elementos (`ST_(k) = 0` ou `V_ = 0`), como o ERASE de matriz estática do QB4.5 (VIGA 0x402c3, 0x41c29, 0x422cd, 0x422d6; VPLOTA 0x15c22). Afeta ARMADURA, PILAR, VIGA e VPLOTA.
  - A2, `USING` com `TAB(n)`/`SPC(n)`: o lift põe o USING na frente, mas no `.asm` os `TAB(n)`/`SPC(n)` do começo (com o `""` que segue o B$FTAB) vêm antes do B$USNG. No QB4.5 esse `""` não consome campo do formato; dentro do USING do QB64 consome (erro 13 no ARMADURA 0x247a2 e no VIGA 0x2297e). O tradutor tira esses itens para um `PRINT` antes do `PRINT USING`: `RT_LPTABRE: PRINT #RT_LPT, TAB(20); "";: PRINT #RT_LPT, USING ...`. TAB no meio ou no fim da lista fica dentro do USING, como no lift. Ocorre em ARMADURA, DESDIM, DESENHO, LAJEMONT, PILAR, PILAREDI, PILGEEDI e VIGA.
  - A3, `CLOSE` sem número vira `RT_CLOSE` (RT45): fecha tudo e zera `RT_LPT`, e o próximo LPRINT reabre a impressora em acréscimo. No original a LPT1 do LPRINT não fecha; os bytes saem iguais.
  - A5, `LPRINT USING` também abre a impressora (`RT_LPTABRE: PRINT #RT_LPT, USING ...`), como o LPRINT simples.
  - A6, ON KEY dentro de SUB: ver a seção acima.
- **Pedidos da família VIGA** (`tests/retraducao/viga/PEDIDOS-TRADUTOR.md`). Programas precisam ser regenerados. Conferido com o `correcoes.json` reduzido à PROTECAO e aos contornos de P4, P5 e R3: a1 30/32, b 16/16, c1 37/38, k1 9/9, m1 58/58, p2 9/13, p3 36/37, v1 21/21, x1 22/22 (os diferentes são do traçado gráfico, R5/R6).
  - P1: todo `DIM` de matriz vira `REDIM` (a matriz já foi declarada `REDIM SHARED` no início; o DIM do QB64 dá erro 10 na execução).
  - P2 = A2 (TAB antes do USING) e P3 = A1 (estáticas, descritor e ERASE).
  - P5: `correcoes.json` aceita a chave `"0xEND#n"` para o n-ésimo comando do mesmo endereço no lift (VIGA 0x2a5d0, 0x45626, 0x4568c). A chave sem `#` continua valendo para todos os comandos do endereço.
  - R1: a impressora é sempre o arquivo #255 (com FREEFILE ela pegava o #1 e o `OPEN ... AS #1` do programa dava erro 55).
  - R2: `RT_CLOSE` fecha os arquivos 1 a 254; a impressora continua aberta, como a LPT1 do BRUN45.
  - R4: `FILES` sem arquivo escreve a pasta e dá erro 53, como o QB4.5 (o ON ERROR do programa escreve " Nenhum Arquivo Encontrado").
  - R8: `SPC(n)` no PRINT da tela vira `RT_SPC$(n)`: escreve o que cabe na linha e continua na seguinte, como o QB4.5.
  - S1: erro de execução sem ON ERROR do programa: o tradutor liga `ON ERROR GOTO RT_ERRO_FATAL` antes do `RT_INICIO` (e o `RT_REARMA_ERRO` volta para ele quando o programa não tem tratador); `RT_ERRO_SEM_TRATADOR` grava `erro N sem tratador na linha L do .BAS` no log, escreve a mensagem na tela e termina (sem roteiro, espera uma tecla). Erro dentro de um tratador continua abrindo a janela do QB64. `tools/roda_retrad.sh` roda uma cópia de si mesmo (mudar o script durante uma execução não a quebra).
  - S2: a regra do relógio do `compara_retrad.py` vale também para as linhas de realce.
  - R5/R6 (WINDOW → pixel e traçado do LINE do BRUN45): ficam em `src-original/comum/RT45GFX.BM` (outro dono), incluído por todo programa logo depois do RT45.BM.
  - P4: PRINT USING que o lift parte em dois porque um item é calculado com CALL no meio do comando (VIGA 0x2a4bc/0x2a5a8 e 0x2a5d0/0x2a6d3, `MAX` do MIXT). Quando um `[L]PRINT [#n,] USING` termina em `;` e o próximo `PRINT x` vem sem `B$EVCK` entre os dois (o comando começa com B$EVCK), ele continua no mesmo canal: `USING RT_USING_RESTO$(fmt, k)`, o formato a partir do campo k + 1 (RT45). Com isso os contornos de P4 e P5 da VIGA (0x2a5a8, 0x2a6d3, 0x2a5d0, 0x45626, 0x4568c) deixam de ser necessários: conferido nos casos c1, x1, b e a1.
  - R3 (com o D7 do DESENHO): a coluna da LPT1 conta só caracteres >= 32 (FF, ESC e os bytes de controle não andam; CR volta a 0, BS volta uma). LPRINT sem USING sai item a item pelo RT45 (`RT_LPS`, `RT_LPTAB`, `RT_LPSPC`, `RT_LPVIRG`, `RT_LPFIM`): TAB, SPC e "," partem dessa coluna, e o item que não cabe na linha começa na seguinte (VIGA 0x19d54: ESC N 6 deixa a coluna em 2, e os 79 traços não cabem). LPRINT USING continua com `PRINT #RT_LPT, USING` e o `RT_LPTQUEBRA 0` logo depois acerta a coluna e a quebra na largura. Número sai como no PRINT (`STR$` e um espaço).
- **Primitivas gráficas do BRUN45** (`src-original/comum/RT45GFX.BI/BM`, `tests/retraducao/gfx/GRAFICO.md`; VIGA R5/R6, FORMA R2, PILAR P9/P13). O tradutor emite `RT_LINE x1, y1, x2, y2, f, cor, estilo`, `RT_PSET x, y, f, cor` (PSET e PRESET), `RT_CIRCLE x, y, r, f, cor, início, fim, aspecto`, `RT_PMAP!(v, n)`, `RT_GCAIXA ...: GET (RG_GX1, RG_GY1)-(RG_GX2, RG_GY2), m: RT_GFIM` e `RT_GPONTO ...: PUT (RG_GX1, RG_GY1), m, ação: RT_GFIM` no lugar dos comandos do QB64, com os bits de `f` de `tests/retraducao/gfx/PEDIDOS.md`. Os ângulos e o aspecto do CIRCLE (B$CSTT, B$CSTO, B$CASP, que o lift mostra como comentário antes do B$CIRC) entram no `RT_CIRCLE` seguinte. Argumentos por referência: SINGLE simples vai direto; expressão estendida passa por `RT_SNG!`; o resto vai entre parênteses (o QB64 converte; conferido em QB64_T9); INTEGER (cor, estilo) por literal, variável INTEGER ou `CINT(...)`. As sondas `tests/retraducao/gfx/roda.sh` (oráculo `retrad_gfx_s1`/`s2`) continuam com 0 pixel diferente; a sonda STY da FORMA (`tests/retraducao/gfx/QB64_STY.BAS`, fase do tracejado na horizontal da direita para a esquerda e nos lados do B) sai igual ao `STY.oraculo.OUT`. No SCREEN 2 qualquer cor diferente de 0 acende (PILAR P13, `RG_COR_DEF`).
- **Pedidos da família DESENHO** (`tests/retraducao/desenho/PEDIDOS-TRADUTOR.md`).
  - D1/D2: são o P1 da VIGA (DIM vira REDIM) e o A2 da armação (TAB antes do USING); os contornos `gera_redim.py` e `gera_usingtab.py` deixam de ser necessários.
  - D3: `tools/common_familia.py` dá a matriz sem sufixo pelo tamanho do elemento do DIM/REDIM (4 bytes = SINGLE, como o tradutor) e conta os argumentos crus de B$GGET/B$GPUT. O tipo que vem só do DIM não entra no cálculo do fim automático do bloco (o "4 bytes (!/&/$)" é ambíguo). DESENHO: o bloco continua DS:0DC0..1E06, agora com A_1d76!, A_1da4!, A_1dd2! (277 variáveis, as mesmas do contorno `gera_common.sh`). Os outros blocos não mudaram.
  - D4: com os atributos exatos dos dois lados (`telas.raw` do oráculo e `.atr.txt` da V1), o `compara_retrad.py` não compara mais o realce, que deriva deles e desempata diferente quando dois atributos empatam como o mais comum.
  - D7: ver o R3 da VIGA acima.
- **Pedidos da família PILAR** (`tests/retraducao/pilar/PEDIDOS-TRADUTOR.md`).
  - P14: a continuação do PRINT USING (VIGA P4) só vale sem B$EVCK e sem B$PE.. (fim de PRINT: B$PEOS, B$PER4...) entre os dois comandos. Nos 28 programas só sobram as duas do VIGA (0x2a5a8, 0x2a6d3).
  - P1/P4 (e FORMA P2): `ERASE` de matriz dinâmica do programa ou do COMMON vira `REDIM m(-32768 TO -32768, ...)`, o estado "não dimensionada" do RT45, com o sufixo e o número de índices do COMMON ou das declarações. O ERASE do QB64 deixava a matriz sem limites e o LBOUND do `RT_COMMON_GRAVA` dava erro 9 no CHAIN seguinte; acesso depois do ERASE continua dando erro 9, como no original.
  - P5: `common_familia.py --nome NOME` grava `COMUM_<NOME>.*` na pasta da família. `tools/cobertura.py` gera os dois blocos do PILAR (PILAR com PILAREDI; PILAREDI com PILGEEDI, PIPROEDI e PIGRAEDI), e cada EXE usa o último bloco em que aparece.
  - P11: no `RT_INKEY$` do roteiro, consulta depois de o programa escrever (o cursor mudou de lugar) recomeça a conta das duas consultas vazias, como o KEYFEED, que só põe a tecla com a tela parada; depois de 20 consultas vazias seguidas a tecla sai de qualquer jeito.
  - P12: `SQR` vira `RT_SQR##`, que devolve NaN para negativo sem erro (o FSQRT do x87 do oráculo); `CINT`/`CLNG` de uma expressão com `RT_SQR##` vira `RT_CINT%`/`RT_CLNG&`, que dão o "inteiro indefinido" do x87 (-32768, -2147483648) para NaN. LOG de não positivo não foi medido no oráculo e continua com o erro 5 do QB64.
- **Pedidos da família FORMA** (`tests/retraducao/forma/PEDIDOS-TRADUTOR.md`).
  - P1: coberto pelo DIM que vira REDIM (VIGA P1). P2: coberto pelo ERASE do PILAR P4.
  - P3: `B$GGET/B$GPUT(DS, dados, descritor)` é matriz estática reservada no DGROUP, sem DIM no código (FORMEDCA 0x10eb1): `DIM SHARED A_27d0%(0 TO 700)` e `A_3424%(0 TO 210)` pelo descritor, e o elemento de partida pelo endereço dos dados.
  - R1: `TAB(n)` no PRINT da tela vira `RT_TAB$(n)`: com o cursor depois da coluna n, vai para a coluna n da linha seguinte e só rola se já estava na última linha da janela (FORMPLOT 0x11392).
  - R2: reproduzido pelo RT45GFX (sonda STY).
  - R3: `RT_ARQ$` aplica as regras do DOS a cada parte do caminho, medidas no oráculo (sonda `QB45_T14.BAS`): nome com mais de 8 caracteres, nome vazio antes do ponto (`C:\.FRM`), mais de um ponto, `..` acima da raiz, curinga (`*`, `?`, menos no FILES) ou caractere que o DOS recusa (`" + , ; < = > [ ] |` e controles) dão erro 64; extensão com mais de 3 caracteres é cortada (`LONGO.ABCDE` grava `LONGO.ABC`); espaço some (`A B.TXT` grava `AB.TXT`); nome vazio dá erro 52; arquivo que não existe, 53; pasta que não existe, 76. Depois do erro o `RT_ARQ$` devolve `?`, que o Windows recusa: com `RESUME NEXT` o OPEN também falha e nada é gravado. Não reproduzido: `C:\`, `C:\.` e drive inexistente como nome de arquivo (75 no oráculo) e os nomes de dispositivo com extensão (`NUL.TXT`).
- **Pedidos do VPLOTA** (`tests/retraducao/viga/PEDIDOS-TRADUTOR.md`, seção VPLOTA).
  - P6: `GOTO` marcado `leva ST0 = a` para um rótulo cujo 1o comando é `v = ...` sem a junção no lift (o salto cai no FSTP do FOR; VPLOTA 0x56477 e 0x14a66) vira `v = a: GOTO L_<end>_v`, com o rótulo novo depois da atribuição, como a junção `??{ST0 = a | b}`.
  - R9: `OPEN` FOR OUTPUT de dispositivo do DOS: PRN e LPT1..3 (com ou sem ":") vão em acréscimo para o arquivo da impressora do RT45, depois do que o LPRINT já mandou (`RT_DISP%` fecha a impressora do LPRINT; o próximo LPRINT reabre); COM1..4, AUX e NUL vão para o NUL do Windows.
  - R10: `STR$` e `PRINT`/`PRINT #`/`LPRINT` de DOUBLE saem por `RT_STR8$`, como o B$STR8: 16 algarismos significativos sem os zeros à direita, espaço ou "-" na frente, sem o 0 antes do ponto; notação fixa se couber em 16 algarismos inteiros ou 16 casas decimais, senão mantissa e `D` com expoente de 2 algarismos. Sondas `tests/retraducao/QB45_T11.BAS` e `QB45_T12.BAS` no oráculo (37 valores; `RT_STR8$` dá os mesmos textos). SINGLE já saía igual (7 algarismos).
  - R11: `MID$` (função e comando), `LEFT$`, `RIGHT$`, `SPACE$`, `STRING$` e `INSTR` com início/contagem inválidos dão erro 5, como no QB4.5 (sonda T11: comprimento ou contagem negativos, início menor que 1); o QB64 aceitava. `STRING$(n, 300)` usa o código AND 255, como o original. `CHR$(256)` e `ASC("")` já davam erro 5 nos dois.
  - R12: o contador de consultas vazias do `RT_INKEY$` volta a zero a cada tecla do roteiro, também as lidas por LINE INPUT/INPUT$ (corrigido no d134727).
- **15/10/2026, v1-difs (diferenças dos casos v2par).** Todos os programas precisam ser regenerados e recompilados com o `src-original/comum` novo (inclui o arquivo novo `RT45X87.h`).
  - `^` como o B$POW4/B$POW8 do BRUN45 (logaritmo: FYL2X, F2XM1, FSCALE; desde 16/10/2026 pelo modelo fixo em software, o mesmo da V2) e `SQR` com FSQRT em 80 bits: ver "Ponto flutuante", regras 9 e 10. Muda o último bit de toda potência (633 `RT_POT##` nos 28 programas); na cobertura de referência e nos 17 casos v2par, o único resultado que mudou foi o da laje em balanço (`v2par_laje_balanco`, As+ 1,50, agora igual ao oráculo).
  - `RT_PU#`: −0 sai " 0.00" (tabela do B$USNG).
  - B$EVCK: `RT_EVCK` e as linhas do tradutor antes dos saltos para trás (4.538 linhas nos 28 programas), ver "ON KEY pelo roteiro". O roteiro passa a guardar o `{ESPERA texto}` na fila (a leitura de teclado o pula).
  - Tradutor, tabela `CORRECOES`: DESENHO 0x38ebb, 0x38f11, 0x3942a, 0x39480 (produto de comparações em ponto flutuante: Bf/Hf = −0 no balanço, como o .SEC do original).
- **Rodada de 15/10/2026 depois do d134727** (cobertura com o RT45 e o RT45GFX do repositório, correcoes.json das famílias como estavam): piloto 27/29 (FRE); viga a1 32/32, b 15/16 e x1 21/22 (só a linha em branco a mais do contorno R3 0x19d54, que já não é necessário: sem ele 16/16 e 22/22), c1 38/38, k1 9/9, m1 58/58, p2 13/13, p3 37/37, v1 21/21 e os 11 vpl_* sem diferença; laje calc 34/34, calc2 31/32 (TIMER), fluxo 77/80 (FRE), geom 13/16 e menus 36/43 (FRE), param 41/41, teclas 13/14 (FRE); armação 8 casos sem diferença; pilar dim 23/23, geo 55/59, graf 15/15, poliinv 14/14, ref_pilaredi 9/9, sec 21/21, secoes 14/14, teclas 14/15, trava 4/5, verif 5/5, verif2 8/8; desenho det 52/52, edc 28/29, graf 8/9, menu 34/34, p10 34/34, p2 28/28, p3 46/46, p5 61/61, p6 71/71, vis 6/7; forma edita 35/35, imprime 15/15, montagem 33/33, plota 22/22, teclas 7/7. As telas e impressões gráficas da viga, do pilar e da forma que diferiam por traçado agora batem.
- **Depois do 8983b7e, com os `correcoes.json` do pilar, da forma e do desenho reduzidos à PROTECAO** (contornos P1/P4/P14 do pilar, P1/P2/R1 da forma e D1/D2 do desenho retirados): pilar dim 23/23, geo 55/59, graf 15/15, poliinv 14/14, ref_pilaredi 9/9, sec 21/21, secoes 14/14, teclas 14/15, trava 4/5, verif 5/5, verif2 8/8 (os mesmos números com os contornos); forma edita 35/35, imprime 15/15, montagem 33/33, plota 22/22, teclas 7/7; desenho det 52/52, edc 28/29, graf 8/9, menu 34/34, p10 34/34, p2 28/28, p3 46/46, p5 61/61, p6 71/71, vis 6/7 (os diferentes do desenho são a data 10-15-2026 de runs antigos do oráculo, D5).
- **Rodada de 15/10/2026 no v1-difs** (os 28 programas regenerados e recompilados com o RT45 do v1-difs; um caso de cada vez; scripts `tests/retraducao/*/roda_casos.sh` e, para os v2par, o roteiro de `V2PAR.md`): piloto 27/29 (FRE); laje calc 34/34, calc2 31/32 (TIMER), fluxo 77/80, geom 13/16, menus 36/43 e teclas 13/14 (FRE), param 41/41; viga a1, b, x1, c1, k1, m1, p2, p3, v1 e os 11 vpl_* sem diferença (452 itens, contando os arquivos da obra que o `roda_casos.sh` da viga compara); armação 8 casos sem diferença (191); pilar dim 23/23, geo 55/59, graf 15/15, poliinv 14/14, ref_pilaredi 9/9, sec 21/21, secoes 14/14, teclas 14/15, trava 4/5, verif 5/5, verif2 8/8; desenho det 51/52, edc 29/29, graf 9/9, menu 34/34, p10 34/34, p2 28/28, p3 45/46, p5 61/61, p6 71/71, vis 7/7; forma edita 35/35, imprime 15/15, montagem 33/33, plota 22/22, teclas 7/7 (e os arquivos da obra iguais). Nada piorou em relação à rodada depois do d134727: det (d09) e p3 (e03) diferem pelo cabeçalho de marca cortado pela janela do DESDIM, que a tabela do `compara_retrad.py` não troca; com os EXE da main 75cbbab (antes do v1-difs) os dois dão o mesmo 51/52 e 45/46 (a rodada do d134727 é anterior à marca OpenStrut); edc, graf e vis melhoraram. Os 17 casos v2par: ver `tests/retraducao/V2PAR.md`.
- **Rodada de 16/10/2026 no v1-difs, com o modelo fixo do x87** (FYL2X/F2XM1 em software, regra 9; os 28 programas recompilados): a mesma cobertura e os 17 v2par, um caso de cada vez, saem iguais à rodada de 15/10 linha a linha nas saídas do `compara_retrad.py`, menos o FRE. Numa passada o VPLOTA do `vpl_edv4` saiu sem aviso depois da tecla 61 do roteiro (a montagem das folhas; o log para ali e o processo não ficou rodando), e faltaram as telas e13 a e17 e os dois arquivos da obra; o VPLOTA não usa `^`. Rodado sozinho duas vezes e de novo com a família viga inteira: 19/19 telas e 2/2 arquivos, como antes. Fica registrado como queda pontual, sem causa achada.
- **PRINT na borda da tela** (sonda `QB45_T15.BAS`, 22 casos de última coluna e última linha, `;` no fim, VIEW PRINT, TAB, SPC, vírgula): o PRINT do QB64 já faz o mesmo que o BRUN45, menos três pontos, agora no RT45: a vírgula usa zonas de 14 colunas e a zona que não cabe inteira (71) passa para a linha seguinte (`RT_VIRG$`; o QB64 punha o item na coluna 71); `SPC(n)` reduz n módulo a largura; sem VIEW PRINT a janela de rolagem é 1..24 (a linha 25 fica fora), e o `TAB` que volta para a linha seguinte rola nela. Com isso os 22 casos saem iguais ao oráculo, texto e cursor. A vírgula do LPRINT segue a mesma regra das zonas.
- **CLS em modo gráfico** (G4; sonda `QB45_T16.BAS`): `CLS`, `CLS 0` e `CLS 1` põem o último ponto no centro da área do VIEW (a mesma conta da troca de VIEW); `CLS 2` não mexe nele. O tradutor emite `RT_CLS n`, que chama `RG_CLS` (RT45GFX). Os 8 casos da sonda saem iguais.
- **Pedidos da família LAJE** (`tests/retraducao/laje/PEDIDOS-TRADUTOR.md`). Programas precisam ser regenerados. Conferido em 15/10/2026 com o `correcoes.json` da família reduzido às marcas de PROTECAO: piloto 27/29, calc 34/34, calc2 31/32 (só o trecho que pisca por TIMER), param 41/41, geom 13/16, menus 36/43, teclas 13/14 (os diferentes são o FRE do LAJEGRAV) e fluxo 76/80, que agora passa do LAJEMONT até o LAJEPROC (FRE e, na impressora, as horas e o traçado do LINE na cópia da tela, R6 da VIGA).
  - P1 SWAP inline, P8 `RT_SNG!`/`RT_DBL#`, P11 comparações e FOR: ver "Ponto flutuante" (regras 6 a 8) e o tradutor.
  - P9 quebra da LPT1, P10 cursor do LINE INPUT gráfico, P12 `LINE INPUT ;`, P13 CHAIN com o estado de tela: ver "Telas, adaptadores e impressora".
  - P14 `FILES`: o cabeçalho é o diretório sem a barra final, menos na raiz (`C:\SISTRUT\EXEC40`, `C:\`), como o QB4.5.
  - P7 relógio: `tools/compara_retrad.py` aceita como "igual (relógio)" a tela, a impressora ou o arquivo da obra (`--obra <pasta C: da V1>`, arquivos de `<runs>/obra`) cuja única diferença são horas `HH:MM[:SS]` na mesma posição, as duas entre a partida do relógio fixo (`--relogio`, padrão 12:00:00) e 120 minutos depois (`--janela`). Uma diferença de outro texto na mesma linha, de tamanho, ou uma hora fora da janela continua DIFERE. O relógio da V1 não mudou.

## ON ERROR por módulo

No QB4.5 cada módulo tem o seu tratador. As SUBs 08C4 e 0DBE do MIXT ligam `ON ERROR GOTO` para o tratador do MIXT (`SOUND 440,2: RESUME NEXT`); depois que elas voltam, o tratador do módulo principal continua valendo para o código dele. No QB64 há um tratador só, e o rótulo tem que estar no nível de módulo. Convenção: o tratador do MIXT é o rótulo `MIXT_0030` (`MIXT_MOD.BI`); todo `ON ERROR GOTO L_x` do programa grava `RT_ONERR = &Hx`; as SUBs do MIXT chamam `RT_REARMA_ERRO` ao sair, que religa o tratador do programa pelo `RT_ONERR` (SUB gerada por EXE). COMPILADO.

## Telas, adaptadores e impressora

- A placa vem da configuração do gerenciador (`V_0dcc_placa$`): HER → SCREEN 3, CGA/MCG → SCREEN 2, EGA/VGA → SCREEN 9 com `COLOR , 1`. A instalação do oráculo usa CGA, e o piloto foi conferido nela. Para usar EGA/VGA na V1 basta a configuração do gerenciador; não há escolha nova.
- Impressora: tudo o que o original manda para LPT1 (LPRINT pelo DOS e a cópia da tela pela BIOS) vai, na mesma ordem e byte a byte, para um arquivo: `SISTRUT_IMPRESSORA`, ou `<SISTRUT_SAIDA>impressora.prn`, ou `IMPRESSORA.PRN` na pasta corrente, em modo de acréscimo. O conteúdo é o da impressora Epson do original (com os ESC do LAJE.INI e o gráfico ESC L). Para imprimir no Windows: `copy /b IMPRESSORA.PRN \\<maquina>\<impressora>` numa impressora que aceite ESC/P; no Linux/Mac, `lpr -o raw`. Uma conversão para PDF/imagem (renderizar ESC/P) fica para depois e não muda o arquivo.
- **CHAIN leva o estado de tela** (arquivo de troca versão 2, `SISTRUT CHAIN 2`): além da tela de texto, o `VIEW PRINT` e, em modo gráfico, a paleta, a cor do texto, o `VIEW`, o `WINDOW` e a página inteira (bytes da imagem do QB64). O `RT_INICIO` do programa chamado restaura com `RT_SCREEN` do mesmo modo antes do nível de módulo. O BRUN45 não troca o modo no CHAIN: o LAJEMONT não tem SCREEN e escreve sobre o desenho do LAJEGEOM. Para isso o tradutor manda `VIEW PRINT`, `VIEW` e `WINDOW` para `RT_VIEWPRINT`, `RT_VIEW t, x1, y1, x2, y2, cor, borda` e `RT_WINDOW t, x1, y1, x2, y2` (t = 0 sem argumentos, 1 = SCREEN, 2 = normal; cor/borda -1 = ausente, como no B$VIEW), que guardam o estado. O ponto corrente do gráfico (para STEP) não passa. Linhas escritas à mão em `correcoes.json` com `VIEW`/`WINDOW` diretos não entram no estado.
- **Cursor do LINE INPUT em modo gráfico**: com roteiro, `RT_LINEINPUT` desenha um bloco cheio (8 pixels × altura da fonte, na cor do texto) na célula do cursor enquanto espera cada tecla e devolve os pixels depois, como o BRUN45 (caso `retrad_laje_calc2`, tela k04). INPUT$/INKEY$ não desenham. Sem roteiro fica o LINE INPUT do QB64.
- **`LINE INPUT ;`** (B$LNIN com opção 3, lida no `.asm`): `RT_LINEINPUTPV`, que não escreve o CR LF depois do ENTER. As rotinas do MIXT usam opção 1.
- Fim de linha do `PRINT #` no QB64: CR LF no Windows, LF no Linux/Mac. Para a impressora sair igual fora do Windows, `RT_LPTABRE` vai precisar escrever CR LF explicitamente (NÃO TESTADO fora do Windows).

## Verificação de licença do original

Decisão do dono: os trechos de verificação de licença do original foram desativados, e o programa segue como se a verificação tivesse passado. Os comandos desses trechos levam a marca `PROTECAO`, na tabela `CORRECOES` de `tools/retraduz.py` (LAJE, LAJEGRAV, LAJEPROC) e em `src-original/<familia>/correcoes.json` (as outras famílias). O tradutor emite cada comando marcado como o comentário `' PROTECAO (removido)`, e um desvio substituído sai como `GOTO` com o comentário `' PROTECAO: verificacao de licenca do original desativada`. `tools/cobertura.py` conta, por EXE, as linhas marcadas.

O pedido de troca de disquete ("Coloque o Disco LAJE no Drive", quando a pasta é A:\ ou B:\) é comportamento do programa e fica.

## Marca OpenStrut

Decisão do dono: o projeto se chama OpenStrut e diz em tela que é engenharia reversa independente do SISTRUT 4.0; comportamento, cálculo, teclas, nomes de arquivo, caminhos e formatos de arquivo continuam os do original.

- A troca é uma camada do tradutor, não edição à mão: `src-original/marca.json` lista cada texto do original, o texto do OpenStrut, onde aparece e o motivo. `tools/retraduz.py --marca openstrut` (padrão) troca a string literal inteira que for igual a um texto da tabela, no código (não em comentário) e fora de `PRINT #`/`WRITE #` para arquivo. `--marca original` não troca nada. O cabeçalho do `.BAS` diz OpenStrut.
- Textos do original com nome de pessoa ou da empresa do original ficam na tabela só como sha256 (`original_sha256`, ver `tools/marca.py`). O tradutor reconhece o literal pelo hash. O `compara_retrad.py` e o `troca_semente.py --marca original` precisam do texto e o leem de `V1_MARCA_ORIGINAL`, um JSON fora do repositório (a lista dos textos, ou uma `marca.json` com o campo `original` em claro); sem ele, o comparador avisa e essas trocas ficam de fora.
- Largura: o texto novo tem o mesmo número de caracteres do antigo (o tradutor recusa a tabela se não tiver). Assim a tela de 80 colunas, as colunas seguintes (o `EDITOR` do título do SISEDIT, o ` C:\DOS\CHKDSK /F` da ajuda do gerenciador), os atributos e a impressão ficam nas mesmas posições.
- O que muda: o título e o crédito na abertura do gerenciador, a linha 3 da tela deixada no CHAIN, a ajuda do gerenciador, o título do SISEDIT, o cabeçalho do menu de cada módulo, a mensagem de saída e o nome do licenciado, que aparece no cabeçalho dos menus e em toda tela, desenho ou relatório impresso em que o original o mostrava (desenho do LAJEPROC, relatórios do LAJECALC, LAJEGEOM, ARMADURA, VIGA, PILAR, PILAREDI, DESDIM, DESGRAF...) e passa a ser "OpenStrut (eng. reversa)", o crédito no cabeçalho dos relatórios. Nenhuma linha de impressão foi acrescentada.
- O que fica (lista completa em `marca.json`, chave `ficam`): nomes de EXE do RUN/CHAIN, caminhos `C:\SISTRUT\...`, nomes de arquivo 8.3 (`SISTRUT.INI`, `.LAP`, `.PIP`, `.DSP`, `.FOP`; `OPENSTRUT.INI` tem 9 caracteres e dá erro 64), o nome de parametrização `SISTRUT`, o texto "Leitura do Modulo" e a linha 5 da tela do CHAIN (os módulos leem a configuração da linha 5), a linha de assinatura do formato dos arquivos gravados (`.LAJ`, `.RLP`, `.REP`, `.COL`, `.FRM`, `.AVF`, `VPLOTA.INI`, `SISTRUT.INI`, `.PUB`), as versões ("Versao 4.0", "Versao 3.2") e os comentários `PROTECAO`.
- Comparação com o oráculo: `tools/compara_retrad.py` aplica a mesma tabela ao oráculo antes de comparar (`--marca openstrut`, padrão, ou `V1_MARCA`): texto e realce das telas, texto da impressora e, com a fonte 8x8 do QB64 PE, texto escrito em desenho CGA e na cópia gráfica da tela para a impressora (ESC L). Só a cópia de tela da versão A (faixas de 8 linhas, CGA) é tratada; nas versões B e C (VIGA, DESGRAF, DESIMP, DESINIT, FORMIMP) e em EGA/Hercules, texto de marca dentro do desenho sai como diferença. Os arquivos da obra são comparados sem troca. No fim sai a contagem (`marca: trocas no oráculo: ...`). `tools/troca_semente.py` e `tools/roda_retrad.sh` escrevem a linha 3 da tela de entrada como o SISTRUT.BAS do repositório (`V1_MARCA=original` para EXE gerados com `--marca original`).
- Prova (15/10/2026, antes da preparação do repositório público; o commit 17ed9d4 é do histórico de desenvolvimento, e depois dele as linhas `PROTECAO` passaram a sair sem o texto do comando). (a) `tests/retraducao/marca/prova_original.sh`: os 28 `.BAS` gerados com `--marca original` são iguais byte a byte aos do commit 17ed9d4, então os resultados do oráculo de antes continuam valendo; e as 61 linhas que mudam entre aquele commit e os fontes com a marca são as mesmas linhas com as strings da tabela trocadas (fora o cabeçalho). (b) EXE gerados com a marca contra o oráculo com a tabela aplicada, os mesmos números de antes: piloto 27/29 (as 2 são o FRE; a troca pegou 9 textos de tela, o nome do licenciado no desenho CGA e na cópia gráfica da impressora); armacao 191/191 nos 8 casos (o licenciado trocado 14 vezes nos relatórios impressos de 4 casos); sistema 154/155 nos 10 casos (1 = FRE do SISEDIT), `SISTRUT.INI` e `TESTE.INI` iguais byte a byte e a linha 4 e 5 da tela do CHAIN iguais nas 8 sondas. Com `--marca original` na comparação, as telas com marca do piloto saem diferentes (controle).

## Roteiros e comparação automática

- `tools/roda_retrad.sh <bin> <EXE> <roteiro> <saída> <pasta C:>`: cria a tela de entrada do gerenciador (`tools/troca_semente.py`), roda o EXE com `SISTRUT_ROTEIRO`, espera a cadeia de CHAIN acabar e deixa `telas/NNN_nome.txt`, `.realce.txt`, `.png` e `impressora.prn` no formato do oráculo.
- O roteiro é o do oráculo (README do oráculo, fora do repositório). A V1 lê cada tecla quando o programa pede; `{PAUSA}`, `{ESTAVEL}` e `{LIMITE}` não se aplicam, e `{ESPERA}` só vale para a tecla presa que o `RT_EVCK` entrega num laço ("ON KEY pelo roteiro"). `{TELA nome}` grava a tela quando o programa pede a tecla seguinte. INKEY$ devolve vazio nas duas primeiras consultas depois de cada tecla, como o KEYFEED, que só põe a tecla quando a tela para; sem isso a rotina MIXT 07F1, que esvazia o teclado antes de cada pergunta, comeria as teclas.
- `tools/compara_retrad.py <runs/CASO do oráculo> <saída>`: telas (texto e realce), PNG (pixel aceso/apagado) e `impressora.prn` (bytes), com a marca do OpenStrut aplicada ao oráculo (seção "Marca OpenStrut").
- Caso do piloto: `tests/retraducao/lajeproc_e2e.sufixo.txt` (comum) e `lajeproc_e2e.oraculo.txt` (o mesmo, com a entrada pelo gerenciador). Dados: a obra E2E gravada pelo original numa execução do oráculo (`runs/caso_a_laje-20261014-181225/obra`).

```sh
bash tools/roda_retrad.sh <bin> LAJE tests/retraducao/lajeproc_e2e.sufixo.txt <saída> <pasta C:>
python -I tools/compara_retrad.py "$ORACULO/runs/retrad_lajeproc-20261014-184518" <saída>
```

`<pasta C:>` tem a obra na raiz e os .INI da instalação em `SISTRUT/EXEC40/`.

## Tradutor semiautomático (`tools/retraduz.py`)

```sh
python -I tools/common_familia.py laje 0x0dc0 0x1342 LAJE LAJEGEOM LAJECALC LAJEMONT LAJEGRAV LAJEPROC
python -I tools/retraduz.py LAJEPROC          # -> src-original/laje/LAJEPROC.BAS (--marca original: sem a troca de marca)
bash tools/regenera.sh src-original           # os 28 programas, uma família por processo
bash tools/qbcompile.sh 'C:\...\src-original\laje\LAJEPROC.BAS' 'C:\...\LAJEPROC.exe'
```

O tradutor lê cada expressão do lift com a precedência do QB, infere o tipo, aplica as regras de ponto flutuante, troca os comandos do runtime pela tabela acima, monta SUBs e parâmetros, declara as variáveis e escreve o fonte em CP437 (as strings do original, ex. "─", são bytes CP437; comentários sem acento). O que não reconhece sai como `'RETRAD?` e aparece como aviso.

Cobertura dos 28 EXE com dump: `tools/cobertura.py` gera tudo em `$V1_TRAB/cobertura` (padrão: `v1-retrad/cobertura` na pasta temporária; sem tocar em `src-original/<familia>`), compila e escreve `COBERTURA.md` (linhas, avisos, `'RETRAD?` de comando e de dado, compila sim/não, linhas PROTECAO por EXE). O resultado da última rodada está nesse arquivo. Rodada de 15/10/2026: os 28 EXE (com o DESEDCAO e o dump novo do PILAR, realinhado) geram e compilam no QB64 PE 4.7.0 com o RT45GFX atual, com 0 `'RETRAD?` de comando e 0 avisos; o caso do piloto continua 27/29.

Outras conversões do tradutor (além das do piloto):
- Valor que chega a um rótulo por dois caminhos (`v = ??{ST0 = a | b}`, FOR com STEP variável): os GOTO marcados `leva ST0 = a` viram `v = a: GOTO L_x_v`; quem cai no rótulo faz `v = b`, e o rótulo novo `L_x_v` fica depois.
- `??` no meio de trechos de dado lido como código sai como `'RETRAD? ... ?? dado` (não é comando).
- Atribuição dividida no `=` de nível zero (destinos como `A_1b7e!(i, CINT(x - (y = 0)))`).
- SWAP inline: o BC compila `SWAP a, b` de duas variáveis simples sem o runtime (MOV SI/BX + MOV/XCHG palavra a palavra, ou MOV AX/DX + XCHG em [BP-k]), e o lift mostra `?? n bytes ... XCHG`. O tradutor lê o `.asm` do dump, reconhece o padrão e escreve `SWAP x, y` (tipo pelo tamanho: 2 = %, 4 = ! ou & pelo tipo conhecido, 8 = #). Um `?? ... XCHG word ptr` que não casa com o padrão vira aviso. Na família LAJE, os 19 casos do PEDIDOS-TRADUTOR P1 saem iguais aos de `correcoes.json`.
- `MID$(v$, p[, n]) = x`, `ENVIRON`, `WIDTH`, `VIEW`, `CIRCLE`, `GET`/`PUT` gráfico com elemento de matriz e STEP, matriz local passada ao GET/PUT.
- Matriz que só aparece em DIM/ERASE recebe o tipo pelo tamanho do elemento do DIM.
- Correções em `correcoes.json` da família (`{"EXE": {"0x1a2b3": [...] | "PROTECAO"}}`) somam-se às da tabela `CORRECOES`; uma linha `"lift: ..."` passa pelo tradutor (ex.: DESINIT 0x4ce7c, AND de LONG que o lift leu como dois INTEGER; DESENHO 0x38ebb, 0x38f11, 0x3942a e 0x39480, `(i > 0) * (i < n + 1) * b`, em que o `.asm` converte cada comparação com B$FIL2 e multiplica no x87, `0.0 * -1.0 = -0`, e o lift mostra um produto de INTEGER; ver "Mudanças do RT45", 15/10/2026, v1-difs).
- Programas com mais de um bloco COMMON na família: `--comum-nome` escolhe o `COMUM_<nome>` dos `$INCLUDE`.

## Checklist do livro U45 (LAJEPROC)

As 24 divergências do U45 apontam onde a V1 antiga (`src-reconstructed`) se afasta do original. Na retradução o código é o do original em cada endereço. A tabela diz o que foi conferido no oráculo, pelo que o caso E2E exercita:

| divergência | onde | conferido no oráculo |
|---|---|---|
| U45-001..004 (As pela flexão, recusa da seção, armadura mínima, secundária M1·r) | GOSUB 0x5279/0x1ECB | sim: M e As da principal e da secundária da L1 (telas m01..m04) |
| U45-005, 006, 020 (negativas por continuidade, fator de direção, aviso de imposta menor) | GOSUB 0x3EE1/0x8C8B | sim para as duas continuidades da L1 (L2 e L3, telas m05..m08); o aviso não aparece no caso |
| U45-007 (escolha de bitola/espaçamento pelas tabelas) | 0x54C4/0x559C | sim (#6.3 c/20, c/12.5, c/17.5) |
| U45-008, 015 (escolha automática, guarda de cálculo feito) | item 1 | sim (telas a01, a02) |
| U45-009, 013 (impressão = desenho + LPRINT + cópia da tela) | item 5 | sim (impressora.prn igual) |
| U45-010, 011, 012 (lista de lajes, tipo 1-4, contorno tracejado) | 0x58E0, 0x7B6C | sim para T e tipo 3; "Isolada" e tipos 1, 2, 4 não |
| U45-014 (menu) | 0x10770 | sim (realce das letras igual) |
| U45-016..019 (validações e campos da modificação) | item 4 | só o caminho sem alteração (ENTER em tudo); valores impostos e BEEPs não |
| U45-021 (sem arquivo próprio) | — | sim (nenhum arquivo gravado nos dois lados) |
| U45-022, 024 (teclas F1-F10, Esc, retorno ao LAJE) | 0x270, 0x540 | retorno pelo item 6, sim; ON KEY não (roteiro não dispara) |
| U45-023 (tela de erro) | SUB 0x1AA2C | não exercitado |

Resolvidas (linha da tabela com "sim" sem ressalva): U45-001..004, 007, 008, 009, 013, 014, 015 e 021. Pendentes (ressalva na tabela ou não exercitado): U45-005, 006, 020, 010, 011, 012, 016..019, 022, 024 e 023.

Pendências do U45 que a retradução reproduz sem julgar (decisão do dono: V1 igual, inclusive em defeitos): a escolha que falha grava código 10000 e acessa `A_0e8c(10)` (erro 9 se a matriz for 0..9); o vizinho com o mesmo número de lado não é recalculado (0x1444c).

## Riscos para as próximas famílias

- COMMON entre famílias. O gerenciador (SISTRUT) tem outro leiaute de DS. Antes de traduzir o SISTRUT, descobrir onde começa o bloco COMMON dele e conferir, com o oráculo, o que o LAJE recebe (hoje o LAJE zera o COMMON com CLEAR e lê a tela, então só a tela importa). VIGA, PILAR e DESENHO precisam do mesmo levantamento (`common_familia.py`).
- Ponto flutuante. A regra de promoção bateu em todos os casos testados, mas SIN/COS/TAN/ATN e `^` do BRUN45 podem diferir de `sinl`/`powl` no último bit estendido; depois do arredondamento para DOUBLE isso é raro, e para SINGLE quase nunca. Argumentos enormes (COS(1E10)) diferem. Em cálculo iterativo (LAJECALC, PILAR) uma diferença de último bit pode mudar uma decisão discreta. Conferir com o oráculo número a número.
- Exceções do x87: no hardware, divisão por zero e overflow viram erro do BASIC; no DOSBox-X e no QB64, não. Programas que dependem do `ON ERROR` nesses casos vão se comportar como no oráculo, não como no hardware.
- PRINT USING com campo estourado por muitos dígitos sai diferente (formato com expoente do QB4.5).
- Teclado: o ON KEY pelo roteiro dispara depois de comandos de leitura e nos saltos para trás (B$EVCK); leitura dentro de SUB volta vazia e o desvio acontece depois do CALL. LINE INPUT sem roteiro usa o editor do QB64.
- Arquivos de registro (GET/PUT # com TYPE em DS), DATA/READ, as versões B e C da cópia de tela, VIEW, CIRCLE e a quebra de 80 colunas do LPRINT compilam mas não foram conferidos com o oráculo.
- PILAR 0x44a33: `JMP 4000:e5cb` cai em zeros no EXE derivado; o tradutor comenta o GOTO (`'RETRAD?`). Conferir o `realinhamento` do prep para o módulo NOM.
- O lift tem 0,4% de linhas `'??`: dado lido como código (sem efeito) e valores que chegam a um rótulo por dois caminhos (FOR com STEP variável), que pedem leitura do `.asm`.

## Arquivos de teste (`tests/retraducao/`)

- `QB45_T5.BAS` (oráculo, caso `$ORACULO/casos/retrad_t5.txt`, `runs/retrad_t5-20261014-205521`), `QB64_T5.BAS` e `QB64_T6.BAS`, com as saídas `.saida.txt`: comparações de tipos diferentes, FOR e `RT_SNG!` (regras 6 a 8).
- `QB45_T13.BAS`, `QB45_T17.BAS`, `QB45_T19.BAS` (funções matemáticas, divisão por zero, estouro), `QB45_T14.BAS` (nomes de arquivo), `QB45_T15.BAS` (PRINT na borda da tela) e `QB45_T16.BAS` (CLS gráfico), com as saídas do oráculo (`.saida.txt`; runs `retrad_t13`..`retrad_t19` de 15/10/2026). `QB64_T17.saida.txt`: o T17 no QB64 sem o RT45 (para na divisão inteira por zero).
- `QB45_T11.BAS` e `QB45_T12.BAS` (oráculo, `runs/retrad_t11-20261015-072045` e `retrad_t12-20261015-072120`): STR$ de DOUBLE e SINGLE, erros de MID$/LEFT$/RIGHT$/STRING$/SPACE$/INSTR; `QB64_T11.saida.txt` é o mesmo programa no QB64 sem o RT45 (onde difere).
- `QB45_T20.BAS` (oráculo `runs/retrad_t20-20261015-191529`; saídas `QB45_T20.saida.txt` e `QB45_T20.saida.bin`, valores crus) e `QB64_T20.BAS` (lado V1, `QB64_T20.saida.txt`): `^` bit a bit, casos especiais do `^`, PRINT USING de −0 e de negativos que arredondam a zero, sinal do zero em produto de comparações. `QB45_T21.BAS` (`runs/retrad_t21-20261015-191730`, `QB45_T21.saida.bin`): variantes de `(i% > 0) * (i% < n! + 1) * b!` no BC 4.5 do qb40, todas +0.
- `x87/testa_vetores.cpp`: o modelo do `RT45X87.h` contra os vetores da V2 (pasta em `X87_VETORES`, fora do repositório); `x87/gera_aleatorios.ts` (bun, lê o `x87.ts` do worktree da V2) e `x87/testa_aleatorios.cpp`: vetores aleatórios de FYL2X, F2XM1 e da potência (os `.bin` gerados não vão para o repositório). Os três compilam com o `clang++` do QB64.
- `QB64_T9.BAS` (argumento por referência: `(x%)`, literal e expressão para parâmetro SINGLE/INTEGER) e `QB64_T10.BAS` (NaN no QB64: `CINT` dá erro 6, `SQR` e `LOG` de negativo dão erro 5), com as saídas `.saida.txt`.
- `QB45_T1.BAS`, `QB45_T2.BAS` e as saídas `.saida.txt`: QuickBASIC 4.5 (BC/LINK do qb40/qb-4.5 com o BRUN45.EXE do SISTRUT) rodando no DOSBox-X do oráculo, casos `$ORACULO/casos/retrad_t1.txt` e `retrad_t2.txt` (o compilador vai em `retrad_t*.dados/`).
- `QB64_T0..T4.BAS` e saídas: os mesmos testes no QB64 PE 4.7.0 (T0 sem promoção, T1/T2 com `FX##`, T3 formas de constante SINGLE, T4 `RT_PU#`).
- `lajeproc_e2e.sufixo.txt`, `lajeproc_e2e.oraculo.txt`, `lajeproc_e2e.comparacao.txt`: caso do piloto e resultado da comparação.
