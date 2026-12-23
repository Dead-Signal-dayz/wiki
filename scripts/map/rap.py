"""Minimal reader for rapified (binarised) Arma/DayZ config.bin. Returns nested dicts."""
import struct

def _cint(b, p):
    v = b[p]; p += 1
    if v & 0x80:
        v = (v & 0x7f) | (b[p] << 7); p += 1
        # 3-byte compressed ints are not used by world configs
    return v, p

def _cstr(b, p):
    e = b.index(b'\0', p)
    return b[p:e].decode('latin1'), e + 1

def _array(b, p):
    n, p = _cint(b, p)
    out = []
    for _ in range(n):
        t = b[p]; p += 1
        if t == 0: s, p = _cstr(b, p); out.append(s)
        elif t == 1: out.append(struct.unpack_from('<f', b, p)[0]); p += 4
        elif t == 2: out.append(struct.unpack_from('<i', b, p)[0]); p += 4
        elif t == 3: v, p = _array(b, p); out.append(v)
        else: raise ValueError('array type %d' % t)
    return out, p

def _body(b, off):
    p = off
    _parent, p = _cstr(b, p)
    n, p = _cint(b, p)
    d = {}
    for _ in range(n):
        t = b[p]; p += 1
        if t == 0:
            name, p = _cstr(b, p); o = struct.unpack_from('<I', b, p)[0]; p += 4
            d[name] = _body(b, o)
        elif t == 1:
            st = b[p]; p += 1
            name, p = _cstr(b, p)
            if st == 0: d[name], p = _cstr(b, p)
            elif st == 1: d[name] = struct.unpack_from('<f', b, p)[0]; p += 4
            else: d[name] = struct.unpack_from('<i', b, p)[0]; p += 4
        elif t == 2:
            name, p = _cstr(b, p); d[name], p = _array(b, p)
        elif t in (3, 4):
            name, p = _cstr(b, p)
        elif t == 5:
            name, p = _cstr(b, p)
            p += 0
        else:
            raise ValueError('entry type %d at %d' % (t, p))
    return d

def parse(b):
    assert b[:4] == b'\0raP'
    enum_off = struct.unpack_from('<I', b, 12)[0]
    return _body(b, 16)
