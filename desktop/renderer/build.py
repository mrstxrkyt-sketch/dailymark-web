"""Deterministic, restricted Rust-to-Wasm lowering for scene.rs.
Only numeric f64 locals, void entry points, typed host imports, if and while.
Use rustc --edition=2021 --crate-type cdylib --target wasm32-unknown-unknown
-C opt-level=3 -C panic=abort scene.rs -o scene.wasm for a standard build.
"""
from pathlib import Path
import ast, re,struct
root=Path(__file__).resolve().parent
def leb(n):
 assert n>=0
 return bytes([n]) if n<128 else bytes([128+(n&127)])+leb(n>>7)
def vec(parts):return leb(len(parts))+b''.join(parts)
def block(b):return leb(len(b))+b
def name(n):return block(n.encode())
def section(i,data):return bytes([i])+block(data)
src=re.sub('//.*','',(root/'scene.rs').read_text(encoding='utf8'))
imp=re.findall(r'fn (\w+)\(([^)]*)\)(->f64)?;',src)
exports=re.findall(r'pub unsafe extern "C" fn (\w+)\(([^)]*)\) \{(.*?)\n\}',src,re.S)
types=[];imports=[];funcs=[];body=[];ex=[];hosts={}
def header(args,returns):
 params=[] if not args else re.findall(r'(\w+):f64',args)
 assert len(params)==args.count(':')
 types.append(b'\x60'+vec([b'|']*len(params))+vec([b'|'] if returns else []))
 return params
for n,a,r in imp:
 i=len(imports);hosts[n]=(i,len(header(a,r)),bool(r));imports.append(name('env')+name(n)+b'\0'+leb(i))
def expr(t):
 if isinstance(t,ast.Constant):return b'\x44'+struct.pack('<d',t.value)
 if isinstance(t,ast.Name):return b'\x20'+leb(loc[t.id])
 if isinstance(t,ast.Call):
  idx,argc,ret=hosts[t.func.id];assert len(t.args)==argc
  return b''.join(expr(a) for a in t.args)+b'\x10'+leb(idx)
 if isinstance(t,ast.BinOp):return expr(t.left)+expr(t.right)+bytes([{ast.Add:160,ast.Sub:161,ast.Mult:162,ast.Div:163}[type(t.op)]])
 if isinstance(t,ast.Compare):
  assert len(t.ops)==1
  return expr(t.left)+expr(t.comparators[0])+bytes([{ast.Eq:97,ast.Lt:99,ast.Gt:100,ast.LtE:101,ast.GtE:102}[type(t.ops[0])]])
 raise ValueError(t)
def lower(x):return expr(ast.parse(x.strip(),mode='eval').body)
for n,a,b in exports:
 idx=len(types);args=header(a,False);loc={p:j for j,p in enumerate(args)}
 funcs.append(leb(idx));ex.append(name(n)+b'\0'+leb(idx))
 out=b'';stack=[]
 for token in re.split('([;{}])',b):
  token=token.strip()
  if token in ('',';','{'):continue
  if token=='}':
   out+=b'\x0c\0\x0b\x0b' if stack.pop()=='loop' else b'\x0b'
  elif token.startswith('while '):
   stack.append('loop');out+=b'\x02\x40\x03\x40'+lower(token[6:])+b'\x45\x0d\x01'
  elif token.startswith('if '):
   stack.append('if');out+=lower(token[3:])+b'\x04\x40'
  elif '=' in token:
   left,val=token.split('=',1);var=left.strip().split()[-1]
   if left.startswith('let '):assert var not in loc;loc[var]=len(loc)
   out+=lower(val)+b'\x21'+leb(loc[var])
  else:out+=lower(token)
 assert not stack
 body.append(block(vec([leb(len(loc)-len(args))+b'|'])+out+b'\x0b'))
assert len(exports)==4 and len(imp)==11
wasm=b'\0asm\x01\0\0\0'+b''.join(section(i,vec(data)) for i,data in [(1,types),(2,imports),(3,funcs),(7,ex),(10,body)])
(root/'scene.wasm').write_bytes(wasm)
print('Scene module',len(wasm),'bytes', [e[0] for e in exports])

