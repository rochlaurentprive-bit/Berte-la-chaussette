const fs=require('fs'),esbuild=require('esbuild')
const js=fs.readFileSync("game.js","utf8").replace("pad = Array.from(navigator.getGamepads","pad = nativePad || Array.from(navigator.getGamepads")+'\n'+fs.readFileSync('android/bridge.js','utf8')
if(!js.includes('pad = nativePad ||'))throw Error("Adaptateur manette non intégré")
const bundle=esbuild.buildSync({stdin:{contents:js,resolveDir:process.cwd()},bundle:true,write:false,minify:true,legalComments:"inline"}).outputFiles[0].text
const web=fs.readFileSync('Berte.html','utf8')
const head=web.slice(0,web.indexOf('};',web.indexOf('const sounds='))+2)
const tail=web.slice(web.lastIndexOf('</script>'))
fs.writeFileSync(process.argv[2],head.replace('</style>',`@media(orientation:landscape){
 #mobile button{min-width:80px;min-height:48px}
 #stats button,#prompt{min-height:48px;min-width:48px}
 #mobile{--inner:calc(4% + 94px)}
 .stickRight #hud #boss,.stickRight #quest{left:auto;right:2%}
 .stickRight #quest{transform:rotate(1deg)}
 .stickRight #stats{left:2%;right:auto;flex-direction:row-reverse}
 #mobile>button:nth-child(4),#mobile>button:nth-child(5){bottom:calc(6% + 58px)!important}
 #prompt{bottom:12%;max-width:39vw;white-space:normal}
 #quest{max-width:35vw} #stats{gap:.22em} #stats>*{padding:.55em .75em}
 #guide{top:3%}
 @media(max-width:639px){
   #quest{max-width:32vw}
   .stickRight #guide{left:59.0%}
   #guide{left:41%;padding:.55em .42em}
   #stats>*{padding:.5em .55em}
   .stickRight #prompt{--prompt-x:54%}
   #prompt{left:var(--prompt-x,46%);max-width:calc(92vw - 310px);padding:.4em .65em}
 }
 @media(max-width:479px){
   #quest{max-width:28vw;font-size:13px;padding:.35em}
   .stickRight #guide{left:62.0%}
   #guide{left:38%;padding-inline:4px;font-size:13px}
   #stats>*{padding-inline:5px}
   #stick{--stick-edge:3%;width:102px;height:102px}
   #mobile{--inner:calc(2% + 86px);--outer:2%}
   .stickRight #prompt{--prompt-x:57%}
   #prompt{left:var(--prompt-x,43%);max-width:calc(100vw - 307px);padding-inline:6px;overflow-wrap:anywhere}
 }
 @media(max-width:431px){
   #life{font-size:12px;line-height:1.15;text-align:center;max-width:68px;white-space:normal;padding-inline:3px}
   #hud #boss{max-width:calc(96vw - 181px);padding:.35em .5em}
   #stick{width:84px;height:84px}
   .stickRight #guide{left:61.5%}
   #guide{left:38.5%}
   .stickRight #prompt{--prompt-x:60%}
   #prompt{font-size:13px;left:var(--prompt-x,40%);max-width:calc(100vw - 278px)}
 }
 @media(max-width:359px){
   #quest{max-width:27vw;font-size:12px;line-height:1.14;overflow-wrap:anywhere}
   #stats{gap:2px}
   #stats #life{max-width:54px;padding-inline:2px}
   #stats #book{padding-inline:4px;font-size:13px}
   #hud #guide,#hud #guide.rail{left:38%;padding-inline:2px;min-width:48px;font-size:12px}
   .stickRight #hud #guide,.stickRight #hud #guide.rail{left:62%}
   #hud #guide.rail,.stickRight #hud #guide.rail{left:50%}
   #stick{--stick-edge:2%;width:74px;height:74px}
   #mobile{--inner:calc(2% + 72px)}
   #mobile button[data-a]{width:68px;min-width:68px;font-size:13px;padding-inline:2px}
   #lanes{gap:4px}
   #mobile #lanes button{min-width:48px;width:48px}
   #prompt{max-width:calc(100vw - 236px);left:40%;padding-inline:5px;line-height:1.08}
   .stickRight #prompt{left:60%}
 }
}</style>`)+bundle+tail)
