#!/usr/bin/env node
// pagina.cjs - teste da pagina no Chrome headless (o que o roteiro nao cobre): abrir um modulo
// pelo menu do SISTRUT (com submodulo e volta por F2), os 8 itens do menu que nao fazem parte do
// 4.0 (tela do tampao e volta ao menu), migrar SISTRUT.INI antigo no IndexedDB,
// importar/exportar arquivos, ver a impressora e mandar tecla pelo teclado virtual.
// Uso: node web/tests/pagina.cjs <pasta do site>
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright-core');
const { serve, chrome } = require('./comum.cjs');

const dist = process.argv[2];
// itens do menu do gerenciador que nao fazem parte do 4.0 e as teclas que os escolhem
// (letra do item; seta para a direita passa ao Diagramas, ao Desenho e a Plotagem)
const TAMPOES = [
    ['PORTICO', ['p']],
    ['GRELHA', ['g']],
    ['TRELICA', ['t']],
    ['DIAGRAMA', ['g', 'ArrowRight']],
    ['LDESENHO', ['l', 'ArrowRight']],
    ['LPLOTA', ['l', 'ArrowRight', 'ArrowRight']],
    ['PDESENHO', ['i', 'ArrowRight']],
    ['PPLOTA', ['i', 'ArrowRight', 'ArrowRight']],
];
let falhas = 0;
const confere = (ok, msg) => {
    console.log((ok ? 'OK     ' : 'FALHOU ') + msg);
    if (!ok) falhas++;
};

// espera o modulo e a cor de fundo da tela no canvas (cinza 170,170,170 no SISTRUT; azul 0,0,170 no LAJE/LAJEGEOM)
async function esperaModulo(p, nome, fundo) {
    await p.waitForFunction(
        ({ nome, fundo }) => {
            if (document.getElementById('estado').textContent !== nome) return false;
            const c = document.getElementById('tela');
            const d = c.getContext('2d').getImageData(40, 200, 1, 1).data;
            if (fundo === 'cinza') return d[0] > 140 && d[1] > 140 && d[2] > 140;
            if (fundo === 'azul') return d[0] < 30 && d[1] < 30 && d[2] > 140;
            return true;
        },
        { nome, fundo },
        { timeout: 60000 }
    );
    await p.waitForTimeout(300);
}

serve(dist).then(async (s) => {
    const nav = await chromium.launch({ executablePath: chrome(), headless: true });
    const ctx = await nav.newContext({ acceptDownloads: true });
    const p = await ctx.newPage();
    const erros = [];
    const errosConsole = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => {
        const t = m.text();
        if (/(: erro \d+|Unhandled Error|Runtime error)/.test(t)) errosConsole.push(t);
    });
    const url = s.url; // a pasta do site, como o endereco do Pages
    try {
        await p.goto(url);
        await esperaModulo(p, 'SISTRUT', 'cinza');
        confere(true, 'gerenciador carregado');

        // fluxo real pelo menu: SISTRUT -> LAJE -> LAJEGEOM -> LAJE -> SISTRUT (F2)
        await p.click('#tela');
        await p.keyboard.press('l');
        await p.waitForTimeout(300);
        await p.keyboard.press('Enter');
        await esperaModulo(p, 'LAJE', 'azul');
        confere(true, 'SISTRUT abre LAJE sem tela de erro');

        await p.keyboard.press('2');
        await esperaModulo(p, 'LAJEGEOM', 'azul');
        confere(true, 'LAJE abre LAJEGEOM sem pedir disquete A:');

        await p.keyboard.press('9');
        await esperaModulo(p, 'LAJE', 'azul');
        await p.keyboard.press('F2');
        await esperaModulo(p, 'SISTRUT', 'cinza');
        confere(true, 'F2 volta do LAJE ao SISTRUT sem erro');

        // os 8 itens do menu que nao fazem parte do 4.0: tela do tampao (v1-nucleo.js) e volta ao menu
        for (const [nome, teclas] of TAMPOES) {
            const antes = errosConsole.length;
            try {
                await p.click('#tela');
                for (const k of teclas) {
                    await p.keyboard.press(k);
                    await p.waitForTimeout(300);
                }
                await p.keyboard.press('Enter');
                await p.waitForFunction(
                    (nome) => document.getElementById('estado').textContent === nome && (document.getElementById('tela').getAttribute('aria-label') || '').startsWith('Modulo ' + nome + ' '),
                    nome,
                    { timeout: 20000 }
                );
                const texto = await p.getAttribute('#tela', 'aria-label');
                const esperado = ['Modulo ' + nome + ' nao incluido no SISTRUT 4.0'].concat(['PORTICO', 'GRELHA', 'TRELICA'].includes(nome) ? ['(era da versao 3.2)'] : [], ['Qualquer tecla volta ao menu']);
                const preto = await p.evaluate(() => {
                    const d = document.getElementById('tela').getContext('2d').getImageData(40, 200, 1, 1).data;
                    return d[0] + d[1] + d[2] === 0;
                });
                await p.keyboard.press('x');
                await esperaModulo(p, 'SISTRUT', 'cinza');
                const novos = errosConsole.slice(antes);
                confere(texto === esperado.join('\n') && preto && !novos.length, nome + ': tela "' + esperado.join(' / ') + '" e volta ao menu, sem erro' + (novos.length ? ' (console: ' + novos.join(' / ') + ')' : texto === esperado.join('\n') ? '' : ' (tela: ' + texto + ')'));
            } catch (e) {
                const novos = errosConsole.slice(antes);
                confere(false, nome + ': sem a tela do tampao (' + String(e).split('\n')[0] + ')' + (novos.length ? ' (console: ' + novos.join(' / ') + ')' : ''));
                await p.reload();
                await esperaModulo(p, 'SISTRUT', 'cinza');
            }
        }

        // importar um arquivo na raiz do C:
        const tmp = path.join(os.tmpdir(), 'teste.laj');
        fs.writeFileSync(tmp, 'OBRA DE TESTE\r\n');
        await p.click('#botaoArquivos');
        await p.selectOption('#pastaDestino', '/C');
        await p.setInputFiles('#arquivoImportado', tmp);
        await p.waitForTimeout(500);
        const lista = await p.textContent('#listaArquivos');
        confere(lista.includes('C:\\TESTE.LAJ'), 'arquivo importado aparece como C:\\TESTE.LAJ');

        // exportar o .zip
        const [baixado] = await Promise.all([p.waitForEvent('download'), p.click('#exportar')]);
        const zip = fs.readFileSync(await baixado.path());
        confere(zip.includes(Buffer.from('TESTE.LAJ')) && zip.includes(Buffer.from('OBRA DE TESTE')), '.zip exportado tem o arquivo');
        await p.click('#painelArquivos .fechar');

        // simula instalacao antiga salva no IndexedDB (C:\=DRIVE IMPLANTACAO) e testa a migracao
        await p.evaluate(async () => {
            const db = await new Promise((ok, falha) => {
                const r = indexedDB.open('openstrut-v1', 1);
                r.onsuccess = () => ok(r.result);
                r.onerror = () => falha(r.error);
            });
            const lista = await new Promise((ok, falha) => {
                const r = db.transaction('arquivos').objectStore('arquivos').get('drive');
                r.onsuccess = () => ok(r.result);
                r.onerror = () => falha(r.error);
            });
            for (const a of lista) {
                if (a.caminho === '/C/SISTRUT/SISTRUT.INI') {
                    let t = '';
                    for (let i = 0; i < a.dados.length; i++) t += String.fromCharCode(a.dados[i]);
                    t = t.replace('C:\\SISTRUT\\EXEC40\\=DRIVE IMPLANTACAO', 'C:\\=DRIVE IMPLANTACAO');
                    a.dados = Uint8Array.from(t, (c) => c.charCodeAt(0));
                }
            }
            await new Promise((ok, falha) => {
                const tx = db.transaction('arquivos', 'readwrite');
                tx.objectStore('arquivos').put(lista, 'drive');
                tx.oncomplete = ok;
                tx.onerror = () => falha(tx.error);
            });
        });

        // continua la depois de recarregar (IndexedDB) e SISTRUT.INI velho e migrado
        await p.reload();
        await esperaModulo(p, 'SISTRUT', 'cinza');
        const iniMigrado = await p.evaluate(async () => {
            const db = await new Promise((ok, falha) => {
                const r = indexedDB.open('openstrut-v1', 1);
                r.onsuccess = () => ok(r.result);
                r.onerror = () => falha(r.error);
            });
            const lista = await new Promise((ok, falha) => {
                const r = db.transaction('arquivos').objectStore('arquivos').get('drive');
                r.onsuccess = () => ok(r.result);
                r.onerror = () => falha(r.error);
            });
            const ini = lista.find((a) => a.caminho === '/C/SISTRUT/SISTRUT.INI');
            let t = '';
            for (let i = 0; i < ini.dados.length; i++) t += String.fromCharCode(ini.dados[i]);
            return t;
        });
        confere(iniMigrado.includes('C:\\SISTRUT\\EXEC40\\=DRIVE IMPLANTACAO'), 'SISTRUT.INI antigo no IndexedDB e migrado para EXEC40');
        await p.click('#botaoArquivos');
        confere((await p.textContent('#listaArquivos')).includes('C:\\TESTE.LAJ'), 'arquivo continua depois de recarregar');
        await p.click('#painelArquivos .fechar');

        // confere que o SISTRUT migrado abre LAJE -> LAJEGEOM e volta
        await p.click('#tela');
        await p.keyboard.press('l');
        await p.waitForTimeout(300);
        await p.keyboard.press('Enter');
        await esperaModulo(p, 'LAJE', 'azul');
        await p.keyboard.press('2');
        await esperaModulo(p, 'LAJEGEOM', 'azul');
        await p.keyboard.press('9');
        await esperaModulo(p, 'LAJE', 'azul');
        await p.keyboard.press('F2');
        await esperaModulo(p, 'SISTRUT', 'cinza');
        confere(true, 'apos migracao do IndexedDB, LAJE -> LAJEGEOM -> F2 funciona');

        // teclado virtual: F1 (ajuda do gerenciador) muda a tela
        await p.click('#botaoTeclado');
        const antes = await p.evaluate(() => document.getElementById('tela').toDataURL());
        await p.click('#teclado button[data-k="F1"]');
        await p.waitForTimeout(1500);
        const depois = await p.evaluate(() => document.getElementById('tela').toDataURL());
        confere(antes !== depois, 'F1 do teclado virtual chega ao programa');

        // impressora e rodape
        await p.click('#botaoImpressao');
        confere((await p.textContent('#paginas')).includes('Nada foi impresso'), 'impressora vazia abre');
        const rodape = await p.textContent('footer');
        confere(rodape.includes('Laje') && rodape.includes('OpenStrut V2') && !rodape.includes('Erro de Operacao'), 'rodape informa modulos do 4.0 e link da V2');
        confere(errosConsole.length === 0, 'sem erro do runtime no console' + (errosConsole.length ? ': ' + errosConsole.join(' / ') : ''));
        confere(erros.length === 0, 'sem erro de JavaScript' + (erros.length ? ': ' + erros.join(' / ') : ''));

        // F2 no menu do gerenciador encerra o sistema; uma tecla na tela recomeca
        await p.reload();
        await esperaModulo(p, 'SISTRUT', 'cinza');
        await p.click('#tela');
        await p.keyboard.press('F2');
        await p.waitForFunction(() => document.getElementById('estado').textContent.startsWith('programa encerrado'), null, { timeout: 30000 });
        await p.keyboard.press('x');
        await esperaModulo(p, 'SISTRUT', 'cinza');
        confere(true, 'F2 no gerenciador encerra e uma tecla recomeca o sistema');
    } catch (e) {
        confere(false, String(e));
    } finally {
        await nav.close();
        s.close();
    }
    process.exit(falhas ? 1 : 0);
});
