// Keep a useful visible state even when a module fails before its handlers attach.
try{
 await import('./app.js');
 document.documentElement.dataset.appReady='true';
 const notice=document.querySelector('#network-notice');
 if(notice.dataset.kind==='loading')notice.hidden=true;
}catch{
 const notice=document.querySelector('#network-notice');notice.hidden=false;notice.dataset.kind='startup-error';
 document.querySelector('#network-title').textContent='Die Spielsteuerung konnte nicht geladen werden.';
 document.querySelector('#network-message').textContent='Bitte lade die Seite neu. Bleibt der Fehler bestehen, öffne den Spiel-Link direkt in deinem Browser statt als einzelne HTML-Datei.';
 document.querySelector('#network-reload').hidden=false;
}
