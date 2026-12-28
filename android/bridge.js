// Adaptation des événements natifs aux commandes du jeu.
let nativePad=null;
function controller(){
 return nativePad??= {axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
}
window.berteKey=(i,pressed)=>{
 controller().buttons[i].pressed=pressed;gamepad()
}
window.berteAxes=values=>{
 const device=controller();
 device.axes=values.slice(0,4)
 const [x,y,l,r,gas,brake]=values.slice(4);
 ;[y<-.5,y>.5,x<-.5,x>.5].forEach((pressed,i)=>device.buttons[i+12].pressed=pressed)
 device.buttons[6].pressed=Math.max(l,brake)>.35;
 device.buttons[7].pressed=Math.max(r,gas)>.35;
 gamepad()
}
window.berteReset=()=>{nativePad=null;old=[];lastPad=false}
window.berteBack=()=>{
 if(mode==='home')return false;
 if(mode==='play')pause();else menuBack?.();
 return true;
}
window.berteSleep=()=>{
 window.berteReset(); if(mode==='play')pause();ac?.suspend()
}
window.berteWake=()=>ac?.resume()
