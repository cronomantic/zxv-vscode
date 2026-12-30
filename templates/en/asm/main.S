/*
 * {{name}}: a RISC-V assembly program for ZX-V.
 *
 * "ZX-V: Run in zxv-sdl" builds it with make and opens it in the emulator;
 * "ZX-V: Run in the editor", in the panel. To debug it (F5), the "ZX-V: GDB"
 * configuration of Run and Debug.
 *
 * The system routines are called with ZXV_CALL(number): the arguments in a0
 * to a7 and the result in a0. They change ra and the a and t registers; the s
 * registers are kept, and you must keep them too.
 *
 * Labels inside a routine start with .L (.Lline): they are local, and GDB does
 * not take them for functions when stepping.
 */
#include "zxv.h"

    .section .rodata
msg:
    .asciz "Hello from {{name}}!\nPress a key to return to BASIC."

    .text
    .globl main
    .type main, @function
main:
    addi sp, sp, -16
    sw ra, 12(sp)
    sw s0, 8(sp)

    li a0, 7
    ZXV_CALL(ZXV_API_CLS)               # clear the screen to white
    la a0, msg
    ZXV_CALL(ZXV_API_PRINT_STR)

    li s0, 0                            # a red line from side to side
.Lline:
    mv a0, s0                           # x
    li a1, 100                          # y
    li a2, 2                            # the colour
    ZXV_CALL(ZXV_API_PLOT)
    addi s0, s0, 1
    li t0, 256
    bne s0, t0, .Lline

.Lwait:                                 # wait for a key...
    ZXV_CALL(ZXV_API_WAIT_VBLANK)       # ...frame by frame
    ZXV_CALL(ZXV_API_KEY_GET)           # a0 = the key, or -1
    bltz a0, .Lwait

    li a0, 0                            # main returns 0: it ended well
    lw s0, 8(sp)
    lw ra, 12(sp)
    addi sp, sp, 16
    ret
    .size main, . - main
