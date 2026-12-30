# zxv-gdb.py - Para que GDB sepa volver de la ROM de ZX-V: la extensión lo
# carga al depurar (src/debug.ts).
#
# Las rutinas del sistema (zxv_cls, ZXV_CALL...) están en la ROM, y GDB no
# tiene sus símbolos: sin esto, «next» sobre una llamada se queda parado
# dentro de la ROM y no sabe de dónde venía. Al entrar en una rutina, ra es la
# dirección de vuelta y sp el de quien llama: con eso le basta para poner ahí
# la parada y seguir. Más adentro de la ROM, ra ya puede ser otra: solo se usa
# si apunta detrás de una llamada del programa.
#
# Es el sdk/tools/zxv-gdb.py de ZX-V, aquí para que valga con cualquier SDK:
# un cambio va en los dos.
import gdb
from gdb.unwinder import Unwinder, register_unwinder

ROM = (0x10000000, 0x11000000)              # la flash
RAM = (0x20000000, 0x20082000)              # la SRAM: el programa


class _FrameId:
    def __init__(self, sp, pc):
        self.sp, self.pc = sp, pc


def _is_call(ra):
    """¿La instrucción de antes de ra guarda la vuelta en ra?"""
    mem = bytes(gdb.selected_inferior().read_memory(ra - 4, 4))
    word, half = int.from_bytes(mem, 'little'), int.from_bytes(mem[2:], 'little')
    if word & 0xFFF in (0x0EF, 0x0E7):      # jal ra, ... y jalr ra, ...
        return True
    return half & 0xE003 == 0x2001 or (half & 0xF07F == 0x9002 and half & 0xF80 != 0)   # c.jal, c.jalr


class _RomUnwinder(Unwinder):
    def __init__(self):
        super().__init__('zxv-rom')

    def __call__(self, pending):
        pc = int(pending.read_register('pc')) & 0xFFFFFFFF
        if not ROM[0] <= pc < ROM[1]:
            return None
        if gdb.block_for_pc(pc) is not None:    # con los símbolos de la ROM, GDB sabe solo
            return None
        ra = int(pending.read_register('ra')) & 0xFFFFFFFF
        try:
            if not RAM[0] <= ra < RAM[1] or not _is_call(ra):
                return None
        except gdb.error:
            return None
        sp = pending.read_register('sp')
        info = pending.create_unwind_info(_FrameId(sp, pending.read_register('pc')))
        info.add_saved_register('pc', pending.read_register('ra'))
        info.add_saved_register('sp', sp)
        for r in ['gp', 'tp', 'fp'] + ['s%d' % i for i in range(1, 12)]:
            info.add_saved_register(r, pending.read_register(r))
        return info


register_unwinder(None, _RomUnwinder(), replace=True)
