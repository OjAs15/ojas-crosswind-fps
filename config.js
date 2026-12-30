export const fields={c:['Colour'],l:['Inner length',0,24],t:['Thickness',1,8],o:['Gap',0,24],a:['Opacity',10,100],h:['Outline'],d:['Centre dot'],s:['Dot size',1,9],e:['Outer length',0,20],g:['Outer gap',0,40],m:['Movement spread'],f:['Firing spread']}
export const defaults={P:{c:'#acffbb',l:6,t:2,o:4,a:100,h:true,d:false,s:3,e:0,g:14,m:false,f:false},S:{c:'#ff4133',l:0,t:1,o:3,a:100,h:false,d:true,s:4,e:0,g:14,m:false,f:false}}
export function serializeConfig(state){
 const out=['0']
 for(const mode of ['P','S']){
 const pairs=[]
 for(const k of Object.keys(fields)){
 const v=state[mode][k]
 if(v!==defaults[mode][k])pairs.push(k,typeof v==='boolean'?+v:typeof v==='number'?+v.toFixed(2):v)
 }
 if(pairs.length)out.push(mode,...pairs)
 }
 return out.join(';')
}
export function deserializeConfig(code){
 if(code.length>2048)throw Error('Code too long')
 const tokens=code.trim().split(';').map(x=>x.trim())
 if(tokens.shift()!=='0')throw Error('Unsupported code version')
 let mode='P',state=structuredClone(defaults)
 for(let i=0;i<tokens.length;){
 const k=tokens[i++]
 if(/^[A-Z]$/.test(k)){mode=k;continue}
 const v=tokens[i++]
 if(!k||!v)throw Error('Incomplete setting')
 if(!state[mode]||!Object.hasOwn(fields,k))continue
 const [,lo,hi]=fields[k]
 if(k==='c'&&/^#[a-f0-9]{6}$/i.test(v))state[mode][k]=v
 else if(lo!==undefined&&/^-?\d+(\.\d+)?$/.test(v)&&Number.isFinite(+v))state[mode][k]=Math.max(lo,Math.min(hi,Math.round(+v)))
 else if(lo===undefined&&k!=='c'&&/^[01]$/.test(v))state[mode][k]=v==='1'
 else throw Error('Invalid '+fields[k][0])
 }
 return state
}
