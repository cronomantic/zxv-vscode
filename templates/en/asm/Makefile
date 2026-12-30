# {{name}}: an assembly program for ZX-V.
#
#   make            builds {{name}}.zxv
#   make clean      removes what was built
#
# Every .S in the folder goes into the program (capital S: they go through the
# C preprocessor), and every .c, if there are any: you can mix them. It links
# with the SDK's zxv.ld, which puts everything in its place: no -Ttext needed.

# The SDK folder (zxv.sdkPath passes it as SDK=... too).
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
