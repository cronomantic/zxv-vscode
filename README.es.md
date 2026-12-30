[English](README.md) · **Español**

# ZX-V para Visual Studio Code

Programa para [ZX-V](https://zx-v.org/) desde VS Code: los
dos BASIC con colores y snippets, compilar y ejecutar con las herramientas de
ZX-V, el emulador dentro del editor y depurar programas en C y en ensamblador
con GDB.

![Un programa del BASIC de la ROM en marcha en el panel del emulador, junto a su código](images/screenshots/emulator.es.png)

La extensión no lleva las herramientas: usa las que tengas instaladas (una
[release de ZX-V](https://github.com/cronomantic/ZX-V/releases), el SDK, el
compilador de RISC-V, `zxbc`). Solo trae dentro el núcleo web del emulador,
sacado de la release.

## Qué hace

### Los dos BASIC

Los `.bas` pueden ser de dos BASIC distintos, y la extensión los distingue:

| Lenguaje | Qué es |
|---|---|
| **ZX-V BASIC** (`zxv-basic`) | El BASIC de la ROM de la máquina, con números de línea. Se carga tal cual con `LOAD`. |
| **ZX Basic** (`zxv-zxbasic`) | El compilador de Boriel con el target de ZX-V (`zxbc --arch=zxv`) y la librería `zxv.bas`. Sale un `.zxv`. |

Al abrir un `.bas`, su lenguaje sale, por este orden, de:

1. `files.associations`, si lo asocias tú a `zxv-basic` o a `zxv-zxbasic`
   (para patrones: `"**/zxbasic/**/*.bas": "zxv-zxbasic"`);
2. lo que elegiste para ese fichero con **ZX-V: Elegir el dialecto del
   BASIC** (o cambiando el lenguaje en la barra de estado);
3. el ajuste `zxv.basicDialect` de la carpeta (`auto`, `zxv-basic` o
   `zxv-zxbasic`);
4. en `auto`, el contenido: casi todas las líneas con número es el BASIC
   de la ROM; `#include`, `SUB`, `DIM x AS ...`, `ASM`, `DO`... es ZX Basic;
   `DEF PROC` y las etiquetas `@nombre`, el de la ROM.

Cada uno tiene su gramática, sus snippets y su configuración (comentarios,
paréntesis, plegado). Las gramáticas **no están escritas a mano**: las
genera `scripts/gen-grammars.mjs` a partir de las fuentes:

- el BASIC de la ROM: las palabras clave tal como las ve el tokenizador, de
  `check_keywords()` del `zxv-check.js` de una release de ZX-V (0.7.1 o
  posterior; el que `npm run web` deja en `media/web`), y el índice de
  palabras clave de la referencia (`docs/{es,en}/basic/reference.md`). Como en la máquina, las
  órdenes propias de ZX-V (`MODE`, `SPRITE`...) solo se reconocen al
  principio de una sentencia, y ninguna palabra clave dentro de un nombre;
- ZX Basic: las palabras clave de `zxbc` (`src/zxbc/keywords.py`), sus
  directivas y las órdenes de `zxv.bas` del
  [fork con el target zxv](https://github.com/cronomantic/zxbasic/tree/zxv).

Los snippets del BASIC de la ROM ponen los números de línea siguiendo los de
alrededor (de 10 en 10 si caben): escribe `30 for` y elige el snippet.

**La ayuda al pasar el ratón.** En el BASIC de la ROM, sobre una palabra
clave (también `GOTO`, `DEF PROC` o una etiqueta `@nombre`) sale su
sintaxis, el primer párrafo de su entrada de la referencia y el enlace a la
entrada entera, en español o en inglés según el idioma de VS Code. Lo saca
`gen-grammars.mjs` de `docs/{es,en}/basic/reference.md`. En ZX Basic, sobre
una orden de `zxv.bas` sale su firma y su descripción (en inglés, la de la
librería).

![La ayuda al pasar el ratón sobre SPRITE: sintaxis, descripción y enlace a la referencia](images/screenshots/hover.es.png)

**Los errores mientras escribes.** En el BASIC de la ROM, cada línea se
comprueba como la lee `LOAD` (el mismo tokenizador y la misma comprobación
que el editor de la máquina al pulsar Intro), con el propio BASIC de la ROM
compilado a WebAssembly: `zxv-check.js`, que viene en `zxv-web.zip` desde
ZX-V 0.6.2 (es la orden `zxv-check` de las releases). Marca el error en su
sitio con el informe de la máquina (`C Sintaxis incorrecta`...) y avisa de
los números de línea repetidos. Solo la sintaxis: los errores que salen al
ejecutar los da `RUN`. Se apaga con `zxv.basicCheck`.

![Un error de sintaxis marcado en su sitio y en Problemas, con el informe de la máquina](images/screenshots/errors.es.png)

> **Con otras extensiones de ZX Basic.** El lenguaje de ZX Basic de esta
> extensión es `zxv-zxbasic`, aparte del `zxbasic` de *ZX-Basic* (jsjlogin)
> y del `borielbasic` de *Boriel Basic* (rtorralba), así que conviven: lo
> propio de esta es lo de ZX-V (`zxv.bas`, el ensamblador de RISC-V,
> compilar con `--arch=zxv`). Con `zxv.claimBasFiles` (activado), los `.bas`
> que VS Code abra como Visual Basic, `zxbasic` o `borielbasic` pasan a uno
> de los BASIC de ZX-V; desactívalo si prefieres que esas extensiones se
> queden con los suyos (y el lenguaje se cambia a mano en la barra de
> estado).

### Proyecto nuevo

**ZX-V: Proyecto nuevo** pregunta el tipo, el nombre y dónde, y crea una
carpeta lista para F5:

| Tipo | Lo que trae |
|---|---|
| C | `main.c`, el `Makefile` de la guía del SDK (con `OPT=-Og` para depurar), `launch.json` con la configuración «ZX-V: GDB» y `c_cpp_properties.json` con las cabeceras del SDK para IntelliSense. Si no sabe dónde está el SDK, lo pregunta (y puede guardarlo en `zxv.sdkPath`). |
| Ensamblador RISC-V | Lo mismo que el de C, con `main.S` en vez de `main.c`: un programa corto que llama a las rutinas del sistema con `ZXV_CALL`. El `Makefile` compila todos los `.S` de la carpeta (y los `.c`, si los hay: se pueden mezclar) y enlaza con el `zxv.ld` del SDK. |
| BASIC de la ROM | `NOMBRE.bas` con números de línea y `zxv.basicDialect` en la carpeta |
| ZX Basic | `NOMBRE.bas` con `#include <zxv.bas>` y un bucle a 60 imágenes por segundo con doble buffer |

Luego la abre (en esta ventana, en otra o añadida al espacio de trabajo) con
el fichero principal a la vista.

En un proyecto de ensamblador, los `.S` se abren como **Ensamblador RISC-V
(ZX-V)** (`zxv-asm`): colores para las instrucciones del procesador de ZX-V,
los registros, las directivas, el preprocesador y los nombres `ZXV_` de
`zxv.h`, y puntos de ruptura con un clic en el margen. Lo dice
`files.associations` en el `.vscode/settings.json` del proyecto: los `.S` de
tus demás carpetas se quedan como estaban. Para usarlo en una carpeta tuya
(la del SDK, por ejemplo), pon lo mismo en la suya:

```json
"files.associations": { "*.S": "zxv-asm" }
```

### Compilar y ejecutar

| Orden | Qué hace |
|---|---|
| **ZX-V: Compilar** | C y ensamblador: `make` en la carpeta del `Makefile` (pasándole `SDK=` con `zxv.sdkPath`). En el SDK, un fichero de `examples/NOMBRE/` compila solo `build/NOMBRE.zxv`. ZX Basic: `zxbc --arch=zxv -o NOMBRE.zxv`. |
| **ZX-V: Ejecutar en zxv-sdl** (F5 en el BASIC de la ROM) | Compila si hace falta y abre el programa en `zxv-sdl`, con su carpeta como tarjeta SD: `--sd CARPETA --type 'LOAD "programa.zxv"'` (con `: RUN` si es un listado). |
| **ZX-V: Ejecutar en el editor** | Lo mismo, en el panel del emulador. |
| **ZX-V: Ejecutar en la placa** | Lo mismo, en la máquina de verdad: manda el programa y los ficheros de su carpeta a la tarjeta por la tira J5 de la placa, con un adaptador USB-serie de 3,3 V y `zxv-link` (ZX-V 0.10 o posterior; [cómo se conecta](https://github.com/cronomantic/ZX-V/blob/main/docs/es/hardware/firmware.md#cargar-programas-desde-el-pc-j5)). Lo que ya está igual en la tarjeta no se vuelve a mandar. El puerto, `zxv.boardPort`: si está vacío, se elige la primera vez. |
| **ZX-V: Ejecutar en la placa directo a la memoria** | La máquina lo carga del PC y lo ejecuta, sin copiar nada a la tarjeta (`zxv-link run --pc`, protocolo 6 de ZX-V). `zxv-link` lo sigue sirviendo mientras la máquina lo tenga abierto (un programa con bancos de código los lee de él) hasta que el programa lo cierra o se acaba, o lo paras: desde la notificación o la barra de estado. Mientras, el puerto de J5 está ocupado. Los demás ficheros que cargue el programa tienen que estar en la máquina. |

Desde el menú del explorador también se ejecuta tal cual un programa ya
hecho: un `.zxv`, un programa del BASIC de la ROM grabado con `SAVE` (`.zvb`)
o una cinta del Spectrum (`.tap`, `.tzx`). Si el `.zvb` o el `.tap` se grabó
sin `LINE`, arranca con `GO TO 0` detrás del `LOAD`, que conserva las
variables que se grabaron con él (`RUN` las borraría).

Los errores de `gcc`, del ensamblador, del enlazador y de `zxbc` van al panel
de problemas (problem matchers `$zxv-gcc`, `$zxv-ld` y `$zxbc`). También hay tareas
`"type": "zxv"` para `tasks.json`:

```json
{ "type": "zxv", "action": "make", "file": "${file}", "label": "ZX-V: make" }
{ "type": "zxv", "action": "zxbc", "file": "${file}", "label": "ZX-V: zxbc" }
{ "type": "zxv", "action": "run", "file": "${workspaceFolder}/build/juego.zxv", "label": "ZX-V: jugar" }
```

### La placa: su tarjeta y su ROM

En el panel del explorador, **ZX-V: la placa** enseña la tarjeta (`SD:`) y
la ROM (solo leer) de la máquina de verdad, por la tira J5 o por Wi-Fi con
una Pico 2 W (el puerto, `zxv.boardPort`: un `COM5` o una
`ZX-V-1A2B (192.168.0.24)`; **Elegir la placa** lo cambia). Necesita el
protocolo 6 de ZX-V. Con el menú de cada uno:

- **Ejecutar en la placa** (también el botón ▶ de cada programa): entra en
  su carpeta y lo carga, para que encuentre sus ficheros.
- **Traer al PC...**: a una carpeta, la del espacio de trabajo al
  principio. Varios ficheros del mismo nombre de carpetas distintas pueden
  ir cada uno dentro de su carpeta.
- **Mandar a la placa...**: ficheros del PC a esa carpeta (a la raíz desde
  la barra de la vista, o desde el menú del explorador de ficheros). Se
  pueden **arrastrar** a la vista: a una carpeta, o a un fichero o a la
  línea *Vacía* para que vayan a su carpeta.
- **Carpeta nueva...**, **Renombrar...** y **Borrar** (las carpetas, con lo
  que tienen dentro).

**Sustituir y borrar preguntan antes**: en la tarjeta no hay papelera.
Antes de mandar, la vista vuelve a leer la carpeta: solo se sustituye lo
que digas que sí, y si no se puede leer no se manda nada. Las llamadas a
`zxv-link` van de una en una, y el puerto se comprueba una vez (y otra si
falla). Por la tira J5 solo un programa puede tener abierto el puerto: si
se está sirviendo `EXT:` o un programa directo a la memoria, la vista lo
dice y ofrece pararlo. Por la red no hace falta.

### El emulador dentro del editor

Un panel con la misma máquina que la versión web (el núcleo de
`zxv-web.zip`), con su BASIC, su sonido, el teclado, el ratón y los mandos.
Al ejecutar un programa, el panel copia a su tarjeta el programa y los
ficheros de su carpeta (`.gfx`, `.zxm`, `.pt3`, `.afb`, `.wav`...), lo carga con `LOAD` y,
cuando lo recompilas o guardas el `.bas`, lo vuelve a cargar. La tarjeta del
panel se guarda entre sesiones, y también el clic de las teclas del editor si
lo quitas en su menú EDIT (ZX-V 0.9).
Con el ratón sobre la imagen, la barra dice a qué punto señala, con los
números que se teclean: `AT 10,5 · x,y 43,85 · PLOT 43,90` (la fila y la
columna en caracteres, el píxel desde arriba y el mismo píxel como lo cuenta
`PLOT`, desde abajo; ZX-V 1.1).

### Publicar en la web

**ZX-V: Publicar en la web** hace la página de un solo juego, la que empieza
sola sin que se vea el BASIC ([la guía](https://github.com/cronomantic/ZX-V/blob/main/docs/es/sdk/web.md)),
con `sdk/tools/mkweb.py` del SDK y el núcleo web que lleva la extensión.
Compila el programa y usa el `game.json` de la carpeta del proyecto; la
primera vez lo crea con el programa, los ficheros que carga (`.gfx`,
`.zxm`, `.pt3`, `.afb`, `.wav`...) y el título, para que puedas cambiar el idioma, el borde
o los controles táctiles. Para un juego con una versión en cada lengua,
`start_en` y `title_en` en `game.json` dan el programa (uno de sus
`files`) y el título que se usan cuando la página está en inglés (ZX-V 1.1). Deja la página en `web/` y un `NOMBRE-web.zip`
para subirlo a itch.io, y la abre en el navegador si quieres.

### Vistas previas

Al abrir un fichero de un juego se ve o se oye, en vez de sus bytes:

| Fichero | Lo que se ve |
|---|---|
| `.gfx` | Sus sprites, tiles, mapas (con sus tiles, los volteos y la transparencia de cada celda), texturas de modo 7 y pantallas (`SAVE "x" SCREEN$`, con su modo, su borde y su paleta si la lleva), con la paleta de la máquina y un zoom sin suavizar |
| `.zxm`, `.pt3`, `.pt2`, `.stc`, `.asc`, `.psg`, `.mod`, `.s3m`, `.xm`, `.vgm`, `.vgz` | Un reproductor: suena en la máquina de verdad (el núcleo web) con `MUSIC PLAY`, `MUSIC PAUSE` y `MUSIC STOP` (`.zxm`, MOD, S3M, XM y VGM, con ZX-V 0.10 o posterior) |
| `.afb`, `.afx` | Un botón por efecto del banco (`SFX n`) |
| `.zvb` | Un programa del BASIC de la ROM grabado con `SAVE`: su listado, como lo saca `LIST`, sus variables, la línea en la que arranca (`LINE`) y su pantalla de carga (`SAVE "x" LINE n SCREEN$`, con sus colores si la grabó tras `PALETTE`). De uno protegido (`SAVE "x" LINE n PROTECT`) no enseña ni el listado ni las variables, como la máquina: solo su línea de arranque, lo que ocupa y su pantalla de carga; se puede ejecutar igual. **Abrir como listado** lo deja en un documento nuevo del BASIC de la ROM, para cambiarlo o grabarlo como `.bas` |
| `.zvd` | Una matriz grabada con `SAVE "x" DATA` |
| `.scr` | Una pantalla del Spectrum (los 6912 bytes de sus herramientas, con los atributos), con sus colores |

![La vista previa de un .gfx: sprites, tiles y mapas](images/screenshots/gfx.es.png)

Se vuelven a cargar al guardar el fichero (desde `zxv-gfx` o `zxv-tracker`,
por ejemplo). Para ver los bytes, **Reabrir el editor con...** > Editor de
texto.

### Depurar C y ensamblador con GDB

El emulador hace de servidor GDB (`zxv-sdl --gdb PUERTO`) y el depurador es
el de la extensión [C/C++](https://marketplace.visualstudio.com/items?itemName=ms-vscode.cpptools)
de Microsoft. En `launch.json`:

```json
{
  "type": "zxv",
  "request": "launch",
  "name": "ZX-V: GDB",
  "program": "${workspaceFolder}/build/hello.elf"
}
```

Compila con `make`, lanza `zxv-sdl` con `--gdb` y el `.zxv` que hay junto al
`.elf`, y conecta GDB (`cppdbg` con `miDebuggerServerAddress`). Al parar, se
cierra el emulador. Para ver las variables paso a paso, compila con `-Og`
(`EXTRA_CFLAGS=-Og` en `zxv.makeArgs`).

«Paso a paso por procedimientos» (F10) pasa por encima de las llamadas al
sistema (`zxv_cls`, `ZXV_CALL`...), que están en la ROM: la extensión le da a
GDB un script (`data/zxv-gdb.py`) para que sepa volver de ella. En
ensamblador, empieza por `.L` las etiquetas de dentro de una rutina
(`.Lbucle:`): GDB toma las demás por funciones, y F10 se pierde al pasar de
una a otra.

![Parado en un punto de ruptura de un programa en C, con sus variables locales y la pila de llamadas](images/screenshots/debug.es.png)

Si prefieres verlo todo, **ZX-V: Añadir una configuración para depurar con
GDB** escribe una configuración `cppdbg` normal en `launch.json` y su
`preLaunchTask` (la tarea `gdb-server`) en `tasks.json`.

**Con bancos de código** (los de `zxvbanks.py` del SDK de ZX-V), varias
funciones están en la misma dirección. Si el programa los tiene (hay un
`PROGRAMA.bancos/gdb/` junto al `.elf`), la extensión le da a GDB el script
del SDK `tools/zxvbanks-gdb.py`, que lo busca en `zxv.sdkPath` o subiendo
desde el `.elf`. También lo pone en la configuración que escribe en
`launch.json`. Con él, un punto de ruptura en una función de un banco para
solo cuando ese banco está cargado, con su fichero y sus variables, y la
pila llega hasta la función que la llamó. «Salir de la función» vuelve a
esa función, pasando por el puente. «Paso a paso» no entra en una función
de un banco: pon un punto de ruptura en ella. Con un SDK sin el script, la
extensión avisa y GDB depura sin saber qué banco hay. Ver «Con bancos de
código» en la guía del SDK.

### Depurar el BASIC de la ROM

Con un listado del BASIC de la ROM abierto, F5 (o el tipo `zxv-basic` en
`launch.json`) lo carga en el panel del emulador y se depura como cualquier
otro lenguaje:

```json
{
  "type": "zxv-basic",
  "request": "launch",
  "name": "ZX-V: BASIC",
  "program": "${file}",
  "stopOnEntry": false,
  "target": "panel"
}
```

Con `"target": "emulator"` se ejecuta en `zxv-sdl` (`--basic-debug`, las
herramientas de `zxv.toolsPath`), en su ventana, que se cierra al acabar la
sesión; con `"target": "zxv"`, en `zxv`, la aplicación de escritorio (ZX-V
0.8 o posterior); y con `"target": "board"`, en la máquina de verdad, por la
tira J5 de la placa (`zxv-link serve`, ZX-V 0.10 o posterior), como «ZX-V:
Ejecutar en la placa» (la configuración **ZX-V: BASIC (placa)** ya lo trae).

- **Puntos de ruptura** en una línea, o en una sentencia de la línea
  (Mayús+F9 o el punto en línea), con una condición (`x>10`), un número de
  veces o un mensaje (logpoints, con `{expresión}` dentro).
- **Parar, seguir y paso a paso por sentencias**: cada `:`, `THEN` y `ELSE`
  es un paso, y el editor resalta la sentencia que va a ejecutarse, no la
  línea entera. *Paso a paso* entra en un `GO SUB` o un `PROC`, *paso por
  encima* no entra, *salir* sigue hasta el `RETURN` o el `END PROC`.
- **La pila de llamadas**: los `GO SUB` y los `PROC` en curso.
- **Las variables**: números, cadenas, variables de `FOR` (con su límite, su
  paso y dónde está su `FOR`) y matrices, elemento a elemento.
- **Evaluar expresiones** al pasar el ratón, en Inspección y en la consola
  de depuración: las evalúa la propia ROM, así que valen `FN`, `PEEK`,
  `SCREEN$`...
- **Parar en los errores**, antes de `ON ERROR` o del informe: *Errores sin
  ON ERROR* (de serie) o *Todos los errores*, en la vista de puntos de
  ruptura.

Mientras está parado, la máquina sigue viva (la pantalla, el teclado), con
la música en pausa y el sonido callado; vuelve al seguir. Acabar la sesión
pulsa BREAK.

Necesita una ROM con el depurador del BASIC (ZX-V 0.7 o posterior, spec de
ZX-V §8.2): la del núcleo web de la extensión para el panel, la de `zxv-sdl`
o `zxv` para el emulador. Con una anterior, lo dice y no empieza. La
extensión no interpreta el BASIC: habla con la ROM por un buzón en la
memoria, y la ROM evalúa, lista las variables y recorre la pila.

## Ajustes

| Ajuste | Para qué |
|---|---|
| `zxv.toolsPath` | La carpeta de una release de ZX-V, con `zxv-sdl`, `zxv-cli` y `zxv-link` (si no, el PATH) |
| `zxv.boardPort` | El puerto serie del adaptador en la tira J5 de la placa (`COM5`, `/dev/ttyUSB0`...) o, por Wi-Fi con una Pico 2 W (ZX-V 0.11), el nombre de la máquina (`ZX-V-1A2B`) o su IP: para ejecutar y depurar en la placa |
| `zxv.sdkPath` | La carpeta `sdk` de ZX-V, que se pasa a `make` como `SDK=` |
| `zxv.zxbcPath` | `zxbc.exe` de la release del fork (1.19.0-zxv.4 o posterior), o `zxbc.py` (con `zxv.pythonPath`) |
| `zxv.gdbPath` | GDB para RISC-V (si no, `riscv64-unknown-elf-gdb`, `riscv64-elf-gdb` o `gdb-multiarch` del PATH) |
| `zxv.basicDialect` | `auto`, `zxv-basic` o `zxv-zxbasic`, por carpeta |
| `zxv.makeArgs`, `zxv.zxbcArgs`, `zxv.emulatorArgs` | Más argumentos para cada herramienta. `zxv.zxbcArgs` trae `--enable-break` (Esc para el programa; necesita ZX Basic 1.19.0-zxv.4 o posterior, porque en los anteriores estropeaba lo que devuelven `KEY`, `JOY`...) y `-W150 -W170`, que callan los avisos que dan las librerías (también `zxv.bas`) por los parámetros que se leen en ASM y por las funciones que no se llaman. Para que el `.zxv` lleve pantalla de carga, añade `--loading-screen portada.png` (un PNG de 256×192 o 512×384, o un `.gfx` con una pantalla; relativo al `.bas`; necesita un ZX Basic posterior a 1.19.0-zxv.4) |
| `zxv.program` | El `.zxv` de un proyecto en C, si no se adivina |
| `zxv.gdbPort` | El puerto del servidor GDB (1234) |

## Instalarla

Está en el VS Code Marketplace y en Open VSX: busca **ZX-V** en la vista de
Extensiones (`cronomantic.zxv`). Para probar un `.vsix` que hayas compilado,
instálalo desde **Extensiones > ... > Instalar desde VSIX**, o con

```bash
code --install-extension zxv-VERSIÓN.vsix
```

## Compilarla

```bash
npm install
npm run web         # el núcleo web: copia zxv-web.zip de ../ZX-V/build/release/VERSIÓN
npm run grammars    # las gramáticas: media/web/zxv-check.js, ../ZX-V/docs y ../zxbasic
npm test            # pruebas unitarias
npx vsce package    # zxv-VERSIÓN.vsix
```

`npm run web -- --from RUTA` usa otro `zxv-web.zip` (o una carpeta con él), y
`npm run web -- --download` lo descarga de la release de ZX-V que dice
`ZXV_VERSION` en `scripts/fetch-web.mjs`.
Con uno anterior a la 0.6.2, que no trae `zxv-check.js`, `npm run web --
--check RUTA` pone uno compilado aparte (el objetivo `zxv-check-web` de ZX-V
con `emcmake`); sin él, la extensión no marca los errores mientras escribes.

`npm run grammars` solo lee de ZX-V `docs/` (basta el repositorio público), y
las palabras clave, de `media/web/zxv-check.js`; `--zxv DIR`, `--zxbasic DIR`
y `--keywords FICHERO` (un `zxv-check.js` o el JSON de
`zxv-check --keywords`) las toman de otro sitio.

Las pruebas dentro de VS Code (`npm run test:vscode`) compilan y ejecutan los
ejemplos de ZX-V con las herramientas de verdad; ver `test/runTests.ts` para
las variables (`ZXV_TOOLS`, `ZXBC`, `PYTHON`...).

La misma ejecución saca las capturas de este README (`images/screenshots`),
en Windows: con `ZXV_SCREENSHOTS=images/screenshots` y `ZXV_SCREENSHOTS_LANG`
(`en` o `es`) deja VS Code en cada escena y captura su ventana. En
`ZXV_TEST_EXTENSIONS_DIR` tiene que estar C/C++ (para la de GDB) y, para `es`,
el paquete de idioma español; la primera vez en `es` salen en inglés, porque
VS Code apunta el paquete de idioma tarde para ese arranque.

## Publicarla

`.github/workflows/publish.yml` la publica en el VS Code Marketplace y en
Open VSX, y deja el `.vsix` en una release de GitHub, cuando se sube una
etiqueta con la versión de `package.json`:

```bash
git tag -a vX.Y.Z -m "zxv X.Y.Z" && git push origin main vX.Y.Z
```

Súbela después de la release de ZX-V que usa (el workflow baja su
`zxv-web.zip`), y aprueba el entorno `publish` en Actions.

Sin tokens: las dos tiendas confían en ese workflow (publicación de confianza
con OIDC), que corre en el entorno `publish` del repositorio. El núcleo web
lo descarga de la release de ZX-V que dice `scripts/fetch-web.mjs`. Open VSX
solo se publica con la variable del repositorio `PUBLISH_OPENVSX = true`. Se
puede repetir sin miedo: lo que ya está en una tienda se salta.

## Licencia

MIT. El núcleo web de `media/web` es de ZX-V, con sus licencias en esa
carpeta.
