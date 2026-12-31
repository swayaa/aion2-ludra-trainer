import {ringWarning} from './ring-cue.js';
import {wallCue} from './walls.js';
import {wallEnd,orbAt} from '/core/zikel.js';
const stageName=id=>['','Bingo I','Bingo II','Zikel','HM-Orbs'][id];
import {normalProfile,validateProfile,labelOf,positionOf,tileAt,TICK,orbFor} from '/core/model.js';
import {recordFrame,playbackStep} from '/core/replay.js';
import {draw} from './render.js';
import {setupInput} from './input.js';
const $=selector=>document.querySelector(selector);
const put=(selector,value)=>{const el=$(selector),text=String(value);if(el.textContent!==text)el.textContent=text;};
const names={walls:'Laserwände',countdown:'Countdown',search:'Suchphase',found:'Fund',transfer:'Wechsel',orbs:'Orb-Phase',judgement:'Abschlussprüfung',intermission:'Nächster Abschnitt',result:'Auswertung',aborted:'Abbruch'};
const modes={guided:'Geführt',practice:'Üben',exam:'Prüfung',free:'Frei'};
const errorNames={blue:'Sprung verpasst',block:'Block fehlt',storm:'Wirbel getroffen',early_lane:'Blitztreffer',outside:'Bahn verpasst',laser:'Lasertreffer',wrong_field:'Falsches Feld',early_move:'Zu früh gewechselt',late_move:'Zu spät gewechselt',orb:'Orbe verpasst',late_shield:'Schutz zu spät',danger:'Gefährlicher Boden',beam:'Impuls getroffen',ring:'Ring getroffen'};
let profile=structuredClone(normalProfile),ws=null,session=null,snapshot=null,previousGame=null,receivedAt=0,me=0,seq=0,intentional=false,reconnectTimer=null,autoStart=false,resultKey='',pendingOptions=null,history=[],lastTick=-1,lastStage=0,roundKey='',lastRouteKey='',rtt=0;
let replayFrames=[],replayIndex=0,replayPlaying=false,replayAt=0,replayCursor=0;
let connecting=false,awaitingGame=false,watchTimer=null,lastAttempt=null,reconnectCount=0,pendingRound=null,roundSequence=0;
try{const p=localStorage.getItem('signal-profile');if(p)profile=validateProfile(JSON.parse(p));}catch{}
const input=setupInput({canvas:$('#arena'),send:data=>send({type:'input',seq:++seq,...data}),pause:togglePause});
function send(message){if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(message));}
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').hidden=true,4500);}
function connection(text,offline=false){$('#connection').textContent='● '+text;$('#connection').classList.toggle('offline',offline);}
function show(view){if($("#"+view).hidden)window.scrollTo(0,0);for(const id of ['menu','lobby','play','result'])$('#'+id).hidden=id!==view;input.enable(view==='play'&&!snapshot?.game?.paused&&!connecting&&!awaitingGame&&ws?.readyState===WebSocket.OPEN&&!document.querySelector('dialog[open]'));}
function saveSession(){try{sessionStorage.setItem('signal-session',JSON.stringify(session));}catch{}}
function setBusy(value){
 connecting=value;
 for(const selector of ['#solo','#create-room','#join-form button']){const el=$(selector);el.disabled=value;el.setAttribute('aria-busy',String(value));}
}
function clearWatch(){clearTimeout(watchTimer);watchTimer=null;}
function hideNotice(){$('#network-notice').hidden=true;$('#network-notice').dataset.kind='ready';}
function showIssue(title,message){
 setBusy(false);input.reset();input.enable(false);connection('Keine Spielverbindung',true);
 $('#network-title').textContent=title;$('#network-message').textContent=message;
 $('#network-notice').dataset.kind='connection-error';$('#network-notice').hidden=false;
 $('#connection-retry').hidden=!lastAttempt&&!session;$('#connection-menu').hidden=false;$('#connection-check').hidden=false;$('#network-reload').hidden=false;
 if(!$('#play').hidden){$('#arena-overlay').hidden=false;$('#overlay-kicker').textContent='VERBINDUNG UNTERBROCHEN';$('#overlay-title').textContent='Verbinden';$('#overlay-text').textContent='Dein Platz bleibt reserviert. Bis zur Rückkehr übernimmt ein Echo.';$('#resume').hidden=true;}
}
function watch(socket){
 clearWatch();watchTimer=setTimeout(()=>{
  if(socket!==ws)return;socket.failed=true;awaitingGame=false;
  showIssue('Der Spielserver antwortet nicht.','Nach acht Sekunden kam keine Startbestätigung. Prüfe die Verbindung und versuche es erneut. Auch Solo benötigt den laufenden Spielserver.');
  socket.close(4000,'Zeitlimit beim Spielstart');
 },8000);
}
function beginRound(message){
 if(ws?.readyState!==WebSocket.OPEN){showIssue('Keine Verbindung zum Spielserver.','Bitte verbinde dich erneut, bevor du eine Runde startest.');return;}
 if(awaitingGame&&message.requestId!==pendingRound?.requestId)return;
 pendingRound={...message,requestId:message.requestId||Date.now().toString(36)+'-'+(++roundSequence)};
 awaitingGame=true;setBusy(true);hideNotice();connection('Simulation startet …');send(pendingRound);watch(ws);
}
function disconnect(){
 intentional=true;clearTimeout(reconnectTimer);clearWatch();const old=ws;ws=null;old?.close();session=null;snapshot=null;input.reset();history=[];resultKey='';awaitingGame=false;pendingRound=null;autoStart=false;lastAttempt=null;reconnectCount=0;setBusy(false);hideNotice();
 try{sessionStorage.removeItem('signal-session');}catch{}window.history.replaceState({},'',location.pathname);
}
$('.brand').addEventListener('click',e=>{e.preventDefault();disconnect();show('menu');connection('Bereit');});
function connect(message){
 intentional=false;clearTimeout(reconnectTimer);clearWatch();awaitingGame=false;lastAttempt=structuredClone(message);setBusy(true);hideNotice();connection(message.type==='resume'?'Verbinde erneut …':'Verbinde …');
 const old=ws;ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/socket');const socket=ws;old?.close();let welcomed=false;watch(socket);
 socket.addEventListener('open',()=>{if(socket===ws&&!socket.failed)socket.send(JSON.stringify(message));});
 socket.addEventListener('message',e=>{
  if(socket!==ws||socket.failed)return;let m;try{m=JSON.parse(e.data);}catch{return;}
  if(m.type==='error'){
   clearWatch();awaitingGame=false;pendingRound=null;setBusy(false);toast(m.message);
   if(!welcomed){intentional=true;socket.close();session=null;if(message.type==='resume')lastAttempt=null;try{sessionStorage.removeItem('signal-session');}catch{}show('menu');}
   showIssue('Der Start war nicht möglich.',m.message+(message.type==='resume'?' Starte bitte eine neue Runde.':''));return;
  }
  if(m.type==='pong'){rtt=Math.max(0,Date.now()-m.sent);$('#latency').textContent=rtt+' ms';return;}
  if(m.type==='welcome'){
   welcomed=true;clearWatch();setBusy(false);hideNotice();reconnectCount=0;
   session={code:m.code,token:m.token,slot:m.slot};me=m.slot;seq=0;saveSession();connection(m.multiplayer?'Zu zweit verbunden':'Verbunden');
   if(autoStart&&me===0){autoStart=false;beginRound({type:'start',...pendingOptions});}
   else if(pendingRound&&me===0&&m.game?.runId!==pendingRound.requestId)beginRound(pendingRound);
  }
  if(m.type==='welcome'||m.type==='state'){
   if(snapshot?.game)previousGame=snapshot.game;snapshot=m;receivedAt=performance.now();
   if(m.game){
    if(pendingRound&&m.game.runId!==pendingRound.requestId)return;
    clearWatch();awaitingGame=false;pendingRound=null;setBusy(false);hideNotice();connection(m.multiplayer?'Zu zweit verbunden':'Verbunden');
    if(m.game.tick<lastTick||(m.game.tick===0&&lastTick!==0)){history=[];resultKey='';lastRouteKey='';input.reset();}
    if(m.game.tick!==lastTick){history=recordFrame(history,m.game);lastTick=m.game.tick;}
    renderState();
   }else if(m.multiplayer){
    show('lobby');$('#room-code').textContent=session.code;const count=m.members.filter(p=>p.connected).length;$('#lobby-status').textContent=count+' von 2 Spielern verbunden';$('#start-room').disabled=connecting||me!==0||count<2;$('#start-room').textContent=me===0?(count<2?'Auf Mitspieler warten':'Gemeinsam starten →'):'Gastgeber startet die Runde';
   }else show('menu');
  }
 });
 socket.addEventListener('close',e=>{
  if(socket!==ws||intentional)return;clearWatch();awaitingGame=false;input.reset();input.enable(false);
  if(!socket.failed)showIssue(e.code===4003?'Diese Adresse wurde vom Spielserver abgelehnt.':'Keine Verbindung zum Spielserver.',e.code===4001?'Dein Platz ist bereits in einem anderen Fenster geöffnet.':'Die Oberfläche ist geladen, aber die Simulation ist nicht verbunden. Prüfe die Verbindung oder lade die Seite neu.');
  if(e.code===4001)return;
  if(session&&reconnectCount<3){reconnectCount++;reconnectTimer=setTimeout(()=>connect({type:'resume',code:session.code,token:session.token}),Math.min(5000,1000*reconnectCount));}
  else if(!session)show('menu');
 });
 socket.addEventListener('error',()=>{if(socket!==ws||intentional)return;socket.failed=true;clearWatch();awaitingGame=false;showIssue('Keine Verbindung zum Spielserver.','Dein Browser konnte die Echtzeitverbindung nicht öffnen. Prüfe die Verbindung und versuche es erneut. Eine einzelne HTML-Seite reicht zum Spielen nicht aus.');});
}
$('#connection-retry').addEventListener('click',()=>{const attempt=session?{type:'resume',code:session.code,token:session.token}:lastAttempt;if(attempt){reconnectCount=0;connect(attempt);}});
$('#connection-menu').addEventListener('click',()=>{disconnect();show('menu');connection('Bereit');});
$('#connection-check').addEventListener('click',async()=>{
 const button=$('#connection-check');button.disabled=true;const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
 try{const response=await fetch('/health',{signal:abort.signal,cache:'no-store'});let health=null;try{health=await response.json();}catch{}
  $('#network-message').textContent=response.status===401?'Die Vorschau benötigt eine Anmeldung. Öffne den Spiel-Link mit deinem angemeldeten Browser.':health?.ok?'Der Spielserver antwortet. Die Echtzeitverbindung fehlt noch; bitte erneut versuchen oder den Link direkt im Browser öffnen.':'Diese Adresse liefert keine Antwort des Spielservers. Öffne den vollständigen Spiel-Link; eine statische HTML-Seite betreibt keine Simulation.';
 }catch{$('#network-message').textContent='Der Spielserver ist derzeit nicht erreichbar. Prüfe dein Netzwerk und versuche es erneut.';}finally{clearTimeout(timer);button.disabled=false;}
});
function options(){const seed=$('#seed').value;return{selection:$('#selection').value,mode:$('#mode').value,profile, ...(seed?{seed:Number(seed)}:{})};}
$('#selection').addEventListener('change',()=>{
 const choice=$('#selection').value;
 put('.setup .tag',choice==='orbs'?'HM · DRILL':'NORMAL · v1');
 put('#mechanic-info',({orbs:'Drei Wellen mit wechselnder Blickrichtung. Rot blocken, Blau im Sprung fangen.',zikel:'Vier Laserwände und ein Himmelsorb. Orange meiden, bei Violett eintreten.',progression:'Bingo I → Zikel → Bingo II. Übungsfolge mit Schätzwerten, kein bestätigter Hardmode.',I:'Suchroute, Orb und diagonale Impulse.',II:'Suchroute, Orb und doppelte Schockwellen.'})[choice]||'Beide Bingo-Phasen mit zehn Spielern und einem Schutzfeld.');
});
function startSolo(){pendingOptions=options();disconnect();autoStart=true;connect({type:'create',multiplayer:false});}
$('#solo').addEventListener('click',startSolo);
$('#create-room').addEventListener('click',()=>{pendingOptions=options();disconnect();autoStart=false;connect({type:'create',multiplayer:true});});
$('#join-form').addEventListener('submit',e=>{e.preventDefault();const code=$('#join-code').value.trim().toUpperCase();if(!/^[A-F0-9]{6}$/.test(code)){toast('Bitte einen sechsstelligen Raumcode eingeben.');return;}disconnect();connect({type:'join',code});});
$('#start-room').addEventListener('click',()=>beginRound({type:'start',...(pendingOptions||options())}));
$('#copy-link').addEventListener('click',async()=>{const link=location.origin+location.pathname+'?room='+session.code;try{await navigator.clipboard.writeText(link);toast('Einladungslink kopiert.');}catch{await openInvite(link);}});
async function openInvite(link){$('#lobby-status').textContent=link;toast('Der Einladungslink steht jetzt unter dem Raumcode.');}
for(const b of document.querySelectorAll('.back-menu'))b.addEventListener('click',()=>{disconnect();show('menu');connection('Bereit');});
$('#mode').addEventListener('change',()=>{$('#mode-description').textContent={guided:'Deine Suchroute und das nächste Ziel begleiten dich.',practice:'Die Route ist anfangs ausgeblendet. Du kannst Hilfen einschalten.',exam:'Keine Routenhilfen. Plane deine Aufgabe vor dem Start.',free:'Wähle dein Tempo und passe das Regelprofil für eigene Experimente an.'}[$('#mode').value];});
function togglePause(){if(snapshot?.game&&me===0)send({type:'pause',value:!snapshot.game.paused});}
$('#pause').addEventListener('click',togglePause);$('#resume').addEventListener('click',togglePause);
$('#abort').addEventListener('click',()=>{if(me===0)send({type:'abort'});});
$('#speed').addEventListener('change',e=>send({type:'speed',value:Number(e.target.value)}));
$('#hints').addEventListener('change',()=>{lastRouteKey='';renderState();});
$('#retry').addEventListener('click',()=>{input.reset();beginRound({type:'retry'});});
$('#new-run').addEventListener('click',()=>{disconnect();show('menu');connection('Bereit');});
setInterval(()=>send({type:'ping',sent:Date.now()}),2000);

function openDialog(selector){input.reset();input.enable(false);$(selector).showModal();}
for(const id of ['help','footer-help'])$('#'+id).addEventListener('click',()=>openDialog('#help-dialog'));
for(const d of document.querySelectorAll('dialog')){d.querySelector('.dialog-close')?.addEventListener('click',()=>d.close());d.addEventListener('close',()=>{input.enable(!$('#play').hidden&&!snapshot?.game?.paused);if(d.id==='replay-dialog')replayPlaying=false;});}
$('.close-help').addEventListener('click',()=>$('#help-dialog').close());
for(const id of ['profile-open','profile-game'])$('#'+id).addEventListener('click',()=>{$('#profile-json').value=JSON.stringify(id==='profile-game'&&snapshot?.game?snapshot.game.profile:profile,null,2);$('#profile-error').textContent='';openDialog('#profile-dialog');});
$('#profile-save').addEventListener('click',()=>{try{profile=validateProfile({...JSON.parse($('#profile-json').value),estimated:true});try{localStorage.setItem('signal-profile',JSON.stringify(profile));}catch{}$('#profile-dialog').close();toast('Profil übernommen. Gilt ab der nächsten neuen Runde.');}catch(e){$('#profile-error').textContent=e.message;}});
$('#profile-reset').addEventListener('click',()=>{$('#profile-json').value=JSON.stringify(normalProfile,null,2);});

function routeInstruction(g,a,hints){
 if(g.phase==='intermission')return {title:'Abschnitt abgeschlossen',detail:'Die nächste Mechanik beginnt gleich.'};
 if(g.encounter){
  const w=g.encounter,o=g.orbs[me],left=w.impact-w.age;
  const time=(Math.max(0,left)*.01).toFixed(1)+' s';
  if(left<=0)return {title:o.collected?'Orb gesichert':'Orb verloren',detail:w.index<2?'Neue Blickrichtung folgt.':'Letzte Welle beendet.'};
  if(!hints)return {title:o.role+' · '+time,detail:'Aufprall in '+time};
  if(g.hazards.some(h=>h.type==='ring'&&!a.hitRings.includes(h.id)&&Math.abs(Math.hypot(a.x-3,a.y-3)-h.radius)<.91)&&a.jumpUntil<=g.stageTick)
   return {title:'Ring überspringen!',detail:'Nach der Landung wieder zum Orb.'};
  const action=o.color==='red'?'Block halten':left<=48?'Jetzt springen!':'Sprung vorbereiten';
  const near=Math.hypot(a.x-o.x,a.y-o.y)<=g.profile.orbRadius;
  return {title:o.role+' · '+time,detail:(near?action:'Zum markierten Kreis · '+action)+(w.index===1?' · Wirbel meiden':'')};
 }
 if(g.wall)return wallCue(g,a,hints);
 const t=g.stageTick*TICK,p=g.profile,orb=orbFor(g,a.id),spawn=t>=(g.stage===1?p.orbSpawnI:p.orbSpawnII);
 if(!hints)return{title:g.phase==='countdown'?'Deine Route merken.':names[g.phase]+'.',detail:g.phase==='countdown'?'Bereite deine Suchroute und Orb-Aufgabe vor.':'Beobachte Marker, Orbe und Gefahren im Spielfeld.'};
 if(g.phase==='countdown')return{title:'Dein Start: '+labelOf(g.routes[me][0]),detail:'Bis zur Sperre auf deinem Feld bleiben, dann zur nächsten Position wechseln.'};

 if(g.phase==='judgement')return{title:a.protected?'Schutz steht. Bleib hier.':'Die Abschlussprüfung läuft.',detail:'Deine Orbe und der ununterbrochene Schutz zählen.'};
 if(!a.protected&&g.stage===2&&ringWarning(g,previousGame,a.id)){
  const ready=a.jumpReady<=g.stageTick;
  return {title:ready?'Ring · jetzt springen!':a.jumpUntil>g.stageTick+18?'Ring · in der Luft':a.dodgeUntil>g.stageTick?'Ring · Ausweichen aktiv':a.dodgeReady<=g.stageTick?'Ring · jetzt ausweichen!':'Ring · Abstand halten!',detail:'Achte auf den zweiten Ring.'};
 }
 if(orb&&spawn&&(g.found||t>p.orbDeadline-5))return{title:'Deine Orbe wartet '+(orb.x<0?'links.':orb.x>6?'rechts.':orb.y<0?'oben.':'unten.'),detail:'Zum Kreis außerhalb des Rasters gehen und dort springen. Danach ins Schutzfeld.',goal:orb};
 if(g.found)return{title:'Schutzfeld '+labelOf(g.safe)+' erreichen.',detail:a.protected?'Du bist geschützt. Bis zum Ende hierbleiben.':'Mindestens '+g.profile.protect.toFixed(2)+' s im Rautenfeld bleiben.',goal:positionOf(g.safe)};
 const phase=t%p.interval,locked=phase>=p.lock,cell=g.routes[me][g.round+(locked?1:0)];
 if(cell==null)return{title:'Suche abgeschlossen.',detail:'Am Rand warten, Gefahren lesen und Orbe erledigen.'};
 return{title:locked?'Gesperrt → '+labelOf(cell):'Auf '+labelOf(cell)+' bleiben.',detail:locked?'Jetzt bewegen. Der Einschlag bleibt am gesperrten Ort.':`Sperre in ${Math.max(0,p.lock-phase).toFixed(1)} s. Danach sofort wechseln.`,goal:positionOf(cell)};
}
function renderState(){
 const g=snapshot?.game;if(!g)return;
 if(g.finished){renderResults(g);return;}
 show('play');const a=g.actors[me],host=me===0,key=g.runId||g.seed+'-'+g.selection+'-'+g.mode;
 if(roundKey!==key||lastStage!==g.stage){if(roundKey!==key)$('#hints').checked=g.mode==='guided';roundKey=key;lastStage=g.stage;input.reset();}
 const hints=$('#hints').checked&&g.mode!=='exam';$('#hints').disabled=g.mode==='exam';$('#hints').closest('label').hidden=g.mode==='exam';
 put('#session-kind',modes[g.mode].toUpperCase()+' / '+(snapshot.multiplayer?'DUO':'SOLO + 9 ECHOS'));
 const phase=g.paused?'pause':g.phase;if($('#play').dataset.phase!==phase)$('#play').dataset.phase=phase;if($('#play').dataset.stage!==String(g.stage))$('#play').dataset.stage=String(g.stage);
 const w=g.encounter;
 $('#block').hidden=!w;$('#block').classList.toggle('active',!!a.blocking);
 put('#profile-label',w?'HM-Übung · Schätzwerte':'NORMAL v1 · Schätzwerte');
 put('#stage-label',w?(w.index+1)+' / 3':g.wall?(g.wall.index+1)+' / 4':g.stage===1?'I':'II');
 put('#stage-kind',w||g.wall?'WELLE':'ABSCHNITT');
 put('.session-heading h1',stageName(g.stage));
 put('#legend',w?'Rot · F halten':g.wall?'◇ Violett · Schutz':'◇ Schutzfeld');
 const nextZ=g.selection==='progression'&&g.stage===1;
 const bar=$('#cast');
 const cycle=Math.round(g.profile.interval/TICK),lock=Math.round(g.profile.lock/TICK),elapsed=g.stageTick%cycle;
 const locked=elapsed>=lock;
 const remain=g.wall?g.wall.until:g.found?Math.round(g.profile.stageDuration/TICK)-g.stageTick:locked?Math.round(g.profile.impact/TICK)-elapsed:lock-elapsed;
 const accent=g.wall?({orange:'orange',memory:'orange',violet:'violet',gap:'red',sweep:'red'}[g.wall.phase]||'mint'):locked&&!g.found?'orange':'mint';
 bar.dataset.color=accent;
 bar.max=g.wall?(g.wall.duration??Math.max(1,g.wall.until)):g.found?Math.round(g.profile.stageDuration/TICK)-g.foundAt:locked?Math.round(g.profile.impact/TICK)-lock:lock;
 bar.value=Math.max(0,remain);

 if(w){
  bar.max=w.impact;bar.value=Math.max(0,w.impact-w.age);
  bar.dataset.color=g.orbs[me].color==='red'?'red':'mint';
 }
 put('#phase-label',g.paused?'PAUSE':w?'AUFPRALL':names[g.phase].toUpperCase());
 const left=w?Math.max(0,w.impact-w.age)*TICK:Math.max(0,(g.wall?wallEnd*TICK:g.profile.stageDuration)-g.stageTick*TICK);put('#clock',left.toFixed(1)+' s');
 $('#hp').max=g.profile.health;$('#hp').value=a.hp;put('#hp-label',a.hp);
 put('#player-id',String(me+1).padStart(2,'0'));
 $('#pause').disabled=!host;$('#abort').disabled=!host;$('#speed').disabled=!host;$('#speed').value=String(snapshot.speed);
 put('#pause',g.paused?'Weiter':'Pause');
 put('#online-room',snapshot.multiplayer?`Raum ${session.code} · ${snapshot.members.filter(m=>m.connected).length}/2 verbunden · ${host?'Du steuerst Pause und Tempo.':'Gastgeber steuert Pause und Tempo.'}`:'Einzelspieler · alle Echos folgen eigenen Routen.');
 const i=routeInstruction(g,a,hints);put('#instruction',i.title);put('#detail',i.detail);put('#compact-instruction',i.title);put('#compact-detail',i.detail);
 const rkey=g.stage+'-'+hints+'-'+g.round+'-'+g.found+'-'+(g.phase==='countdown')+'-'+g.routes[me].join(',');
 if(w){
  put('#route',['Phase 1 · Kopf & Schwanz','Phase 1 · Wirbel','Phase 2 · Doppelring'][w.index]);
  put('#orb-task',a.catches+' / 3 Orbs gefangen');
  put('#shield-status',a.blocking?'◇ Block aktiv':'◇ Block mit F halten');
  $('#shield-status').classList.toggle('ready',a.blocking);
 }else if(g.wall){
  put('#route','Welle '+(g.wall.index+1)+' / 4 · S → W → O → N');
  put('#orb-task',g.orbs[me].collected?'✓ Himmelsorb gesichert':g.stageTick>=orbAt?'↑ Am Orb springen':'Himmelsorb in Welle 4');
  put('#shield-status','Orange meiden · Violett betreten');
  $('#shield-status').classList.toggle('ready',g.wall.phase==='violet');
 }else{
 if(rkey!==lastRouteKey){lastRouteKey=rkey;const route=$('#route');route.replaceChildren();if(hints)g.routes[me].forEach((cell,index)=>{const b=document.createElement('button');b.textContent=labelOf(cell);b.className=index===g.round&&!g.found?'active':index<g.round?'past':'';b.setAttribute('aria-label','Ziel '+labelOf(cell));b.addEventListener('click',()=>input.go(positionOf(cell)));route.append(b);});else{const p=document.createElement('p');p.className='small muted';p.textContent=g.mode==='exam'?(g.phase==='countdown'?'Deine Route: '+g.routes[me].map(labelOf).join(' → '):'Prüfung: deine Route aus dem Start merken.'):'Hilfen einschalten, um deine Route zu sehen.';route.append(p);}}
 const ownOrb=g.orbs.find(o=>o.actor===me),spawn=g.stageTick*TICK>=(g.stage===1?g.profile.orbSpawnI:g.profile.orbSpawnII);
 put('#orb-task',ownOrb?.collected?'✓ Deine Orbe ist eingesammelt':ownOrb?.missed?'× Orbe verpasst':spawn?`○ Orbe ${ownOrb.x<0?'links':'rechts'} · noch ${Math.max(0,g.profile.orbDeadline-g.stageTick*TICK).toFixed(1)} s`:'○ Deine Orbe erscheint gleich');
 put('#shield-status',a.protected?'◇ Schutz aktiv · hierbleiben':g.found?`◇ Schutz aufbauen: ${(a.safeTicks*TICK).toFixed(2)} / ${g.profile.protect.toFixed(2)} s`:'◇ Sicheres Feld noch unbekannt');$('#shield-status').classList.toggle('ready',a.protected);
 }
 const overlay=$('#arena-overlay'),overlayOn=g.paused||['countdown','intermission'].includes(g.phase)||snapshot.suspended;
 overlay.hidden=!overlayOn;$('#resume').hidden=!g.paused||!host;
 if(overlayOn){$('#overlay-kicker').textContent=g.paused?'DURCHATMEN':g.phase==='intermission'?'NÄCHSTE MECHANIK':'BEREIT MACHEN';$('#overlay-title').textContent=g.paused?'Pause':g.phase==='intermission'?(nextZ?'Zikel':'II'):Math.max(1,Math.ceil(g.profile.countdown-g.phaseTick*TICK));$('#overlay-text').textContent=g.paused?'Die Simulationszeit steht für alle still.':g.phase==='intermission'?(nextZ?'Orange merken. Bei Violett eintreten.':'Neue Route. Ringpaare überspringen.'):w?'Goldener Pfeil = Kopf. Zum markierten Boden laufen und bei Rot Block halten.':g.wall?'Orange meiden · Violett betreten · Laserlücke finden':(g.mode==='exam'?'Route '+g.routes[me].map(labelOf).join(' → '):'Startfeld '+labelOf(g.routes[me][0])+' · danach bis zur Sperre warten.');}
 input.enable(!overlayOn&&!document.querySelector('dialog[open]'));
 for(const [id,ready]of [['jump',a.jumpReady],['dodge',a.dodgeReady]]){$('#'+id).classList.toggle('cooldown',ready>g.stageTick);put('#'+id+' small',ready>g.stageTick?((ready-g.stageTick)*TICK).toFixed(1)+' s':id==='jump'?'Leertaste':'Umschalt');}
 const events=g.events.filter(e=>e.kind==='found'||e.kind==='orb'&&e.actor===me||e.kind==='error'&&e.actor===me).slice(-5).reverse(),feed=$('#live-feed');
 const feedback=events[0],impact=$('#impact');
 impact.hidden=!feedback||g.tick-feedback.tick>105||feedback.stage!==g.stage||overlayOn;
 if(!impact.hidden){
  impact.dataset.ok=feedback.kind!=='error';
  put('#impact',feedback.kind==='found'?'Schutzfeld '+labelOf(feedback.cell):feedback.kind==='orb'?'Orb gesichert':errorNames[feedback.code]||'Treffer');
 }
 const fkey=events.map(e=>e.tick+'-'+e.kind).join();if(feed.dataset.key!==fkey){feed.dataset.key=fkey;feed.replaceChildren();for(const e of events){const p=document.createElement('p'),time=document.createElement('time');time.textContent=e.time.toFixed(2)+' s';p.append(time,document.createTextNode(e.kind==='found'?'Schutzfeld '+labelOf(e.cell)+' gefunden':e.kind==='orb'?'Deine Orbe eingesammelt':errorNames[e.code]||e.message));feed.append(p);}if(!events.length){const p=document.createElement('p');p.className='muted small';p.textContent='Ein guter Moment beginnt mit einem ruhigen Schritt.';feed.append(p);}}
}

function renderResults(g){
 const key=g.seed+'-'+g.tick+'-'+g.phase;if(resultKey===key)return;resultKey=key;input.enable(false);show('result');
 const a=g.actors[me],aborted=g.phase==='aborted',errors=a.errors;
 $('#result-title').textContent=aborted?'Für heute unterbrochen.':errors.length?'Auswertung':'Training bestanden.';
 $('#result-summary').textContent=aborted?'Die Runde wurde vom Gastgeber abgebrochen. Du kannst dasselbe Szenario erneut starten.':`${g.results.length} Abschnitt${g.results.length===1?'':'e'} · ${errors.length} Lernmoment${errors.length===1?'':'e'} · Szenario ${g.seed}`;
 $('#retry').disabled=me!==0;$('#retry').textContent=me===0?'Szenario wiederholen ↻':'Gastgeber kann wiederholen';
 const stages=$('#result-stages');stages.replaceChildren();for(const r of g.results){const card=document.createElement('div');card.className='stage-card';const strong=document.createElement('strong');strong.textContent=stageName(r.stage);card.append(strong,document.createTextNode(`${r.actors[me].errors.length===0?'✓ Fehlerfrei':r.actors[me].errors.length+' Lernmomente'} · ${r.stage===4?r.actors[me].catches+' / 3 Orbs':r.stage===3?'4 Wellen':'Schutzfeld '+labelOf(r.safe)}`));stages.append(card);}
 const list=$('#errors');list.replaceChildren();if(!errors.length){const p=document.createElement('p');p.className='success-note';p.textContent=aborted?'Bis zum Abbruch keine Lernmomente erfasst.':'✓ Alle Aufgaben fehlerfrei abgeschlossen.';list.append(p);}
 for(const e of errors){const row=document.createElement('div');row.className='error-item';const text=document.createElement('div'),time=document.createElement('time'),p=document.createElement('p'),b=document.createElement('button');time.textContent=`${stageName(e.stage)} · ${e.time.toFixed(2)} s`;p.textContent=e.message;text.append(time,p);b.textContent='↺ Replay';b.addEventListener('click',()=>openReplay(e));row.append(text,b);list.append(row);}
}
function openReplay(error){
 replayFrames=history.filter(g=>g.stage===error.stage&&g.stageTick*TICK>=Math.max(0,error.time-2)&&g.stageTick*TICK<=error.time+2);
 if(!replayFrames.length){toast('Dieser Moment liegt außerhalb der verfügbaren Aufzeichnung. Wiederhole die Runde, um ihn erneut aufzuzeichnen.');return;}
 replayIndex=0;replayCursor=replayFrames[0].stageTick;replayPlaying=true;replayAt=performance.now();$('#replay-title').textContent=errorNames[error.code]||'Dein Lernmoment';$('#replay-range').max=String(replayFrames.length-1);$('#replay-range').value='0';$('#replay-toggle').textContent='Wiedergabe pausieren';openDialog('#replay-dialog');
}
$('#replay-range').addEventListener('input',e=>{replayIndex=Number(e.target.value);replayCursor=replayFrames[replayIndex].stageTick;replayPlaying=false;$('#replay-toggle').textContent='Wiedergabe starten';});
$('#replay-toggle').addEventListener('click',()=>{if(replayIndex>=replayFrames.length-1){replayIndex=0;replayCursor=replayFrames[0].stageTick;}replayPlaying=!replayPlaying;replayAt=performance.now();$('#replay-toggle').textContent=replayPlaying?'Wiedergabe pausieren':'Wiedergabe starten';});

function animate(now){
 requestAnimationFrame(animate);
 const g=snapshot?.game;
 if(g&&!$('#play').hidden){
  const alpha=Math.min(1,(now-receivedAt)/50),positions={};
  for(const a of g.actors){const old=previousGame?.stage===g.stage?previousGame.actors[a.id]:a;positions[a.id]={x:old.x+(a.x-old.x)*alpha,y:old.y+(a.y-old.y)*alpha};}
  // Bounded local prediction hides transport delay; the server always decides hits.
  if(!g.paused&&['search','found','transfer','orbs','walls'].includes(g.phase)){
   const v=input.vector,a=g.actors[me],n=Math.hypot(v.x,v.y),dt=Math.min(.12,(now-receivedAt)/1000+rtt/2000)*snapshot.speed;
   if(n)positions[me]={x:Math.max(-.55,Math.min(6.55,a.x+v.x/n*g.profile.speed*dt)),y:Math.max(-.55,Math.min(6.55,a.y+v.y/n*g.profile.speed*dt))};
  }
  draw($('#arena'),g,{me,hints:$('#hints').checked&&g.mode!=='exam',target:input.target,positions});
 }
 if($('#replay-dialog').open&&replayFrames.length){
  if(replayPlaying){const next=playbackStep(replayFrames,replayCursor,(now-replayAt)/1000,.5);replayAt=now;replayCursor=next.cursorTicks;replayIndex=next.index;if(next.ended){replayPlaying=false;$('#replay-toggle').textContent='Wiedergabe starten';}}
  const frame=replayFrames[replayIndex];draw($('#replay-canvas'),frame,{me,hints:true});$('#replay-range').value=String(replayIndex);$('#replay-time').textContent=`${stageName(frame.stage)} · ${(frame.stageTick*TICK).toFixed(2)} s · 0,5× Wiedergabe`;
 }
}
requestAnimationFrame(animate);
const requested=new URL(location.href).searchParams.get('training');
if(requested==='orbs'){
 $('#selection').value=requested;$('#selection').dispatchEvent(new Event('change'));
}
const invite=new URL(location.href).searchParams.get('room');let saved=null;
try{saved=JSON.parse(sessionStorage.getItem('signal-session')||'null');}catch{}
setBusy(false);
if(requested!=='orbs'&&saved&&(!invite||invite.toUpperCase()===saved.code)){session=saved;connect({type:'resume',...saved});}
else if(invite&&/^[A-F0-9]{6}$/i.test(invite)){$('#join-code').value=invite;connect({type:'join',code:invite.toUpperCase()});}
