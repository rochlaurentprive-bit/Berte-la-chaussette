const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const web = fs.readFileSync("Berte.html", "utf8");
    const js = require("esbuild").buildSync({
      stdin: {
        contents:
          fs.readFileSync("game.js", "utf8") +
          `
import {cues} from "./audio-mix.mjs";
window.pickupAudio=(side,complete)=>renderStereo(shellCue({x:0,z:0},{x:side*2,z:0},0,complete));
window.hopAudio=(i,voice)=>renderStereo(hopCue(i,voice));
window.cartAudio=t=>renderStereo(cartCue(t-.02,t));
window.cableAudio=side=>Promise.all([
 renderStereo(["slide",0,.74,side*.544]),
 renderStereo(["descent",side*.576,.42,0]),
]);
async function renderStereo([name,pan,level,endPan]){
 const end=Math.floor(48000*cues[name][2]/cues[name][3]);
 const ctx=new OfflineAudioContext(2,Math.max(48000,end+1),48000);
 playCue(ctx,buf,ctx.destination,null,name,pan,level*100/65,1,endPan);
 const audio=await ctx.startRendering();
 const [l,r]=[0,1].map(c=>audio.getChannelData(c));
 const balance=(a,b)=>{
   let left=0,right=0;
   for(let j=a;j<b;j++){left+=l[j]**2;right+=r[j]**2}
   return (right-left)/(right+left);
 };
 return [balance(0,end*.25),balance(Math.floor(end*.75),end),
   Math.max(...[l,r].map(ch=>ch.reduce((max,x)=>Math.max(max,Math.abs(x)),0))),
   l.reduce((energy,x,i)=>energy+x*x+r[i]*r[i],0)];
};
window.matchedCards=async(cards)=>{
 const ctx=new OfflineAudioContext(2,24000,48000);
 const [name,pan,volume,endPan]=pairCue([0,1,2,2,1,0],cards);
 playCue(ctx,buf,ctx.destination,null,name,pan,volume,1,endPan);
 const audio=await ctx.startRendering();
 const energy=(c,a,b)=>audio.getChannelData(c).slice(a,b).reduce((n,x)=>n+x*x,0);
 return [energy(0,0,8400)-energy(1,0,8400),energy(0,13000,21400)-energy(1,13000,21400)];
};
window.crossing=async(direction)=>{
 const ctx=new OfflineAudioContext(2,12000,48000);
 playCue(ctx,buf,ctx.destination,null,"flyby",-direction,1,1,direction);
 const audio=await ctx.startRendering();
 const energy=(channel,a,b)=>audio.getChannelData(channel).slice(a,b).reduce((n,x)=>n+x*x,0);
 return [energy(0,0,3200)-energy(1,0,3200),energy(0,6400,9400)-energy(1,6400,9400)];
};
// Superposer le tintement et les deux souffles au niveau maximal des effets.
window.renderDeflection=async(side)=>{
 const ctx=new OfflineAudioContext(2,24000,48000);
 const gain=100/65;
 playCue(ctx,buf,ctx.destination,null,"ring",0,.58*gain);
 playCue(ctx,buf,ctx.destination,null,"curlLow",-.45*side,.18*gain,1,0);
 playCue(ctx,buf,ctx.destination,null,"curlHigh",.45*side,.18*gain,1,0);
 const audio=await ctx.startRendering();
 return Math.max(...[0,1].map(channel=>audio.getChannelData(channel)
   .reduce((peak,x)=>Math.max(peak,Math.abs(x)),0)));
};
// Choc au bord de l’arène pendant le souffle de l’élan, volume maximal.
window.renderDash=async(side)=>{
 const ctx=new OfflineAudioContext(2,48000,48000);
 const [name,pan,gain]=arenaImpact(0,1,-side*Math.PI/2,0);
 playCue(ctx,buf,ctx.destination,null,"swish",0,100/65);
 playCue(ctx,buf,ctx.destination,null,name,pan,gain*100/65);
 const audio=await ctx.startRendering();
 const peaks=[0,1].map(c=>audio.getChannelData(c).reduce((v,x)=>Math.max(v,Math.abs(x)),0));
 const energy=[0,1].map(c=>audio.getChannelData(c).slice(16000).reduce((v,x)=>v+x*x,0));
 return [Math.max(...peaks),energy[1]-energy[0]];
};
window.renderCues=async()=>{
 const stats={};
 for(const [name,[track,start,length,rate]] of Object.entries(cues)){
   const ctx=new OfflineAudioContext(2,96000,48000);
   if(playCue(ctx,buf,ctx.destination,null,name,0,0))throw Error("Effet muet encore actif");
   playCue(ctx,buf,ctx.destination,null,name,-.75,1);
   const audio=await ctx.startRendering();
   const left=audio.getChannelData(0),right=audio.getChannelData(1);
   const end=Math.ceil(length/rate*48000);
   let onset=-1,peak=0,pan=0,tail=0;
   for(let i=0;i<left.length;i++){
     const l=Math.abs(left[i]),r=Math.abs(right[i]);
     pan+=l-r;
     if(onset<0 && l>.001)onset=i/48;
     peak=Math.max(peak,l,r);
     if(i>=end+1)tail=Math.max(tail,l,r);
   }
   stats[name]={onset,peak,pan,tail};
 }
 return stats;
}
window.audioCheck=()=>{
 audioStart()
 window.musicTarget=()=>tracks.theme.last;
 window.testSpeech=()=>narrator.read("José","Bonjour",60);
 window.ready=()=>Object.keys(buf).length===9
 window.setScene=(step,spin,combat,talk,live=false,card=false)=>{
   viewingCard=card;
   onAir=live;
   s.step=step;P=new V(-14,0,-3.3);mode=talk?"talk":"menu";drum=spin;stageBoss=combat;mix()
 }
 let cardMusic,cardWaves;
 window.turnCard=back=>{
   if(back) {
     cardMusic=tracks.island.source;
     cardWaves=tracks.wave.source;
   }
   postcardSet=back?{sheet:{visible:true}}:null;
   mix();
 };
 window.cardContinuous=()=>!!cardMusic && !!cardWaves &&
   tracks.island.source===cardMusic && tracks.wave.source===cardWaves;
 window.proofShot=(active,index)=>{
   watchingProof=active;
   proofScene=active?{manual:true,index}:null;
   mix();
 };
 window.twinShot=part=>{reunionPart=part;mix()};
 let seaSource,themeSource;
 window.flyOver=(orbit,seconds)=>{
   watchingFlight=orbit!==null;
   flightOrbit=orbit??0;
   departureTime=time-seconds;
   if(seconds===0){
     seaSource=tracks.wave.source;
     themeSource=tracks.island.source;
   }
   mix();
 };
 window.sameFlight=()=>!!seaSource&&!!themeSource&&tracks.wave.source===seaSource&&tracks.island.source===themeSource;
 let callLoop;
 window.callShot=part=>{
   if(part==="lagoon") callLoop=tracks.wave.source;
   phoneScene=part;
   mix();
 };
 window.sameSea=()=>!!callLoop && tracks.wave.source===callLoop;
 window.playMessage=active=>{voicemail=active;mix()};
 window.detailMix=active=>{comparingThread=active;mix()};
 let liveMotor;
 window.reportMix=part=>{
   if(part==="signoff")liveMotor=tracks.wash.source;
   interviewing=!!part;
   s.enquiry=part;
   mix();
 };
 window.motorHeld=()=>!!liveMotor && tracks.wash.source===liveMotor;
 window.motorPan=()=>washerPan.pan.value;
 window.gardenAt=(x,z)=>{P.set(x,0,z);mix()};
 window.roomLevel=()=>wet.gain.value;
 window.treble=()=>washerFilter.gain.value;
 window.faceWasher=front=>{angle=front?Math.PI/2:-Math.PI/2;mix()};
 window.lookAtBeach=yaw=>{angle=yaw;P.set(23,0,0);mix()};
 window.turnShell=yaw=>{
   inspectingShell=yaw!=null;
   shellGallery=inspectingShell?{yaw}:null;
   mix();
 };
 window.seaColour=()=>{
   const gain=new Float32Array(2);
   shoreFilter.getFrequencyResponse(new Float32Array([250,8000]),gain,new Float32Array(2));
   return Array.from(gain);
 };
 window.shorePosition=()=>shorePan.pan.value;
 window.announceLane=active=>{mode="play";stageBoss=null;drum={t:1,quietFor:active?0.38:0};mix()};
 // Le test sonore ne construit pas la scène WebGL de la démonstration.
 drawLesson=()=>{};
 let musicSource;
 window.lessonMix=active=>{
   if(active) musicSource=tracks.battle.source;
   lesson=active?{}:null;
   mix();
 };
 window.sameBattleSource=()=>!!musicSource && tracks.battle.source===musicSource;
 window.healing=active=>{healCueActive=active;mix()};
 window.warn=active=>{mode="play";pendingVolley=active?{}:null;mix()};
 window.inspectAudio=()=>Object.fromEntries(Object.entries(tracks).map(([k,g])=>[k,{running:!!g.source,level:g.gain.value,offset:g.offset||0,seam:g.startAt||0}]))
}
`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    const body =
      web.slice(0, web.indexOf("};", web.indexOf("const sounds=")) + 2) +
      js +
      "</script></body></html>";
    await p.route("https://appassets.androidplatform.net/index.html", (r) =>
      r.fulfill({ contentType: "text/html", body }),
    );
    await p.addInitScript(() => {
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: class {},
      });
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => [{ localService: true, lang: "fr-FR" }],
          speak: (u) => {
            window.currentLine = u;
            window.atStart = window.musicTarget();
          },
          cancel: () => {},
        },
      });
    });
    await p.goto("https://appassets.androidplatform.net/index.html");
    await p.evaluate(() => window.audioCheck());
    await p.waitForFunction(() => window.ready());
    let balance=-1, lastEnergy=0;
    for (let i=0;i<3;i++) {
      const [pan,,peak,energy]=await p.evaluate(i=>hopAudio(i,false),i);
      const [,,quiet]=await p.evaluate(i=>hopAudio(i,true),i);
      console.log("Cloche-pied à 48 kHz",i,pan,peak,quiet,energy);
      assert.ok(pan>balance && energy>lastEnergy && peak<1);
      assert.ok(Math.abs(quiet/peak-.5)<.01);
      balance=pan;
      lastEnergy=energy;
    }
    assert.ok(Math.abs(balance)<.1);
    for(const instant of [.36,1.02]){
      const [a,b,peak]=await p.evaluate(t=>window.cartAudio(t),instant);
      console.log("Caddie à 48 kHz",instant,a,b,peak);
      assert.ok(peak>.001 && peak<1 && a>0 && (instant!==.36 || a>b),"Geste du caddie");
    }
    for (const direction of [-1, 1]) {
      const [up,down]=await p.evaluate(side=>window.cableAudio(side),direction);
      console.log("Tyrolienne à 48 kHz",direction,up,down);
      assert.ok((up[1]-up[0])*direction>.25 && (down[0]-down[1])*direction>.25,
        "Déplacement stéréo du chariot");
      assert.ok([up,down].every(([, , peak])=>peak>.001 && peak<1),"Niveau du chariot");
      for(const done of [false,true]){
        const [a,b,peak]=await p.evaluate(([side,last])=>window.pickupAudio(side,last),[direction,done]);
        assert.ok(a*direction>.65 && Math.abs(b)<.34 && peak>.01 && peak<1,
          "Retour du coquillage vers le centre "+[direction,done,a,b,peak]);
      }
      const [impact,balance]=await p.evaluate(d=>window.renderDash(d),direction);
      console.log("Élan et impact à 48 kHz",impact,balance);
      assert.ok(impact>.01 && impact<1 && balance*direction>0,"Impact saturé ou inversé");
      const peak = await p.evaluate(d => window.renderDeflection(d), direction);
      console.log("Crête de la parade à 48 kHz", peak);
      assert.ok(peak > .01 && peak < 1, "Saturation de la parade " + peak);
      const [first,last] = await p.evaluate(
        d=>window.matchedCards(d>0?[0,5]:[5,0]),direction);
      assert.ok(first*direction>0 && last*direction<0,"Paire stéréo "+[direction,first,last]);
      const [entry, exit] = await p.evaluate(d => window.crossing(d), direction);
      assert.ok(entry * direction > 0 && exit * direction < 0, "Trajet stéréo " + [direction, entry, exit]);
    }
    const effects = await p.evaluate(() => window.renderCues());
    for (const [name, { onset, peak, pan, tail }] of Object.entries(effects)) {
      assert.ok(onset >= 0 && onset < 120, name + " retard " + onset);
      assert.ok(peak > 0.005 && peak < 1, name + " crête " + peak);
      assert.ok(pan > 0 && tail === 0, name + " panoramique ou fin");
    }
    assert.ok(effects.left.onset < 25 && effects.right.onset < 25);
    console.log("Début des pas en ms", effects.left.onset, effects.right.onset);
    await p.evaluate(() => setScene(1, false, false, false));
    await p.waitForFunction(() => inspectAudio().wash.level > 0.15);
    const initial = await p.evaluate(() => inspectAudio());
    assert.equal(initial.theme.running, true);
    await p.evaluate(() => testSpeech());
    assert.ok(
      Math.abs((await p.evaluate(() => atStart)) - (0.25 * 62) / 125) < 1e-6,
    );
    await p.waitForFunction(() => inspectAudio().theme.level < 0.14);
    await p.evaluate(() => currentLine.onend());
    await p.waitForFunction(() => inspectAudio().theme.level > 0.3);
    assert.equal(initial.battle.running, false);
    assert.ok(initial.wave.seam > 0.4 && initial.wash.seam > 0.4);
    await p.evaluate(() => gardenAt(18,-16));
    await p.waitForFunction(() => roomLevel()<.074 && roomLevel()>.068);
    await p.evaluate(() => gardenAt(9,-16));
    await p.waitForFunction(() => Math.abs(roomLevel()-.1075)<.003);
    await p.evaluate(() => setScene(2, false, false, true));
    await p.waitForFunction(() => roomLevel()>.141);
    await p.evaluate(() => faceWasher(false));
    await p.waitForFunction(() => treble() < -5.8 && treble() >= -6.01);
    await p.evaluate(() => faceWasher(true));
    await p.waitForFunction(() => treble() > -0.2);
    await p.evaluate(() => detailMix(true));
    await p.waitForFunction(() => treble() < -13 && inspectAudio().wash.level < 0.12);
    assert.ok(await p.evaluate(() => inspectAudio().theme.level > 0.22));
    await p.evaluate(() => detailMix(false));
    await p.waitForFunction(() => treble() > -0.5 && inspectAudio().wash.level > 0.3);
    await p.evaluate(() => {setScene(3,false,false,true);reportMix("signoff")});
    await p.waitForFunction(() => treble() < -7.8 && Math.abs(motorPan()+.14)<.01 &&
      inspectAudio().wash.level < .18 && roomLevel()<.1);
    assert.ok(await p.evaluate(() => motorHeld()));
    await p.evaluate(() => reportMix("retort"));
    await p.waitForFunction(() => treble() < -11.8 && Math.abs(motorPan()+.28)<.01 &&
      inspectAudio().wash.level < .12);
    assert.ok(await p.evaluate(() => motorHeld() && inspectAudio().theme.running));
    await p.evaluate(() => reportMix(null));
    await p.evaluate(() => setScene(4, false, true, false));
    await p.waitForFunction(
      () => !inspectAudio().theme.running && inspectAudio().battle.level > 0.15,
    );
    await p.evaluate(()=>lessonMix(true));
    await p.waitForFunction(()=>{
      const {battle,wash}=inspectAudio();
      return battle.level>.12 && battle.level<.15 && !wash.running;
    });
    await p.evaluate(()=>setScene(4,false,false,false));
    assert.ok(await p.evaluate(()=>inspectAudio().battle.running && !inspectAudio().theme.running));
    await p.evaluate(()=>{setScene(4,false,true,false);lessonMix(false)});
    await p.waitForFunction(()=>inspectAudio().battle.level>.20 && inspectAudio().wash.running);
    assert.ok(await p.evaluate(()=>sameBattleSource()));
    await p.evaluate(() => warn(false));
    await p.waitForFunction(() => inspectAudio().battle.level > 0.33);
    await p.evaluate(() => warn(true));
    await p.waitForFunction(() => {
      const { battle, wash } = inspectAudio();
      return battle.level < 0.27 && battle.level > 0.24 && wash.level < 0.42;
    });
    await p.evaluate(() => warn(false));
    await p.waitForFunction(
      () =>
        inspectAudio().battle.level > 0.33 && inspectAudio().wash.level > 0.68,
    );
    await p.evaluate(() => healing(true));
    await p.waitForFunction(()=>inspectAudio().battle.level<.27 && inspectAudio().wash.level<.42);
    await p.evaluate(() => healing(false));
    await p.waitForFunction(()=>inspectAudio().battle.level>.33 && inspectAudio().wash.level>.68);
    assert.ok(await p.evaluate(()=>sameBattleSource()));
    await p.evaluate(() => announceLane(true));
    await p.waitForFunction(
      () =>
        inspectAudio().battle.level < 0.24 && inspectAudio().wash.level < 0.44,
    );
    await p.evaluate(() => announceLane(false));
    await p.waitForFunction(
      () =>
        inspectAudio().battle.level > 0.33 && inspectAudio().wash.level > 0.65,
    );
    await p.evaluate(() => setScene(9, false, false, false));
    await p.waitForFunction(
      () => !inspectAudio().battle.running && inspectAudio().wave.level > 0.1,
    );
    await p.evaluate(() => lookAtBeach(0));
    await p.waitForFunction(() => shorePosition() > 0.38);
    await p.evaluate(() => lookAtBeach(Math.PI));
    await p.waitForFunction(() => shorePosition() < -0.38);
    await p.evaluate(()=>{setScene(10,false,false,true);flyOver(0,0)});
    await p.waitForFunction(()=>shorePosition()>.26&&seaColour()[1]>.98);
    await p.evaluate(()=>flyOver(-1,1));
    await p.waitForFunction(()=>Math.abs(shorePosition())<.04);
    await p.evaluate(()=>flyOver(1,9));
    await p.waitForFunction(()=>seaColour()[1]<.5&&Math.abs(shorePosition())<.01);
    assert.ok(await p.evaluate(()=>sameFlight()));
    await p.evaluate(()=>flyOver(null,9));
    await p.waitForFunction(()=>seaColour()[1]>.98);
    await p.evaluate(() => setScene(12, false, false, false));
    await p.waitForFunction(() => inspectAudio().theme.level > 0.2);

    const final = await p.evaluate(() => inspectAudio());
    assert.ok(final.theme.offset > 0);
    await p.evaluate(() => {
      setScene(12, false, false, true);
      playMessage(true);
    });
    await p.waitForFunction(() => {
      const t=inspectAudio();
      const [low,high]=seaColour();
      return t.wave.level>.2 && t.theme.level>.15 && !t.island.running && low>.94 && high<.32;
    });
    await p.evaluate(() => {
      playMessage(false);
      setScene(9,false,false,true);
      callShot("receiver");
    });
    await p.waitForFunction(()=>shorePosition()<-.3 && seaColour()[1]<.32 && inspectAudio().wave.level>.1);
    await p.evaluate(()=>callShot("lagoon"));
    await p.waitForFunction(()=>Math.abs(shorePosition())<.03 && seaColour()[1]>.98 && inspectAudio().island.level>.15);
    await p.evaluate(()=>callShot("reply"));
    await p.waitForFunction(()=>shorePosition()<-.3 && seaColour()[1]<.32 && inspectAudio().theme.level>.15);
    assert.ok(await p.evaluate(()=>sameSea()));
    await p.evaluate(()=>callShot("closet"));
    await p.waitForFunction(() => !inspectAudio().wave.running);
    await p.evaluate(() => {
      callShot(null);
      setScene(9,false,false,true);
      proofShot(true,0);
    });
    await p.waitForFunction(() => {
      const t=inspectAudio();
      return t.wash.level>.18 && !t.wave.running && !t.island.running && treble() < -4;
    });
    await p.evaluate(() => proofShot(true,2));
    await p.waitForFunction(() => treble() < -13 && inspectAudio().wash.level < .09);
    await p.evaluate(() => proofShot(false));
    await p.waitForFunction(() => !inspectAudio().wash.running && inspectAudio().wave.level>.3);
    await p.evaluate(() => setScene(12,false,false,true));
    await p.evaluate(() => twinShot("micheline"));
    await p.waitForFunction(() => {
      const t=inspectAudio();
      return t.island.level>.15 && !t.wash.running && !t.theme.running && !t.wave.running;
    });
    await p.evaluate(() => twinShot("berte"));
    await p.waitForFunction(() => inspectAudio().wave.level>.1);
    await p.evaluate(() => twinShot(null));
    await p.waitForFunction(() => !inspectAudio().wave.running && inspectAudio().wash.level>.1);
    await p.evaluate(() => setScene(12, false, false, true, true));
    await p.waitForFunction(() => !inspectAudio().wash.running);
    assert.equal(await p.evaluate(() => inspectAudio().theme.running), true);
    await p.evaluate(() => setScene(12, false, false, false));
    await p.waitForFunction(() => inspectAudio().wash.level > 0.15);
    await p.evaluate(() => setScene(12, false, false, true, false, true));
    await p.waitForFunction(() => {
      const t = inspectAudio();
      return (
        !t.wash.running &&
        !t.theme.running &&
        t.wave.level > 0.1 &&
        t.island.level > 0.1
      );
    });
    await p.evaluate(()=>turnCard(true));
    await p.waitForFunction(()=>seaColour()[1]<.55 && seaColour()[0]>.94);
    assert.ok(await p.evaluate(()=>cardContinuous()));
    await p.evaluate(()=>turnCard(false));
    await p.waitForFunction(()=>seaColour().every(gain=>Math.abs(gain-1)<.01));
    assert.ok(await p.evaluate(()=>cardContinuous()));
    await p.evaluate(() => setScene(12, false, false, false));
    await p.waitForFunction(() => {
      const t = inspectAudio();
      return (
        !t.island.running &&
        !t.wave.running &&
        t.theme.running &&
        t.wash.running
      );
    });
    await p.evaluate(()=>{setScene(12,false,false,true);turnShell(Math.PI/2)});
    await p.waitForFunction(()=>shorePosition()>.29 && inspectAudio().wave.level>.1);
    await p.evaluate(()=>turnShell(-Math.PI/2));
    await p.waitForFunction(()=>shorePosition()<-.29);
    await p.evaluate(()=>turnShell(Math.PI));
    await p.waitForFunction(()=>seaColour()[1]<.46 && Math.abs(shorePosition())<.04);
    await p.evaluate(()=>turnShell(0));
    await p.waitForFunction(()=>seaColour().every(gain=>Math.abs(gain-1)<.01));
    await p.evaluate(()=>turnShell(null));
    await p.waitForFunction(()=>!inspectAudio().wave.running && inspectAudio().theme.running);
    assert.deepEqual(errors, []);
    console.log("9 fichiers décodés, transitions et reprise audio validées");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
