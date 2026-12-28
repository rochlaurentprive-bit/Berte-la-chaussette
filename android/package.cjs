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
 #mobile>button:nth-child(3),#mobile>button:nth-child(5){right:calc(4% + 94px)!important}
 #mobile>button:nth-child(4),#mobile>button:nth-child(5){bottom:calc(6% + 58px)!important}
 #prompt{bottom:12%;max-width:39vw;white-space:normal}
 #quest{max-width:35vw} #stats{gap:.22em} #stats>*{padding:.55em .75em}
 #guide{top:3%}
 @media(max-width:639px){
   #quest{max-width:32vw}
   #guide{left:41%;padding:.55em .42em}
   #stats>*{padding:.5em .55em}
   #prompt{left:46%;max-width:calc(92vw - 310px);padding:.4em .65em}
 }
 @media(max-width:479px){
   #quest{max-width:28vw;font-size:13px;padding:.35em}
   #guide{left:38%;padding-inline:4px;font-size:13px}
   #stats>*{padding-inline:5px}
   #stick{left:3%;width:102px;height:102px}
   #mobile>button:nth-child(3),#mobile>button:nth-child(5){right:calc(2% + 86px)!important}
   #mobile>button:nth-child(2),#mobile>button:nth-child(4){right:2%!important}
   #prompt{left:43%;max-width:calc(100vw - 307px);padding-inline:6px;overflow-wrap:anywhere}
 }
 @media(max-width:431px){
   #life{font-size:12px;line-height:1.15;text-align:center;max-width:68px;white-space:normal;padding-inline:3px}
   #hud #boss{max-width:calc(96vw - 181px);padding:.35em .5em}
   #stick{width:84px;height:84px}
   #guide{left:38.5%}
   #prompt{font-size:13px;left:40%;max-width:calc(100vw - 278px)}
 }
}</style>`)+bundle+tail)
