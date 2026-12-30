/*
 * {{name}}: un programa en ensamblador RISC-V para ZX-V.
 *
 * «ZX-V: Ejecutar en zxv-sdl» lo compila con make y lo abre en el emulador;
 * «ZX-V: Ejecutar en el editor», en el panel. Para depurarlo (F5), la
 * configuración «ZX-V: GDB» de Ejecutar y depurar.
 *
 * Las rutinas del sistema se llaman con ZXV_CALL(número): los argumentos, en
 * a0 a a7, y el resultado, en a0. Pisan ra y los registros a y t; los s se
 * conservan, y tú también tienes que conservarlos.
 *
 * Las etiquetas de dentro de una rutina, con .L delante (.Llinea): son
 * locales, y GDB no las toma por funciones al ir paso a paso.
 */
#include "zxv.h"

    .section .rodata
msg:
    .asciz "Hola desde {{name}}!\nPulsa una tecla para volver al BASIC."

    .text
    .globl main
    .type main, @function
main:
    addi sp, sp, -16
    sw ra, 12(sp)
    sw s0, 8(sp)

    li a0, 7
    ZXV_CALL(ZXV_API_CLS)               # borra la pantalla en blanco
    la a0, msg
    ZXV_CALL(ZXV_API_PRINT_STR)

    li s0, 0                            # una línea roja de lado a lado
.Llinea:
    mv a0, s0                           # x
    li a1, 100                          # y
    li a2, 2                            # el color
    ZXV_CALL(ZXV_API_PLOT)
    addi s0, s0, 1
    li t0, 256
    bne s0, t0, .Llinea

.Lespera:                               # espera una tecla...
    ZXV_CALL(ZXV_API_WAIT_VBLANK)       # ...frame a frame
    ZXV_CALL(ZXV_API_KEY_GET)           # a0 = la tecla, o -1
    bltz a0, .Lespera

    li a0, 0                            # main devuelve 0: ha acabado bien
    lw s0, 8(sp)
    lw ra, 12(sp)
    addi sp, sp, 16
    ret
    .size main, . - main
