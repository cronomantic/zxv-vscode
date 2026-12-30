# {{name}}: un programa en ensamblador para ZX-V.
#
#   make            compila {{name}}.zxv
#   make clean      borra lo compilado
#
# Todos los .S de la carpeta van al programa (con la S mayúscula: pasan por el
# preprocesador de C), y los .c, si hay: se pueden mezclar. Se enlaza con el
# zxv.ld del SDK, que pone cada cosa en su sitio: no hace falta -Ttext.

# La carpeta del SDK (zxv.sdkPath también la pasa como SDK=...).
SDK     ?= {{sdk}}
CROSS   ?= riscv64-unknown-elf-
PYTHON  ?= {{python}}
NAME    := {{name}}
SOURCES := $(wildcard *.S) $(wildcard *.c)
OPT     ?= -Os

CFLAGS  := -march=rv32imac_zicsr_zifencei_zba_zbb_zbs_zbkb_zcb -mabi=ilp32            $(OPT) -g -Wall -Wextra -std=gnu11 -ffreestanding -fno-builtin            -fno-tree-loop-distribute-patterns -ffunction-sections -fdata-sections -I$(SDK)/include
LDFLAGS := -nostdlib -nostartfiles -static -T $(SDK)/zxv.ld -Wl,--gc-sections            -Wl,--no-warn-rwx-segments

$(NAME).zxv: $(NAME).elf
	$(PYTHON) $(SDK)/tools/elf2zxv.py $< $@

$(NAME).elf: $(SOURCES) $(wildcard *.h) $(SDK)/crt0.S $(SDK)/zxvlib.c
	$(CROSS)gcc $(CFLAGS) $(LDFLAGS) $(SDK)/crt0.S $(SDK)/zxvlib.c $(SOURCES) -lgcc -o $@

clean:
	rm -f $(NAME).elf $(NAME).zxv

.PHONY: clean
