const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 640, height: 360 },
      hasTouch: true,
      isMobile: true,
    });
    const js = require("esbuild").buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8") +
          "\n" +
          fs.readFileSync("android/bridge.js", "utf8") +
          `
window.checkInputs=()=>{
 window.sounds={};init();play();hud();
 pause();help();
 const sendCode=(code,repeat=false)=>window.dispatchEvent(new KeyboardEvent("keydown",{code,repeat,cancelable:true}));
 const chooseUse=()=>Array.from($("panel").querySelectorAll("button")).find(b=>b.textContent.startsWith("Interaction")).focus();
 chooseUse();sendCode("Enter");sendCode("Enter",true);
 if(remap!=="use"||cfg.keys.use)throw Error("Répétition capturée comme raccourci");
 sendCode("KeyV");
 if(cfg.keys.use!=="KeyV")throw Error("Interaction non réattribuée");
 if(document.activeElement.textContent!=="Interaction · V")throw Error("Focus après attribution");
 sendCode("KeyV");
 if(remap!=="use")throw Error("Interaction personnalisée ignorée dans les menus");
 sendCode("Escape");
 if(remap||cfg.keys.use!=="KeyV")throw Error("Annulation de commande");
 if(document.activeElement.textContent!=="Interaction · V")throw Error("Focus après annulation");
 sendCode("KeyV");window.berteBack();
 if(remap||document.activeElement.textContent!=="Interaction · V")throw Error("Retour Android pendant attribution");
 sendCode("KeyV");sendCode("KeyE");
 if(cfg.keys.use!=="KeyE")throw Error("Retour au raccourci initial");
 cfg.keys={};play();hud();
 const dt=1/30;
 const origin=P.clone();
 const send=(x,y,hatX,hatY)=>window.berteAxes([x,y,.19,0,hatX,hatY,0,0,0,0],17);
 send(.19,-.18,0,0);move(dt);
 if(dist(origin.x,origin.z)>0 || angle!==0)throw Error("Dérive");
 send(-.8,0,1,0);move(dt);
 if(P.x<=origin.x)throw Error("Priorité de la croix");
 send(-.8,.9,1,0);
 if(padAxis(0)!==1||padAxis(1)!==0)throw Error("Dérive perpendiculaire à la croix");
 send(0,0,0,0);window.berteKey(12,true,17);move(dt);
 if(P.z>=origin.z)throw Error("Croix verticale");
 window.berteKey(12,false,17);
 const diagonalStart=P.clone();
 window.berteKey(20,true,17);move(dt);window.berteKey(20,false,17);
 if(P.x<=diagonalStart.x||P.z>=diagonalStart.z||Math.abs(P.distanceTo(diagonalStart)-walkSpeed*dt)>1e-6)throw Error("Vitesse en diagonale");
 window.berteReset();
 if(mode!=="play")throw Error("Réinitialisation");
 hud();
 const view=$("view");
 view.setPointerCapture=stick.setPointerCapture=()=>{};
 stick.hasPointerCapture=()=>true;
 const rect=stick.getBoundingClientRect();
 const finger=(id,dx=0)=>({pointerId:id,clientX:rect.x+rect.width/2+dx,clientY:rect.y+rect.height/2});
 stick.onpointerdown(finger(1,1));
 if(axis[0]||axis[1])throw Error("Centre tactile");
 stick.onpointermove(finger(1,40));stick.onpointerdown(finger(2,-40));
 stick.onpointerup(finger(2));if(axis[0]!==1)throw Error("Second doigt");
 view.onpointerdown(finger(3));view.onpointermove(finger(3,20));
 if(angle===0||axis[0]!==1)throw Error("Déplacement et caméra");
 view.onpointercancel(finger(3));stick.onpointercancel(finger(1));
 if(drag||axis[0]||axis[1]||stickPointer!==null)throw Error("Annulation tactile");
 // Deux sauts dépensés. La demande anticipée dépend du contact, pas du nombre d’images.
 for(const hz of [20,30,60,90,120]){
   for(const [lead,source] of [[.11,"touch"],[.12,"pad"],[.121,"late"],[.09,"cancel"]]){
     const floorY=.05;
     P.set(0,floorY+4*lead+10.5*lead*lead,20);
     jumps=2;vy=-4;
     if(source==="touch")touchActions.jump.onpointerdown(finger(61));
     else {window.berteKey(0,true,17);window.berteKey(0,false,17)}
     if(jumps!==2||vy!==-4||!jumpBuffer)throw Error("Troisième saut en vol");
     if(source==="cancel"){pause();play()}
     for(let n=0;n<hz/5;n++)move(1/hz);
     const rebound=source==="touch"||source==="pad";
     const t=.2-lead;
     const expected=floorY+(rebound?8.6*t-10.5*t*t:0);
     if(jumpBuffer||jumps!==Number(rebound)||Math.abs(P.y-expected)>1e-6)
       throw Error("Saut anticipé "+[hz,lead,source,jumps,P.y,expected]);
   }
 }
 window.berteReset();P.copy(origin);jumps=vy=landing=0;hud();
 const originalRect=stick.getBoundingClientRect;
 for(const width of [74,84,102,115]){
   let reads=0;
   stick.getBoundingClientRect=()=>{reads++;return {x:rect.x+(rect.width-width)/2,y:rect.y+(rect.height-width)/2,width,height:width}};
   stick.onpointerdown(finger(22,width*.5));
   if(!sprinting||axis[0]!==1)throw Error("Bord "+width);
   stick.onpointermove(finger(22,width*.35));
   if(sprinting||axis[0]!==1)throw Error("Retour au pas "+width);
   stick.onpointermove(finger(22,1));
   if(axis[0]||sprinting)throw Error("Dérive "+width);
   for(let n=0;n<=100;n++){
     const distance=4+(width*.31-4)*n/100;
     const point=finger(22,distance*.6);point.clientY+=distance*.8;
     stick.onpointermove(point);
     if(Math.abs(Math.hypot(...axis)-n/100)>1e-6)throw Error("Départ progressif "+width+" "+n);
   }
   if(reads!==1)throw Error("Mesures répétées "+reads);
   stick.onpointermove(finger(22,width*.55));
   window.dispatchEvent(new Event("resize"));
   if(sprinting||axis[0]||axis[1]||$("nub").style.transform)throw Error("Course après rotation");
   stick.onpointermove(finger(22,10));
   if(axis[0]<=0||axis[0]>=1)throw Error("Reprise du stick après rotation");
   if(reads!==2)throw Error("Dimensions obsolètes");
   stick.onpointerup(finger(22));
 }
 stick.getBoundingClientRect=originalRect;
 const ox=P.x;
 angle=0;stick.onpointerdown(finger(11,61));move(dt);
 if(!sprinting||Math.abs(P.x-ox-9*dt)>.001)throw Error("Course au bord du joystick");
 stick.onpointermove(finger(11,51));if(!sprinting)throw Error("Rebond en course");
 stick.onpointermove(finger(11,40));if(sprinting)throw Error("Retour à la marche");
 stick.onpointermove(finger(11,70));stick.onpointercancel(finger(11));if(sprinting)throw Error("Course persistante");
 stick.onpointerdown(finger(4,40));view.onpointerdown(finger(5));pause();play();
 if(drag||axis[0]||stickPointer!==null)throw Error("Reprise tactile");
 const beforeDrag=angle;
 view.onpointerdown(finger(8));
 for(let i=1;i<=4;i++)view.onpointermove(finger(8,i));
 if(angle!==beforeDrag)throw Error("Caméra déplacée sous le seuil tactile");
 for(let i=5;i<=12;i++)view.onpointermove(finger(8,i));
 if(Math.abs(angle-beforeDrag+12*(cfg.speed+15)*.0001)>1e-8)throw Error("Rotation incomplète");
 view.onpointerup(finger(8,12));
 if(attack>0)throw Error("Frappe pendant un glissement lent");
 const startAngle=angle, startPitch=pitch;
 const rate=(cfg.speed+15)*.0001;
 view.onpointerdown(finger(10));view.onpointerup({...finger(10,50),clientY:finger(10).clientY+12});
 if(Math.abs(angle-startAngle+50*rate)>1e-8||Math.abs(pitch-startPitch-.048)>1e-8||attack)throw Error("Balayage rapide perdu");
 view.onpointerdown(finger(10));view.onpointermove(finger(10,-34));view.onpointerup(finger(10,-50));
 if(Math.abs(angle-startAngle)>1e-8||attack)throw Error("Fin du balayage incomplète");
 view.onpointerdown(finger(10));window.dispatchEvent(new Event("resize"));view.onpointerup(finger(10,-60));
 if(drag||Math.abs(angle-startAngle)>1e-8||attack)throw Error("Rotation parasite après redimensionnement");
 pitch=startPitch;
 // Une WebView peut livrer un aller-retour entier dans le même événement.
 const grouped=(...samples)=>({...finger(66),getCoalescedEvents:()=>samples.map(x=>finger(66,x))});
 view.onpointerdown(finger(66));view.onpointermove(grouped(21,0));view.onpointerup(finger(66));
 if(attack||Math.abs(angle-startAngle)>1e-8)throw Error("Frappe sur aller-retour groupé");
 drum={x:0,target:0};
 for(const dir of [-1,1]){
   drum.target=0;
   view.onpointerdown({...finger(66),pointerType:"touch"});
   view.onpointermove(grouped(dir*60,-dir*60,0));view.onpointerup(finger(66));
   if(drum.target!==dir)throw Error("Changement de piste groupé "+dir);
 }
 drum=null;
 view.onpointerdown(finger(9));view.onpointermove(finger(9,3));view.onpointerup(finger(9,3));
 if(attack<=0)throw Error("Frappe sans glissement");
 const standby=old;
 for(let i=0;i<120;i++)gamepad();
 if(old!==standby || old.length)throw Error("Tampon recréé sans manette");
 const device=controller(17);
 const snapshots=new Set();
 for(let i=0;i<240;i++){
   gamepad();
   snapshots.add(old);
   if(old===spareButtons || old===device.buttons)throw Error("Tampons partagés");
 }
 if(snapshots.size!==2)throw Error("Nombre de tampons manette "+snapshots.size);
 for(const invertTouch of [false,true])for(const invertStick of [false,true])
 for(const speed of [0,25,50,75,100]){
   cfg.invertTouch=invertTouch;cfg.invertStick=invertStick;
   cfg.speed=speed;
   angle=0;pitch=.5;
   view.onpointerdown({...finger(28),pointerType:"touch"});
   view.onpointerup({...finger(28,30),clientY:finger(28).clientY+30});
   const scale=(speed+15)/65;
   if(Math.abs(angle+.195*scale)>1e-7 || Math.abs(pitch-.5-(invertTouch?-1:1)*.12*scale)>1e-7)
     throw Error("Sensibilité de la diagonale tactile "+speed);
   for(const hz of [20,30,60,120]){
     angle=0;pitch=.5;
     device.axes[2]=device.axes[3]=.6;gamepad();
     for(let i=0;i<hz/10;i++)move(1/hz);
     const turn=.05*(1+speed*.04);
     if(Math.abs(angle+turn)>1e-7 || Math.abs(pitch-.5-(invertStick?-1:1)*turn/3)>1e-7)
       throw Error("Sensibilité de la diagonale manette "+[hz,speed]);
   }
 }
 cfg.invertTouch=cfg.invertStick=false;
 cfg.speed=50;angle=startAngle;pitch=startPitch;
 for(const sign of [-1,1])for(let n=0;n<=100;n++){
   const value=sign*(.2+.8*n/100);
   device.axes[2]=value;device.axes[3]=-value;gamepad();
   if(Math.abs(padAxis(2)-sign*n/100)>1e-8||Math.abs(padAxis(3)+sign*n/100)>1e-8)
     throw Error("Rotation au stick "+value);
 }
 device.axes[2]=device.axes[3]=0;
 for(let i=0;i<16;i++)for(let n=0;n<=110;n++){
   const a=i*Math.PI/8,edge=.2/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
   const r=edge+(1-edge)*n/100,expected=Math.min(1,n/100);
   device.axes[0]=r*Math.cos(a);device.axes[1]=r*Math.sin(a);
   if(Math.hypot(padAxis(0)-expected*Math.cos(a),padAxis(1)-expected*Math.sin(a))>1e-8)
     throw Error("Marche au stick "+[i,n]);
 }
 device.axes[0]=device.axes[1]=0;
 const chord=(...indexes)=>{for(const [i,b] of device.buttons.entries())b.pressed=indexes.includes(i);gamepad()};
 chord(3,9);
 if(mode!=="menu")throw Error("Carnet refermé par Menu au même instant");
 chord();play();
 attack=0;chord(6,7);chord();
 if(spell<=0||attack<=0)throw Error("Bouclier simultané");
 pause();
 chord(0,9);chord();
 if(mode!=="play")throw Error("Pause rouverte pendant la reprise");
 send(0,.85,0,0);chord(9);
 const opening=document.activeElement;
 chord();send(.63,.66,0,0);send(.69,.64,0,0);send(.62,.67,0,0);
 if(document.activeElement!==opening)throw Error("Sélection parasite à l’ouverture");
 send(0,0,0,0);play();
 const tap={...finger(99),pointerType:"touch"};
 attack=0;lastPad=true;
 view.onpointerdown(tap);view.onpointerup(tap);
 if(attack>0)throw Error("Frappe au retour tactile");
 lastPad=false;view.onpointerdown(tap);view.onpointerup(tap);
 if(attack<=0)throw Error("Frappe tactile suivante perdue");
 pause();send(0,.7,0,0);
 const first=document.activeElement;
 send(0,.57,0,0);send(0,.65,0,0);
 if(document.activeElement!==first)throw Error("Rebond du stick");
 send(0,0,0,0);send(0,.7,0,0);
 if(document.activeElement===first)throw Error("Deuxième mouvement ignoré");
 send(0,0,0,0);options();
 if(document.activeElement!==$("theme"))throw Error("Premier curseur inaccessible");
 cfg.theme=50;$("theme").value=50;
 chord(12,13);chord(12);chord();
 if(heldMenu||document.activeElement!==$("theme"))throw Error("Navigation opposée");
 chord(14,15);chord(15);chord();
 if(cfg.theme!==50||heldMenu)throw Error("Réglage opposé");
 chord(15);chord(14,15);chord(15);chord();
 if(cfg.theme!==55||heldMenu)throw Error("Maintien après conflit");
 cfg.theme=50;$("theme").value=50;
 send(.8,0,0,0);send(0,0,0,0);
 if(cfg.theme!==55)throw Error("Réglage horizontal au stick");
 send(.85,0,0,0);
 const deadline=heldMenu.next;
 repeatMenu(old,deadline-1);
 if(cfg.theme!==60)throw Error("Répétition trop tôt");
 repeatMenu(old,deadline);repeatMenu(old,deadline+115);
 if(cfg.theme!==70)throw Error("Maintien du curseur");
 $("ambient").focus();repeatMenu(old,deadline+230);
 if(heldMenu||cfg.ambient!==65||cfg.theme!==70)throw Error("Autre curseur modifié");
 send(0,0,0,0);send(-.85,0,0,0);send(0,0,0,0);
 if(heldMenu||cfg.ambient!==60)throw Error("Relâchement du curseur");
 help();
 const choices=[...$("panel").querySelectorAll("button")];
 send(0,.85,0,0);
 const firstRepeat=heldMenu.next;
 repeatMenu(old,firstRepeat-1);
 if(document.activeElement!==choices[1])throw Error("Défilement prématuré");
 for(let i=0;i<choices.length+2;i++)repeatMenu(old,firstRepeat+185*i);
 if(heldMenu||document.activeElement!==choices.at(-1))throw Error("Défilement cyclique");
 send(0,0,0,0);send(0,-.85,0,0);
 if(!heldMenu)throw Error("Défilement haut absent");
 options();
 if(heldMenu||document.activeElement!==$("theme"))throw Error("Maintien entre deux menus");
 send(0,0,0,0);
 // Les deux colonnes du carnet restent indépendantes au maintien.
 for(const count of [7,8]){
   panel("Carnet","",Array.from({length:count},(_,i)=>["Page "+i,()=>{throw Error("Activation au maintien")}]),play);
   $("panel").className="casebook expanded";
   const pages=[...$("panel").querySelectorAll("button")];
   pages[1].focus();
   send(0,.85,0,0);
   if(!heldMenu||document.activeElement!==pages[3])throw Error("Maintien du carnet absent");
   repeatMenu(old,heldMenu.next);
   if(document.activeElement!==pages[5])throw Error("Changement de colonne");
   repeatMenu(old,heldMenu.next);
   repeatMenu(old,heldMenu.next);
   if(heldMenu||document.activeElement!==pages.at(-1))throw Error("Fin du carnet dépassée");
   send(0,0,0,0);send(0,-.85,0,0);
   if(document.activeElement!==pages[5])throw Error("Retour depuis la ligne pleine");
   repeatMenu(old,heldMenu.next);
   $("panel").className="";
   repeatMenu(old,heldMenu.next);
   if(heldMenu||document.activeElement!==pages[3])throw Error("Grille modifiée au maintien");
   send(0,0,0,0);
 }
 s.stitches=3;
 openWorkshop(play);
 const models=[...$("panel").querySelectorAll("button")];
 const flick=x=>window.berteMenuAxes([x,0,0,0,0,0,0,0,0,0],17);
 flick(.8);flick(.45);flick(0);send(0,0,0,0);
 if(document.activeElement!==models[1])throw Error("Impulsion groupée manquée");
 flick(-.8);send(0,0,0,0);
 if(document.activeElement!==models[0])throw Error("Retour groupé manqué");
 for(const [key,expected] of [[15,1],[15,2],[15,0],[14,2],[13,4],[14,3],[12,0],[13,3],[15,4],[12,2]]){
   chord(key);chord();
   if(document.activeElement!==models[expected])throw Error("Navigation atelier "+key+" vers "+expected);
 }
 chord(0);chord();
 if(!sewing||!$("panel").textContent.includes("3/3"))throw Error("Relecture du modèle");
 chord(1);chord();
 if(mode!=="play"||s.stitches!==3)throw Error("Sortie de l’atelier");
 delete s.stitches;
 play();window.berteReset();
 P.set(0,.05,20);angle=2*pi-.6;pitch=1;
 window.berteKey(11,true,17);window.berteKey(11,false,17);
 for(let i=0;i<12;i++)move(dt);
 if(Math.abs(angle-2*pi)>.001||Math.abs(pitch-.38)>.001)throw Error("Recentrage R3 "+angle);
 angle=1;$("guide").click();move(dt);
 if(angle>=1||angle<.9)throw Error("Recentrage tactile progressif");
 window.berteAxes([0,0,.9,0,0,0,0,0,0,0],17);move(dt);
 if(cameraTurn)throw Error("Priorité du stick droit");
 window.berteReset();
 stageBoss=foes[1];$("boss").click();
 for(let i=0;i<12;i++)turnCamera(dt);
 if(Math.cos(angle-Math.atan2(P.x-stageBoss.x,P.z-stageBoss.z))<.9999)throw Error("Viser le gardien");
 for(const control of [$("guide"),$("boss")]){
   stageBoss=control.id==="boss"?foes[1]:null;hud();
   control.focus();control.click();
   if(document.activeElement!==control)throw Error("Focus clavier perdu "+control.id);
   control.dispatchEvent(new MouseEvent("click",{detail:1}));
   if(document.activeElement===control)throw Error("Focus persistant "+control.id);
 }
 stageBoss=null;
 $("guide").click();pause();play();if(cameraTurn)throw Error("Rotation après pause");
 const shoulder=(i)=>{window.berteKey(i,true,17);window.berteKey(i,false,17)};
 for(const hz of [20,30,60]){
   angle=0;pitch=.83;
   shoulder(4);turnCamera(1/hz);
   if(angle<=0||angle>.1)throw Error("Saut de caméra");
   shoulder(4);
   for(let i=0;i<hz;i++)turnCamera(1/hz);
   if(Math.abs(angle-pi/2)>1e-6||pitch!==.83)throw Error("Double appui L1");
   shoulder(5);
   for(let i=0;i<hz;i++)turnCamera(1/hz);
   if(Math.abs(angle-pi/4)>1e-6)throw Error("R1");
 }
 shoulder(5);window.berteAxes([0,0,.8,0,0,0,0,0,0,0],17);turnCamera(dt);
 if(cameraTurn)throw Error("Interruption au stick droit");
 window.berteReset();
 // À pas de loup, une image à 120 Hz parcourt moins d’un millimètre.
 for(const hz of [20,30,60,120]){
   P.set(0,.05,21);angle=0;stride=gait=0;dash=inv=0;
   send(.208,0,0,0);
   for(let i=0;i<hz;i++)move(1/hz);
   const distance=walkSpeed*.01;
   if(Math.abs(P.x-distance)>1e-6||Math.abs(stride-1.78*distance)>1e-6||
     gait<=0||gait>.1) throw Error("Petits pas "+[hz,P.x,stride,gait]);
   send(0,0,0,0);
 }
 // Une pression légère sur une diagonale garde la portée de l’esquive.
 for(const hz of [20,30,60,120])for(const startZ of [19,21]){
   P.set(0,.05,startZ);angle=0;dash=inv=0;
   send(.24,-.18,0,0);window.berteKey(1,true,17);window.berteKey(1,false,17);
   for(let i=0;i<hz/2;i++)move(1/hz);
   const length=16*.21+.29*walkSpeed/15;
   if(Math.abs(P.x-.8*length)>1e-6||Math.abs(P.z-Math.max(17.35,startZ-.6*length))>.006)throw Error("Esquive diagonale "+[hz,P.x,P.z,length,angle,dash,padAxis(0),padAxis(1),axis[0],axis[1],mode]);
   send(0,0,0,0);
 }
 window.berteReset();dash=inv=0;P.copy(origin);
 for(const side of [-1,1]){
   riding={t:.5,manual:false,arc:side*1.2};
   angle=.4;pitch=.51;
   const visible=railYaw();
   shoulder(side>0?4:5);
   if(!riding.manual || angle!==visible || Math.abs(pitch-.17)>1e-6)throw Error("Raccord de vue sur câble");
   for(let i=0;i<12;i++)turnCamera(dt);
   if(Math.abs(angle-visible-side*pi/4)>1e-6)throw Error("Tranche sur câble");
   riding=null;
 }
 window.berteReset();
 const chapter=s.step;s.step=3;readNotes();
 const atPage=n=>$("panel").textContent.includes("Indice "+n+" / 3");
 shoulder(5);if(!atPage(3))throw Error("Spoiler");
 shoulder(4);if(!atPage(2))throw Error("Indice précédent");
 shoulder(4);shoulder(4);if(!atPage(1))throw Error("Première page");
 shoulder(5);if(!atPage(2))throw Error("Indice suivant");
 menuBack();if(flipNote)throw Error("Raccourci actif hors du carnet");
 s.step=chapter;play();window.berteReset();
 const hit=touchActions.hit;
 const pointer=(type,id)=>hit.dispatchEvent(new PointerEvent(type,{pointerType:"touch",pointerId:id}));
 pointer("pointerdown",15);pointer("pointerup",22);if(held.finger!==15)throw Error("Frappe interrompue par un autre doigt");
 pointer("pointercancel",15);if(held.finger!=null)throw Error("Frappe non annulée");
 pointer("pointerdown",16);pause();play();if(held.finger!=null)throw Error("Frappe persistante après pause");
 pointer("pointerdown",27);
 window.dispatchEvent(new Event("resize"));
 if(held.finger!=null)throw Error("Frappe après rotation");
 pointer("pointerdown",31);stick.onpointerdown(finger(32,70));view.onpointerdown(finger(33));
 window.berteSleep();window.berteSleep();window.berteWake();window.berteWake();
 if(mode!=="menu"||sprinting||drag||stickPointer!==null||axis[0]||held.finger!=null)throw Error("Volet système : commandes persistantes");
 menuBack();
 if(mode!=="play")throw Error("Retour au jeu après perte de focus");
 pointer("pointerdown",17);
 stick.onpointerdown(finger(18,70));view.onpointerdown(finger(19));
 send(-1,0,0,0);
 if(!lastPad||sprinting||drag||stickPointer!==null||axis[0]||held.finger!=null)throw Error("Geste tactile encore actif après passage à la manette");
 if(padAxis(0)!==-1)throw Error("Stick gauche ignoré");
 window.dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch"}));
 gamepad();hud();
 if(padAxis(0)||lastPad||$("mobile").hidden)throw Error("Stick maintenu au retour tactile");
 send(-.7,0,0,0);
 if(lastPad||padAxis(0))throw Error("Reprise manette avant retour au centre");
 send(.15,0,0,0);send(.65,0,0,0);
 if(!lastPad||Math.abs(padAxis(0)-.5625)>1e-8)throw Error("Manette perdue après recentrage");
 window.dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch"}));
 window.berteKey(3,true,26);
 if(mode!=="menu"||!lastPad)throw Error("Première commande de la deuxième manette perdue");
 window.berteKey(3,false,26);play();
 window.berteReset();
 // Le stick maintenu en marche ne doit pas choisir un autre bouton de pause.
 const tilt=[0,1,0,0,0,0,0,.8,0,0];
 window.berteAxes(tilt,26);
 window.berteSleep();window.berteWake();
 const selection=document.activeElement;
 window.berteAxes(tilt,26);
 if(mode!=="menu"||document.activeElement!==selection||padAxis(1)||held.trigger)
   throw Error("Commande native rejouée au réveil");
 window.berteAxes(tilt.map(()=>0),26);
 window.berteKey(9,true,26);window.berteKey(9,false,26);
 if(mode!=="play")throw Error("Impossible de reprendre avec Menu");
 window.berteAxes(tilt,26);
 if(!held.trigger||padAxis(1)!==1)throw Error("Commande perdue après recentrage");
 window.berteReset();
 // Une manette visible via l’API Web peut déjà avoir A ou Menu enfoncé
 // quand la WebView se réveille, sans nouvel événement du pont Android.
 const fallback={axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
 Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[fallback]});
 for(const index of [0,9]){
   window.berteSleep();
   fallback.buttons[index].pressed=true;
   window.berteWake();gamepad();gamepad();
   if(mode!=="menu")throw Error("Reprise involontaire au réveil "+index);
   fallback.buttons[index].pressed=false;gamepad();
   fallback.buttons[index].pressed=true;gamepad();
   if(mode!=="play")throw Error("Nouvel appui perdu au réveil "+index);
   fallback.buttons[index].pressed=false;gamepad();
 }
 // Un clic du stick ou une gâchette sans fonction dans les réglages
 // ne doit pas absorber la direction reçue simultanément.
 pause();help();
 const menuItems=$("panel").querySelectorAll("button");
 for(const extra of [3,4,5,6,7,8,10,11]){
   menuItems[0].focus();
   fallback.buttons[extra].pressed=fallback.buttons[13].pressed=true;
   gamepad();gamepad();
   if(document.activeElement!==menuItems[1])throw Error("Direction perdue avec bouton "+extra);
   fallback.buttons[extra].pressed=fallback.buttons[13].pressed=false;
   gamepad();
 }
 menuItems[0].focus();
 fallback.buttons[13].pressed=fallback.buttons[15].pressed=true;
 gamepad();
 if(document.activeElement!==menuItems[1])throw Error("Deux déplacements pour une diagonale");
 fallback.buttons[13].pressed=fallback.buttons[15].pressed=false;
 gamepad();play();hud();
 fallback.index=0;
 const second={index:2,axes:[.8,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
 const devices=[fallback,null,second];
 Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>devices});
 gamepad();
 if(pad!==second||padAxis(0)<.74)throw Error("Manette Web active ignorée");
 fallback.axes[0]=-1;gamepad();
 if(pad!==second)throw Error("Conflit entre deux sticks");
 second.axes[0]=0;gamepad();
 if(pad!==fallback||padAxis(0)!==-1)throw Error("Relais ignoré");
 fallback.axes[0]=0;gamepad();
 function unplug(device){
   devices[device.index]=null;
   const event=new Event("gamepaddisconnected");
   Object.defineProperty(event,"gamepad",{value:device});
   window.dispatchEvent(event);
 }
 unplug(second);
 if(mode!=="play")throw Error("Pause sur débranchement secondaire");
 unplug(fallback);
 if(mode!=="menu"||lastPad||pad)throw Error("Débranchement actif sans pause");
 menuBack();gamepad();hud();
 if(mode!=="play"||$("mobile").hidden)throw Error("Tactile indisponible après déconnexion");
 // La liste peut changer une image avant l’événement. Une manette
 // secondaire avec A maintenu ne doit pas refermer la pause.
 for(const spare of [false,true]){
   devices[0]=fallback;fallback.axes[0]=.7;gamepad();
   if(!lastPad)throw Error("Manette non détectée");
   devices[0]=null;
   if(spare){devices[2]=second;second.buttons[0].pressed=true}
   gamepad();unplug(fallback);gamepad();
   if(mode!=="menu"||lastPad||pad)throw Error("Déconnexion tardive "+spare);
   second.buttons[0].pressed=false;gamepad();
   devices[2]=null;menuBack();gamepad();hud();
   if(mode!=="play"||$("mobile").hidden)throw Error("Retour tactile après perte");
 }
 // Perte de permission en jeu, puis récupération avec A toujours enfoncé.
 devices[0]=fallback;
 fallback.axes[0]=.8;
 gamepad();
 if(!lastPad)throw Error("Manette Web inactive avant refus");
 let reads=0;
 Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>{
   reads++;
   throw new DOMException("Refus","SecurityError");
 }});
 gamepad();
 if(mode!=="menu"||lastPad||pad)throw Error("Refus sans pause de sécurité");
 menuBack();
 for(let frame=0;frame<30;frame++)gamepad();
 hud();
 if(reads!==1||mode!=="play"||$("mobile").hidden)throw Error("Refus en boucle ou tactile masqué");
 window.berteAxes([.8,0,0,0,0,0,0,0,0,0],71);
 gamepad();
 if(!lastPad||padAxis(0)<=0)throw Error("Pont Android bloqué par permission Web");
 window.berteReset();
 if(mode==="menu")menuBack();
 fallback.axes[0]=0;
 fallback.buttons[0].pressed=true;
 Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>devices});
 webPadRetry=performance.now()-1;
 gamepad();gamepad();
 if(lastPad||pad)throw Error("Appui fantôme à la reprise de permission");
 fallback.buttons[0].pressed=false;
 gamepad();
 fallback.axes[0]=.9;
 gamepad();
 if(pad!==fallback||!lastPad)throw Error("Manette Web indisponible après autorisation");
 let pulses=0;
 for(const result of ["void","throw","reject","ok"]){
   pad.vibrationActuator={playEffect(type,options){
     if(type==="dual-rumble"&&options.duration===100)pulses++;
     if(result==="throw")throw Error("Pilote retiré");
     if(result==="reject")return Promise.reject(Error("Indisponible"));
     if(result==="ok")return Promise.resolve("complete");
   }};
   vibrate();
 }
 if(pulses!==4)throw Error("Impulsions manquantes");
 delete fallback.vibrationActuator;
 fallback.axes[0]=0;
 // La WebView peut exposer encore la manette retirée ou sa remplaçante.
 // Un appui déjà en cours ne doit ni fermer la pause ni déplacer le curseur.
 for (const heldButton of [0,1,13]) {
   window.berteAxes([.8,0,0,0,0,0,0,0,0,0],72);
   fallback.buttons[heldButton].pressed=true;
   window.berteReset(72);
   const previousFocus=document.activeElement;
   gamepad();gamepad();
   if(mode!=="menu"||lastPad||pad||document.activeElement!==previousFocus)
     throw Error("Appui Web transmis après retrait Android "+heldButton);
   fallback.buttons[heldButton].pressed=false;
   gamepad();
   fallback.buttons[1].pressed=true;
   gamepad();
   fallback.buttons[1].pressed=false;
   gamepad();
   if(mode!=="play")throw Error("Relais Web bloqué après relâchement");
 }
 unplug(fallback);
 if(mode==="menu")menuBack();
 delete navigator.getGamepads;
 window.berteReset();
 const originalState=s,originalStorage=storage;
 const enemy=foes[4];
 for(const action of ["bouton","axe","retrait","veille"]){
   const memory=new Map();
   storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
   loadGame(storage,loadReport);
   s={step:4,pos:[enemy.x,.05,enemy.z+3],coins:[],won:[]};
   place();play();combat(0);attack=.11;
   if(action==="axe"){
     window.berteAxes([0,0,0,0,0,0,0,.85,0,0],81);
     window.berteAxes(Array(10).fill(0),81);
   }else{
     window.berteKey(7,true,81);window.berteKey(7,false,81);
   }
   if(!held.nextHit||held.trigger)throw Error("Appui bref RT "+action);
   if(action==="retrait"){window.berteReset(81);menuBack()}
   if(action==="veille"){window.berteSleep();window.berteWake();menuBack()}
   for(let i=0;i<18;i++)move(1/30);
   const expected=enemy.max-Number(action==="bouton"||action==="axe");
   if(enemy.hp!==expected||held.nextHit)throw Error("Reprise RT "+[action,enemy.hp,expected]);
   window.berteReset();takeTouch();
 }
 s=originalState;storage=originalStorage;loadGame(storage,loadReport);place();play();
 storage=null;
 s.pos=[0,.05,20];
 riding={t:.45};P.y=3;
 pause();
 if(s.pos[1]!==.05 || !$("panel").querySelector("[role=alert]"))throw Error("Pause sur la tyrolienne");
 returnHome();
 if(!$("panel").innerText.includes("Quitter sans sauvegarder"))throw Error("Sortie sans avertissement");
 menuBack();riding=null;
 if(mode!=="play")throw Error("Reprise impossible");
 if($("pause").dataset.save!=="risk"||!$("saveNotice").textContent.includes("Progression"))
   throw Error("Risque de perte invisible");
 pause();
 const retry=[...$("panel").querySelectorAll("button")].find(b=>b.textContent.includes("Réessayer la sauvegarde"));
 if(!retry)throw Error("Nouvel essai manquant");
 const entries=new Map();
 storage={getItem:key=>entries.get(key),setItem:(key,value)=>entries.set(key,value)};
 retry.click();
 if($("pause").hasAttribute("data-save")||$("saveNotice").textContent)throw Error("Alerte de sauvegarde persistante");
 if($("panel").querySelector("[role=alert]")||!entries.has("berteSave"))throw Error("Sauvegarde non rétablie");
 play();P.set(0,.05,15.5);s.step=0;hud();interact();
 if(mode!=="talk"||JSON.parse(entries.get("berteSave")).pos[2]!==15.5)throw Error("Position avant dialogue");
 play();P.z=16;book();
 const afterBook=entries.get("berteSave");
 if(JSON.parse(afterBook).pos[2]!==16)throw Error("Position avant carnet");
 tripMap();menuBack();
 if(entries.get("berteSave")!==afterBook)throw Error("Sauvegarde réécrite dans le carnet");
 // Le point de contrôle doit réparer un réglage refusé, puis cesser de
 // réécrire le volume à chaque sauvegarde de position.
 play();
 const write=storage.setItem;
 storage.setItem=(k,v)=>{if(k==="berteBackup")throw Error("Quota");write(k,v)};
 P.z+=.1;saveCheckpoint();
 if($("pause").dataset.save!=="partial"||!$("pause").title.includes("secours"))
   throw Error("Échec de copie invisible");
 storage.setItem=write;saveCheckpoint();
 if($("pause").hasAttribute("data-save"))throw Error("Copie non confirmée");
 storage.setItem=(k,v)=>{if(k==="berteOptions")throw Error("Quota");write(k,v)};
 options();
 $("theme").value=27;$("theme").oninput();
 if(saveStatus.settings||!$("settingsNotice").textContent.includes("non enregistrés"))throw Error("Quota silencieux");
 play();saveCheckpoint();
 if(saveStatus.settings||!saveStatus.progress)throw Error("État de sauvegarde partielle");
 returnHome();
 if(!$("panel").textContent.includes("La partie est enregistrée")||saveStatus.settings)throw Error("Sortie avec réglages perdus");
 menuBack();
 entries.set("berteOptions",JSON.stringify({theme:12,ambient:41,keys:{jump:"KeyV"}}));
 storage.setItem=write;
 saveCheckpoint();
 if(readOptions(storage).ambient!==41||readOptions(storage).keys.jump!=="KeyV")throw Error("Réglages concurrents écrasés");
 if(!saveStatus.settings||readOptions(storage).theme!==27)throw Error("Réglage perdu après quota");
 entries.set("berteOptions",JSON.stringify({theme:64}));
 P.z=17;saveCheckpoint();
 if(readOptions(storage).theme!==64||loadGame(storage).pos[2]!==17)throw Error("Ancien volume rétabli");
 options();
 $("fx").value=19;$("fx").oninput();
 if(readOptions(storage).theme!==64||readOptions(storage).fx!==19)throw Error("La musique a changé avec les effets");
 // Les menus peuvent rester ouverts jusqu’à la fermeture de la WebView.
 storage.setItem=(k,v)=>{if(k==="berteOptions")throw Error("Quota");write(k,v)};
 $("fx").value=28;$("fx").oninput();
 storage.setItem=write;
 window.berteSleep();window.berteWake();
 if(readOptions(storage).fx!==28||$("settingsNotice").textContent.includes("non enregistrés"))
   throw Error("Réglages perdus en veille");
 play();P.z=18;
 storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
 pause();
 const retryPause=$("panel").querySelector("[data-save-retry]");
 retryPause.focus();
 s.pos[2]=9;
 storage.setItem=write;
 window.dispatchEvent(new Event("pagehide"));
 if(loadGame(storage).pos[2]!==18 || retryPause.isConnected || $("panel").querySelector("[role=alert]"))
   throw Error("Sauvegarde de pause non récupérée");
 if(document.activeElement.innerText!=="Reprendre")throw Error("Focus de reprise perdu");
 // Réparer deux gros plans sans quitter la scène ni réinitialiser la sélection.
 for(const hublot of [true,false]){
   play();s.step=hublot?3:12;
   P.set(hublot?-18:0,.05,hublot?2.6:20);hud();
   storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
   if(hublot)inspectPorthole(2,false,true);
   else {
     s.shells=[0,1,2];s.shellLine=0;
     listenToShell();menuBack();
   }
   const scene=hublot?portholeScene:reunionScene;
   const alert=$("panel").querySelector("[data-pending-progress]");
   if(!alert||saveStatus.progress)throw Error("Alerte absente "+hublot);
   const selected=$("panel").querySelector("button");selected.focus();
   scene.width=innerWidth;
   storage.setItem=write;
   window.berteSleep();window.berteWake();
   const restored=loadGame(storage);
   if(!saveStatus.progress||alert.isConnected||scene.width!==0||document.activeElement!==selected)
     throw Error("Réparation et recadrage du gros plan "+hublot);
   if(hublot){
     if(!restored.coldWash||!restored.examinedPocket||restored.pocket!==2)throw Error("Étiquette perdue");
     menuBack();
   }else{
     if(restored.shellLine!==1)throw Error("Écoute perdue");
     menuBack();menuBack();menuBack();
   }
 }
 // Les visées sont regroupées en veille. Un quota ne doit pas perdre le coup.
 play();s.step=12;s.side=true;P.set(0,.05,1.65);hud();saveCheckpoint();
 playPairs();$("panel").querySelector("button").click();
 const firstFlip=entries.get("berteSave");
 menuKey(15);menuKey(15);menuKey(12);
 if(entries.get("berteSave")!==firstFlip||pairRound.column!==2||pairRound.highlight)
   throw Error("Sélection de carte enregistrée prématurément");
 storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
 window.berteSleep();
 if(saveStatus.progress||!$("panel").innerText.includes("Non enregistré"))
   throw Error("Curseur des paires perdu sans avertissement");
 storage.setItem=write;window.berteWake();
 const expectedFlip=JSON.parse(firstFlip);expectedFlip.pairs.column=2;
 if(JSON.stringify(expectedFlip)!==entries.get("berteSave"))
   throw Error("La sélection a modifié la partie de paires");
 menuKey(13);menuBack();
 if(s.pairs)throw Error("Partie non abandonnée");
 // Le choix validé en panne reste distinct de la couleur seulement essayée.
 play();s.step=12;s.side=true;s.costume=0;P.set(0,.05,1.65);hud();
 saveCheckpoint();tryOutfit();flipNote(1);
 storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
 $("panel").querySelectorAll("button")[2].click();
 if(saveStatus.progress||!$("panel").innerText.includes("Non enregistré"))throw Error("Panne d’essayage invisible");
 flipNote(1);
 storage.setItem=write;
 window.berteSleep();window.berteWake();
 if(loadGame(storage).costume!==1||!$("panel").innerText.includes("Essai · Lavande"))
   throw Error("La prévisualisation a remplacé la tenue validée");
 // Les deux commissions de Timi restent indépendantes, même en cas de panne.
 play();s.step=4;s.timi=s.coldWash=s.followTimi=true;s.apology="message";
 P.set(-13.6,.05,4.3);hud();
 askTimi();
 const sorry=$("panel").querySelectorAll("button")[1];
 if(sorry.innerText!=="Elle est désolée.")throw Error("Excuses masquées");
 sorry.click();
 if(loadGame(storage).teddyPart!=="forgive")throw Error("Excuses non mémorisées");
 menuBack();
 if(!s.followTimi||s.apology!=="delivered")throw Error("Guidage de l’étiquette perdu");
 storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
 teddyVisit("cold");menuBack();
 const notice=$("panel").querySelector("[data-pending-progress]");
 if(!notice||saveStatus.progress)throw Error("Alerte de Nounours absente");
 storage.setItem=write;teddyStudio.width=innerWidth;
 window.berteSleep();window.berteWake();
 if(loadGame(storage).teddyPart!=="thanks"||notice.isConnected||teddyStudio.width!==0)
   throw Error("Dernière réplique de Nounours perdue");
 menuBack();
 if(!loadGame(storage).teddy||!timi.badge.visible||s.followTimi)throw Error("Flocon perdu");
 // Inverser les deux commissions ne doit pas faire disparaître les excuses.
 s.apology="message";s.followTimi=true;delete s.teddy;
 askTimi();menuKey(0);
 $("panel").querySelectorAll("button")[1].click();
 menuBack();menuBack();
 if(!s.teddy||!s.followTimi||objective()!==timiRoute)throw Error("Guidage des excuses perdu");
 askTimi();menuKey(0);menuBack();
 if(s.apology!=="delivered"||s.followTimi)throw Error("Excuses après flocon");
 // Une réplique sauvegardée pendant une panne ne doit pas être perdue
 // si Android ferme ensuite la WebView pendant la conversation.
 play();s.step=6;P.set(0,.05,-15.5);hud();
 storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
 interact();
 if(mode!=="talk"||saveStatus.progress)throw Error("Panne de dialogue non reproduite");
 // Modifier une donnée imbriquée après l’échec ne doit pas modifier la copie en attente.
 const checkpointZ=s.pos[2];
 s.pos[2]=10;
 storage.setItem=write;
 window.berteSleep();
 if(loadGame(storage).pos[2]!==checkpointZ||s.pos[2]!==10)throw Error("Instantané partagé");
 s.pos[2]=checkpointZ;
 if(!saveStatus.progress||loadGame(storage).broadcast!=="question")throw Error("Direct perdu en veille");
 window.berteWake();
 storage.setItem=(k,v)=>{if(k==="berteBackup")throw Error("Quota");write(k,v)};
 broadcast("kitten");
 if(!loadReport.pendingBackup)throw Error("Copie en attente absente");
 storage.setItem=write;
 window.dispatchEvent(new Event("pagehide"));
 if(loadReport.pendingBackup||JSON.parse(entries.get("berteBackup")).broadcast!=="question")
   throw Error("Copie du direct non réparée");
 storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
 broadcast("suitcase");
 storage.setItem=write;
 entries.set("berteSave",JSON.stringify({step:10,gift:"chemise"}));
 window.berteSleep();window.berteWake();
 if(loadGame(storage).step!==10||!saveStatus.conflict)throw Error("Autre partie remplacée en veille");
 return true;

}`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    await p.setContent(
      fs.readFileSync("template.html", "utf8").replace(/FILE\(.*?\)/g, ""),
    );
    await p.addScriptTag({ content: js });
    const result = await p.evaluate(() => window.checkInputs());
    console.log(result);
    assert.equal(result, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
