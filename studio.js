import {fields,defaults,serializeConfig,deserializeConfig} from './config.js'
const $=k=>document.getElementById(k)
let list=[{name:'Standard',code:'0'}],index=0,state=structuredClone(defaults)
try{const d=JSON.parse(localStorage.cwProfiles);const s=deserializeConfig(d.list[d.index].code);list=d.list;index=d.index;state=s}catch{}
function paint(node,s,extra=0){
 const ctx=node.getContext('2d'),x=node.width/2,y=node.height/2
 ctx.clearRect(0,0,node.width,node.height);ctx.fillStyle=s.c;ctx.globalAlpha=s.a/100
 function rect(a,b,w,h){if(!w||!h)return
 if(s.h){ctx.fillStyle='#111';ctx.fillRect(x+a-1,y+b-1,w+2,h+2);ctx.fillStyle=s.c}
 ctx.fillRect(x+a,y+b,w,h)}
 for(let [l,g] of [[s.l,s.o],[s.e,s.g]]){
 g+=Math.round(extra)
 for(let v of [g,-g-l]){rect(v,-s.t/2,l,s.t);rect(-s.t/2,v,s.t,l)}
 }
 if(s.d)rect(-s.s/2,-s.s/2,s.s,s.s)
}
export function reticle(p){
 const s=state[p.ads>.8?'S':'P']
 paint($('reticle'),s,(s.m?p.walk*6:0)+(s.f?p.kick*9:0))
}
function save(){
 list[index].code=serializeConfig(state);$('share').value=list[index].code
 paint($('preview'),state[$('mode').value])
 try{localStorage.cwProfiles=JSON.stringify({list,index})}catch{$('feedback').textContent='Storage unavailable'}
}
function render(){
 $('slots').replaceChildren(...list.map((d,i)=>new Option(d.name,i)))
 $('slots').selectedIndex=index
 const s=state[$('mode').value]
 $('controls').replaceChildren()
 for(const [k,[name,min,max]] of Object.entries(fields)){
 const row=document.createElement('label'),inp=document.createElement('input')
 inp.type=k==='c'?'color':min!==undefined?'range':'checkbox'
 if(min!==undefined){inp.min=min;inp.max=max}
 inp.value=s[k];inp.checked=!!s[k]
 const label=document.createElement('span')
 const update=()=>label.textContent=name+(min!==undefined?'  '+s[k]:'')
 update();inp.oninput=()=>{s[k]=k==='c'?inp.value:min!==undefined?+inp.value:inp.checked;update();save()}
 row.append(label,inp);$('controls').append(row)
 }
 save()
}
$('custom').onclick=()=>{render();$('studio').showModal()}
$('slots').onchange=()=>{index=$('slots').selectedIndex;state=deserializeConfig(list[index].code);render()}
$('mode').onchange=render
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('share').value);$('feedback').textContent='Code copied'}catch{$('share').select();$('feedback').textContent='Press Ctrl+C to copy'}}
$('paste').onclick=()=>{$('inputCode').value='';$('invalid').textContent='';$('importer').showModal()}
function add(name){list.push({name});index=list.length-1;render()}
$('apply').onclick=()=>{try{state=deserializeConfig($('inputCode').value);add('Imported '+list.length);$('importer').close();$('feedback').textContent='Profile imported'}catch(e){$('invalid').textContent=e.message}}
$('duplicate').onclick=()=>add(list[index].name+' copy')
$('rename').onclick=()=>{const name=prompt('Profile name',list[index].name)?.trim();if(name){list[index].name=name.slice(0,32);render()}}
$('restore').onclick=()=>{state=structuredClone(defaults);render()}
