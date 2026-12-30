/* Las gramáticas (las generadas y la del ensamblador), con el mismo motor que VS Code (vscode-textmate y
 * oniguruma). */
import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as oniguruma from 'vscode-oniguruma';
import * as vsctm from 'vscode-textmate';

const ROOT = path.resolve(__dirname, '../../..');

let registry: vsctm.Registry;

before(async () => {
    const wasm = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm'));
    await oniguruma.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) as ArrayBuffer);
    registry = new vsctm.Registry({
        onigLib: Promise.resolve({
            createOnigScanner: (p: string[]) => new oniguruma.OnigScanner(p),
            createOnigString: (s: string) => new oniguruma.OnigString(s),
        }),
        loadGrammar: async scope => {
            const file = { 'source.zxv-basic': 'zxv-basic', 'source.zxbasic.zxv': 'zxbasic', 'source.zxv-asm': 'riscv-asm' }[scope];
            if (!file)
                return null;
            const p = path.join(ROOT, 'syntaxes', `${file}.tmLanguage.json`);
            return vsctm.parseRawGrammar(fs.readFileSync(p, 'utf8'), p);
        },
    });
});

/* Los trozos de una línea con su ámbito más concreto. */
async function tokens(scope: string, line: string): Promise<[string, string][]> {
    const g = await registry.loadGrammar(scope);
    const r = g!.tokenizeLine(line, vsctm.INITIAL);
    return r.tokens.map(t => [line.slice(t.startIndex, t.endIndex), t.scopes[t.scopes.length - 1]]);
}

async function scopeOf(scope: string, line: string, text: string): Promise<string> {
    const found = (await tokens(scope, line)).find(([t]) => t.trim() === text);
    assert.ok(found, `«${text}» no es un trozo de «${line}»: ${JSON.stringify(await tokens(scope, line))}`);
    return found[1];
}

const rom = (line: string, text: string) => scopeOf('source.zxv-basic', line, text);
const asm = (line: string, text: string) => scopeOf('source.zxv-asm', line, text);
const zxb = (line: string, text: string) => scopeOf('source.zxbasic.zxv', line, text);

describe('gramática del BASIC de la ROM', () => {
    it('número de línea, orden, cadena', async () => {
        assert.match(await rom('10 PRINT "Hola"', '10'), /line-number/);
        assert.match(await rom('10 PRINT "Hola"', 'PRINT'), /^keyword\.other/);
        assert.match(await rom('10 PRINT "Hola"', '"'), /string/);
    });

    it('GO TO con y sin espacio, y funciones', async () => {
        assert.match(await rom('20 GO TO 10', 'GO TO'), /keyword\.control/);
        assert.match(await rom('20 GOTO 10', 'GOTO'), /keyword\.control/);
        assert.match(await rom('30 LET a=SQR 16+INKEY$', 'SQR'), /support\.function/);
        assert.match(await rom('30 LET a$=INKEY$', 'INKEY$'), /support\.function/);
    });

    it('REM hasta el final de la línea', async () => {
        assert.match(await rom('10 REM PRINT esto no', 'PRINT esto no'), /comment/);
        assert.match(await rom('10 CLS: REM borra', 'borra'), /comment/);
    });

    it('las propias de ZX-V solo al principio de una sentencia', async () => {
        assert.match(await rom('10 MODE 1', 'MODE'), /keyword\.other/);
        assert.match(await rom('10 CLS: SPRITE 0,x,y', 'SPRITE'), /keyword\.other/);
        assert.match(await rom('10 IF a THEN BOX 1,2,3,4,5', 'BOX'), /keyword\.other/);
        /* MODE en medio de una expresión es una variable, como en tokenize. */
        assert.match(await rom('10 LET a=mode+1', 'mode'), /variable/);
        assert.match(await rom('10 WHILE a<3', 'WHILE'), /keyword\.control/);
    });

    it('las funciones propias, en cualquier sitio', async () => {
        assert.match(await rom('10 LET t=TIME', 'TIME'), /support\.function/);
        assert.match(await rom('10 IF KEY 32 THEN STOP', 'KEY'), /support\.function/);
    });

    it('DEF PROC y PROC con su nombre, y etiquetas', async () => {
        assert.match(await rom('100 DEF PROC saluda(n$)', 'DEF PROC'), /keyword\.control/);
        assert.match(await rom('100 DEF PROC saluda(n$)', 'saluda'), /entity\.name\.function/);
        assert.match(await rom('10 PROC saluda("Ana")', 'saluda'), /entity\.name\.function/);
        assert.match(await rom('10 GO SUB @hola', '@hola'), /entity\.name\.label/);
    });

    it('las palabras clave no se reconocen dentro de un nombre', async () => {
        assert.match(await rom('10 LET total=1', 'total'), /variable/);
        assert.match(await rom('10 LET ink2=1', 'ink2'), /variable/);
    });

    it('BIN, números, cadenas con comillas dobles', async () => {
        assert.match(await rom('10 LET a=BIN 0101', '0101'), /binary/);
        assert.match(await rom('10 LET a=2.5E-3', '2.5E-3'), /constant\.numeric/);
        assert.match(await rom('10 PRINT "di ""hola"""', '""'), /escape/);
    });

    it('GRAPHICS dentro de SAVE; PLAY tras MUSIC', async () => {
        assert.match(await rom('10 SAVE "x" GRAPHICS', 'GRAPHICS'), /keyword/);
        assert.match(await rom('10 MUSIC PLAY', 'PLAY'), /keyword/);
    });
});

describe('gramática de ZX Basic', () => {
    it('directivas y comentarios', async () => {
        assert.match(await zxb('#include <zxv.bas>', 'include'), /directive/);
        assert.match(await zxb('#include <zxv.bas>', '<zxv.bas>'), /string/);
        assert.match(await zxb("PRINT 1 ' comentario", "' comentario"), /comment/);
        assert.match(await zxb('REM comentario', 'comentario'), /comment/);
    });

    it('SUB con nombre, tipos y control', async () => {
        assert.match(await zxb('SUB mueve(x AS UByte)', 'mueve'), /entity\.name\.function/);
        assert.match(await zxb('SUB mueve(x AS UByte)', 'UByte'), /storage\.type/);
        assert.match(await zxb('DO WHILE x < 3', 'DO'), /keyword\.control/);
        assert.match(await zxb('END SUB', 'END'), /keyword\.control/);
    });

    it('la librería zxv.bas', async () => {
        assert.match(await zxb('SPRITE 0, x, 80', 'SPRITE'), /support\.function\.zxv/);
        assert.match(await zxb('IF KEY(32) THEN MUSICPLAY', 'MUSICPLAY'), /support\.function\.zxv/);
    });

    it('números en hexadecimal y binario', async () => {
        assert.match(await zxb('POKE $5C00, %0101', '$5C00'), /hex/);
        assert.match(await zxb('POKE $5C00, %0101', '%0101'), /binary/);
        assert.match(await zxb('LET a = 0FFh', '0FFh'), /hex/);
    });

    it('etiquetas, pero no órdenes seguidas de dos puntos', async () => {
        assert.match(await zxb('bucle:', 'bucle'), /entity\.name\.label/);
        assert.match(await zxb('CLS: PRINT 1', 'CLS'), /keyword/);
    });

    it('ensamblador en línea', async () => {
        const g = await registry.loadGrammar('source.zxbasic.zxv');
        let st = vsctm.INITIAL;
        const lines = ['asm', '    lw a0, 8(s0) ; carga', 'end asm', 'PRINT 1'];
        const scopes: string[][] = [];
        for (const l of lines) {
            const r = g!.tokenizeLine(l, st);
            st = r.ruleStack;
            scopes.push(r.tokens.flatMap(t => t.scopes));
        }
        assert.ok(scopes[1].includes('meta.embedded.block.asm'));
        assert.ok(scopes[1].includes('comment.line.semicolon.asm'));
        assert.ok(!scopes[3].includes('meta.embedded.block.asm'));
    });
});

describe('los ejemplos de ZX-V se colorean sin que nada se quede sin cerrar', () => {
    const ZXV = process.env.ZXV_SRC || path.resolve(ROOT, '..', 'ZX-V');
    for (const [scope, rel] of [
        ['source.zxv-basic', 'examples/basic/cascade/cascade.bas'],
        ['source.zxbasic.zxv', 'examples/zxbasic/stardust/stardust.bas'],
    ]) {
        it(rel, async function () {
            const f = path.join(ZXV, rel);
            if (!fs.existsSync(f))
                this.skip();
            const g = await registry.loadGrammar(scope);
            let st = vsctm.INITIAL;
            let strings = 0;
            for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
                const r = g!.tokenizeLine(l, st);
                st = r.ruleStack;
                if (r.tokens.some(t => t.scopes.some(s => s.startsWith('string'))))
                    strings++;
            }
            assert.strictEqual((st as unknown as { depth: number }).depth, 1, "la gramática acaba dentro de algo");
            assert.ok(strings > 0);
        });
    }
});

describe('gramática del ensamblador', () => {
    it('etiquetas, instrucciones, registros y números', async () => {
        assert.match(await asm('main: addi sp, sp, -16', 'main'), /entity\.name\.label/);
        assert.match(await asm('1:  lw a0, 12(sp)', '1'), /entity\.name\.label/);
        assert.match(await asm('main: addi sp, sp, -16', 'addi'), /keyword\.mnemonic/);
        assert.match(await asm('    amoswap.w.aq t0, t1, (a0)', 'amoswap.w.aq'), /keyword\.mnemonic/);
        assert.match(await asm('    sh2add a0, a1, a2', 'sh2add'), /keyword\.mnemonic/);
        assert.match(await asm('    sw s11, 0x10(sp)', 's11'), /variable\.language\.register/);
        assert.match(await asm('    sw s11, 0x10(sp)', '0x10'), /constant\.numeric/);
        assert.match(await asm('    csrr t0, mcycle', 'mcycle'), /register/);
        assert.match(await asm('    bnez a0, 1b', '1b'), /constant\.numeric/);
        assert.match(await asm('    lui a0, %hi(datos)', '%hi'), /keyword\.operator\.word/);
    });

    it('un nombre que empieza como una instrucción o un registro no lo es', async () => {
        const count = async (line: string, re: RegExp) =>
            (await tokens('source.zxv-asm', line)).filter(([, s]) => re.test(s)).length;
        assert.strictEqual(await count('    j add_uno', /mnemonic/), 1);
        assert.strictEqual(await count('    la a0, a0_copia', /register/), 1);
        assert.strictEqual(await count('    li a0, x32', /register/), 1);
    });

    it('directivas, macros y preprocesador', async () => {
        assert.match(await asm('    .section .rodata', '.section'), /keyword\.other\.directive/);
        assert.match(await asm('    .asciz "Hola\\n"', '\\n'), /constant\.character\.escape/);
        assert.match(await asm('    addi \\reg, \\reg, 1', '\\reg'), /variable\.parameter/);
        assert.match(await asm('#include "zxv.h"', '#include'), /keyword\.control\.directive/);
        assert.match(await asm('#define VIDAS 3', 'VIDAS'), /entity\.name\.function/);
        assert.match(await asm('#define VIDAS 3', '3'), /constant\.numeric/);
    });

    it('lo de ZX-V: las llamadas y las constantes', async () => {
        assert.match(await asm('    ZXV_CALL(ZXV_API_CLS)   # borra', 'ZXV_CALL'), /support\.function\.zxv/);
        assert.match(await asm('    ZXV_CALL(ZXV_API_CLS)   # borra', 'ZXV_API_CLS'), /support\.constant\.zxv/);
    });

    it('los comentarios', async () => {
        assert.match(await asm('    ret   # li a0, 0', '# li a0, 0'), /comment\.line/);
        assert.match(await asm('    ret   // fin', '// fin'), /comment\.line/);
        assert.match(await asm('    ret   /* fin */', 'fin'), /comment\.block/);
        assert.match(await asm('# un comentario', '# un comentario'), /comment\.line/);
    });
});
