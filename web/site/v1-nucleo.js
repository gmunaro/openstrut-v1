// v1-nucleo.js - nucleo da OpenStrut V1 no navegador e no Node: carrega o modulo wasm de um
// programa, monta o sistema de arquivos e segue a cadeia de CHAIN/RUN.
//
// Cada um dos 28 programas e um modulo wasm (<EXE>.js + <EXE>.wasm, fabrica global V1_<EXE>).
// O CHAIN/RUN do RT45 grava o arquivo de troca e faz SHELL _DONTWAIT "<pasta>/<EXE>.exe" /CHAIN:..;
// a libqb web passa o comando para qbwebShell, o programa termina (SYSTEM) e o nucleo abre o
// modulo seguinte com os arquivos do anterior (o MEMFS e de cada modulo: a copia leva tudo).
//
// Arvore de arquivos (igual em todos os modulos):
//   /C      o drive C: do DOS (SISTRUT_C); nomes em maiusculas (libqb_web.inc)
//   /EXE    um arquivo vazio <EXE>.exe por programa e por tampao (o RT_ACHA_EXE$ procura o EXE ali)
//   /TMP    TEMP: arquivos de troca do CHAIN
//   /SAIDA  SISTRUT_SAIDA: telas do roteiro, log e a impressora (IMPRESSORA.PRN)
//
// Tampoes: o menu do gerenciador oferece modulos que nao fazem parte do SISTRUT 4.0 (TAMPOES).
// No desktop, o pacote/tampao/TAMPAO.BAS vai instalado com o nome de cada um; aqui o tampao e
// esta camada: no lugar do modulo mostra a mesma tela (textoTampao, opcoes.aoTampao), espera uma
// tecla e volta ao gerenciador como o RUN do TAMPAO.BAS (arquivo de troca so com o cabecalho).
// Com roteiro (SISTRUT_ROTEIRO) nao ha tampao: o menu da "Erro de Operacao" como no original, e os
// casos de paridade (retrad_sis_inexist) seguem iguais ao original, como no nativo sem os tampoes.
(function (raiz) {
    'use strict';

    const PROGRAMAS = ['SISTRUT', 'SISEDIT', 'LAJE', 'LAJEGEOM', 'LAJECALC', 'LAJEMONT', 'LAJEGRAV', 'LAJEPROC', 'VIGA', 'VPLOTA', 'ARMADURA', 'PILAR',
        'PILAREDI', 'PILGEEDI', 'PIPROEDI', 'PIGRAEDI', 'FORMA', 'FORMEDCA', 'FORMIMP', 'FORMINIT', 'FORMPLOT', 'DESENHO', 'DESDIM', 'DESEDCAO', 'DESEDITA',
        'DESGRAF', 'DESIMP', 'DESINIT'];
    const PASTAS = ['/C', '/EXE', '/TMP', '/SAIDA'];
    // os mesmos do TAMPOES do tools/build.sh; os tres primeiros o gerenciador procura tambem na versao 3.2
    const TAMPOES = ['PORTICO', 'GRELHA', 'TRELICA', 'DIAGRAMA', 'LDESENHO', 'LPLOTA', 'PDESENHO', 'PPLOTA'];
    const VERSAO_32 = ['PORTICO', 'GRELHA', 'TRELICA'];

    // tela do tampao: [[linha 1-25, texto]], centrado em 80 colunas como no TAMPAO.BAS
    function textoTampao(exe) {
        const l = [[10, 'Modulo ' + exe + ' nao incluido no SISTRUT 4.0']];
        if (VERSAO_32.includes(exe)) l.push([11, '(era da versao 3.2)']);
        l.push([13, 'Qualquer tecla volta ao menu']);
        return l;
    }

    // Arquivo de troca que o tampao recebeu (args /CHAIN:<troca>) -> {caminho, pasta, cabecalho}:
    // a pasta dos modulos, na linha 5 da tela do gerenciador (coluna 17 em diante, como o LAJE a
    // le), e o cabecalho da versao 3 em modo texto (RT_TROCA_GRAVA_CAB: assinatura, roteiro, tela e
    // VIEW PRINT), que segue para o gerenciador como no RUN, sem o COMMON. null fora desse caso.
    const CAB_TEXTO = 16 + 4 + 2 * 4 + 25 * 80 * 2 + 2 * 2;
    function leTroca(arquivos, args) {
        const m = /\/CHAIN:"?([^"]*)"?/.exec(args.join(' '));
        const nome = m && m[1].replace(/\\/g, '/').toUpperCase();
        const a = nome && arquivos.find((x) => !x.pasta && x.caminho.toUpperCase() === nome);
        if (!a || a.dados.length < CAB_TEXTO) return null;
        const d = a.dados;
        const sig = String.fromCharCode.apply(null, d.subarray(0, 15));
        const modo = d[22] | (d[23] << 8);
        if (sig !== 'SISTRUT CHAIN 3' || modo !== 0) return null;
        let linha5 = '';
        for (let c = 0; c < 39; c++) linha5 += String.fromCharCode(d[28 + (4 * 80 + c) * 2]);
        return { caminho: a.caminho, pasta: linha5.substring(16).trimEnd(), cabecalho: d.slice(0, CAB_TEXTO) };
    }

    // lista de arquivos de um FS do Emscripten: [{caminho, dados (Uint8Array) | pasta: true}]
    function exporta(FS, pastas) {
        const lista = [];
        function anda(p) {
            let nomes;
            try {
                nomes = FS.readdir(p);
            } catch (e) {
                return;
            }
            for (const n of nomes) {
                if (n === '.' || n === '..') continue;
                const c = p + '/' + n;
                const st = FS.stat(c);
                if (FS.isDir(st.mode)) {
                    lista.push({ caminho: c, pasta: true });
                    anda(c);
                } else lista.push({ caminho: c, dados: FS.readFile(c) });
            }
        }
        for (const p of pastas) {
            lista.push({ caminho: p, pasta: true });
            anda(p);
        }
        return lista;
    }

    function importa(FS, lista) {
        for (const a of lista) {
            if (a.pasta) FS.mkdirTree(a.caminho);
            else {
                FS.mkdirTree(a.caminho.substring(0, a.caminho.lastIndexOf('/')) || '/');
                FS.writeFile(a.caminho, a.dados);
            }
        }
    }

    // SHELL do CHAIN/RUN: "<pasta>/<EXE>.exe" /CHAIN:"<troca>" -> {exe, args}
    function analisaShell(cmd) {
        const m = /^\s*"?([^"]*?)([^\/\\"]+)\.exe"?\s*(.*)$/i.exec(cmd);
        if (!m) return null;
        return { exe: m[2].toUpperCase(), args: m[3].trim() ? [m[3].trim()] : [] };
    }

    // Roda uma cadeia de programas.
    //   opcoes.carrega(exe) -> Promise da fabrica do modulo (V1_<EXE>)
    //   opcoes.programas    modulos que existem (modulos.json do site); padrao PROGRAMAS
    //   opcoes.arquivos     lista inicial de arquivos (exporta/importa) ou []
    //   opcoes.env          variaveis de ambiente extras (SISTRUT_ROTEIRO...)
    //   opcoes.cwd          pasta corrente inicial (padrao /C)
    //   opcoes.aoModulo(mod, exe)  modulo criado (canvas, teclado)
    //   opcoes.aoQuadro, opcoes.aoSom: tela e som (ver v1.js)
    //   opcoes.aoTampao(exe, linhas) -> Promise: mostra a tela do tampao (textoTampao) e resolve
    //                       na tecla; sem ela, o tampao volta direto ao gerenciador
    //   opcoes.log(txt)
    // Devolve Promise({arquivos, codigo, programas}) quando a cadeia acaba.
    async function rodaCadeia(exe, args, opcoes) {
        let arquivos = opcoes.arquivos || [];
        const programas = [];
        let codigo = 0;
        const cwd0 = opcoes.cwd || '/C';
        const programas_ = opcoes.programas || PROGRAMAS;
        const tampoes = opcoes.env && opcoes.env.SISTRUT_ROTEIRO ? [] : TAMPOES;
        for (;;) {
            programas.push(exe);
            if (tampoes.includes(exe)) {
                const t = leTroca(arquivos, args);
                if (opcoes.log) opcoes.log(exe + ': tampao (modulo nao incluido no SISTRUT 4.0)');
                if (opcoes.aoTampao) await opcoes.aoTampao(exe, textoTampao(exe));
                if (opcoes.aoFimModulo) opcoes.aoFimModulo(exe, 0);
                // o RT_INICIO apaga o arquivo de troca recebido; o RUN grava outro, so com o cabecalho
                if (t) arquivos = arquivos.filter((x) => x.caminho !== t.caminho);
                if (!t || t.pasta.length <= 7 || !programas_.includes('SISTRUT')) break;
                const troca = '/TMP/SISTRUT_' + exe + '_TAMPAO.CHN';
                arquivos = arquivos.concat([{ caminho: troca, dados: t.cabecalho }]);
                if (opcoes.log) opcoes.log(exe + ': RUN ' + t.pasta.slice(0, -7) + 'SISTRUT');
                exe = 'SISTRUT';
                args = ['/CHAIN:' + troca];
                continue;
            }
            const fabrica = await opcoes.carrega(exe);
            let pendente = null;
            const r = await new Promise((resolve) => {
                let fim = false;
                const acaba = (c) => {
                    if (fim) return;
                    fim = true;
                    resolve(c);
                };
                const Module = {
                    thisProgram: '/EXE/' + exe + '.exe',
                    arguments: args,
                    noInitialRun: true,
                    print: (t) => opcoes.log && opcoes.log(exe + ': ' + t),
                    printErr: (t) => opcoes.log && opcoes.log(exe + '! ' + t),
                    qbwebQuadro: (p, w, h) => opcoes.aoQuadro && opcoes.aoQuadro(Module, p, w, h),
                    qbwebSom: (f, s) => opcoes.aoSom && opcoes.aoSom(f, s),
                    qbwebErro: (n, l) => opcoes.log && opcoes.log(exe + ': erro ' + n + ' (linha ' + l + ' do .BAS)'),
                    qbwebShell: (cmd, espera) => {
                        const s = analisaShell(cmd);
                        if (opcoes.log) opcoes.log(exe + ': SHELL ' + cmd);
                        if (s && (programas_.includes(s.exe) || tampoes.includes(s.exe))) pendente = s;
                        return 0;
                    },
                    qbwebFim: (c) => {
                        try {
                            arquivos = exporta(Module.FS, PASTAS);
                        } catch (e) {
                            if (opcoes.log) opcoes.log('exporta: ' + e);
                        }
                    },
                    onExit: (c) => acaba(c),
                    quit: (c, e) => {
                        acaba(c);
                        throw e;
                    },
                    onAbort: (w) => {
                        if (opcoes.log) opcoes.log(exe + ': abort ' + w);
                        acaba(-1);
                    },
                    preRun: [
                        (M) => {
                            const FS = M.FS;
                            for (const p of PASTAS) FS.mkdirTree(p);
                            importa(FS, arquivos);
                            for (const p of programas_.concat(tampoes)) {
                                const c = '/EXE/' + p + '.exe';
                                if (!FS.analyzePath(c).exists) FS.writeFile(c, new Uint8Array(0));
                            }
                            Object.assign(M.ENV, { SISTRUT_C: '/C', TEMP: '/TMP', TMP: '/TMP', COMSPEC: 'C:\\COMMAND.COM' }, opcoes.env || {});
                            FS.chdir(cwd0);
                        },
                    ],
                };
                if (opcoes.locateFile) Module.locateFile = opcoes.locateFile;
                fabrica(Module).then((M) => {
                    if (opcoes.aoModulo) opcoes.aoModulo(M, exe);
                    try {
                        M.callMain(args);
                    } catch (e) {
                        if (!(e && e.name === 'ExitStatus')) {
                            if (opcoes.log) opcoes.log(exe + ': ' + e);
                            acaba(-1);
                        }
                    }
                });
            });
            codigo = r;
            if (opcoes.aoFimModulo) opcoes.aoFimModulo(exe, r);
            if (!pendente) break;
            exe = pendente.exe;
            args = pendente.args;
        }
        return { arquivos, codigo, programas };
    }

    const V1 = { PROGRAMAS, PASTAS, TAMPOES, textoTampao, exporta, importa, analisaShell, rodaCadeia };
    if (typeof module !== 'undefined' && module.exports) module.exports = V1;
    else raiz.V1 = V1;
})(typeof self !== 'undefined' ? self : this);
