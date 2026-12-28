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
 #mobile button:nth-child(3),#mobile button:nth-child(5){right:calc(4% + 94px)!important}
 #mobile button:nth-child(4),#mobile button:nth-child(5){bottom:calc(6% + 58px)!important}
 #prompt{bottom:12%;max-width:39vw;white-space:normal}
 #quest{max-width:35vw} #stats{gap:.22em} #stats>*{padding:.55em .75em}
 #guide{top:3%}
 @media(max-width:639px){
   #quest{max-width:32vw}
   #guide{left:41%;padding:.55em .42em}
   #stats>*{padding:.5em .55em}
   #prompt{left:46%;max-width:calc(92vw - 310px);padding:.4em .65em}
 }
}</style>`)+bundle+tail)
