const labels={
'Open Studio →':'Studio öffnen →','Lab':'Labor','Library':'Bibliothek','Learn':'Lernen','From a signal':'Vom Signal ','to':'zum','understanding.':'Verständnis.',
'Explore the original study projects. Analyse data without uploading it. Build a model, test what it learned, and see what the result means.':'Lernprojekte erkunden. Daten ohne Upload analysieren. Ein Modell erstellen, testen und Ergebnisse verstehen.',
'Open Data Studio':'Datenstudio öffnen','How it works ↓':'So funktioniert es ↓','TRY THE NATIVE REGRESSION MODEL':'REGRESSIONSMODELL AUSPROBIEREN','Does a curve need a curve?':'Braucht eine Kurve ein Kurvenmodell?',
'60 invented observations. Fit 42 training rows; judge the 18 held-out rows.':'60 erfundene Beobachtungen. Mit 42 Zeilen trainieren; an 18 Testzeilen prüfen.',
'Fit linear':'Linear anpassen','Fit quadratic':'Quadratisch anpassen','Choose a model to calculate its held-out error.':'Modell wählen und den Fehler an den Testdaten berechnen.',
'Same least-squares engine as Studio. Lower RMSE means smaller prediction errors in output units.':'Dieselbe Methode der kleinsten Quadrate wie im Studio. Kleinerer RMSE bedeutet kleinere Vorhersagefehler in der Ausgabeeinheit.',
'← Landing':'← Startseite','LOCAL COMPUTATION':'LOKALE BERECHNUNG','Controls':'Einstellungen','Chart':'Diagramm','Results':'Ergebnisse',
'Search Studio':'Studio durchsuchen','Find a native control':'Bedienelement finden','Study resources and lessons retain their original publication language.':'Lernmaterialien und Lektionen bleiben in ihrer ursprünglichen Veröffentlichungssprache.',
'Make the pattern visible.':'Das Muster sichtbar machen.','SIMULATED DATA':'SIMULIERTE DATEN','Inspect data':'Daten prüfen','Fit a model':'Modell anpassen','Test predictions':'Vorhersagen prüfen',
'Shape the experiment':'Experiment einstellen','Signal to explore':'Signal auswählen','Linear relationship':'Linearer Zusammenhang','Curved relationship':'Gekrümmter Zusammenhang','One influential outlier':'Ein einflussreicher Ausreißer',
'Noise amplitude':'Rauschamplitude','Number of samples':'Anzahl der Beobachtungen','Training share':'Trainingsanteil','↻ Generate another sample':'↻ Neue Stichprobe erzeugen',
'Use a local CSV':'Lokale CSV verwenden','Choose a CSV on your device':'CSV auf diesem Gerät auswählen','Input x':'Eingabe x','Output y':'Ausgabe y','Use selected numbers':'Ausgewählte Zahlen verwenden',
'Clear local data':'Lokale Daten löschen','Model to fit':'Modell auswählen','Fit training data':'Trainingsdaten anpassen','Reset experiment':'Experiment zurücksetzen',
'Observed data':'Beobachtete Daten','/ before fitting':'/ vor der Anpassung','Model':'Modell','What would you predict?':'Was würden Sie vorhersagen?',
'Held-out performance':'Leistung an Testdaten','TEST DATA':'TESTDATEN','Output units':'Ausgabeeinheiten','Partition':'Teilmenge','Rows':'Zeilen',
'What did the model miss?':'Was hat das Modell übersehen?','Keep your experiment.':'Experiment aufbewahren.','↓ Synthetic CSV':'↓ Synthetische CSV','↓ Chart SVG':'↓ Diagramm als SVG',
'Inspect the observations':'Beobachtungen prüfen','Observed y':'Beobachtetes y','Study library ↗':'Lernbibliothek ↗','HB · AI · Contact & social':'HB · AI · Kontakt & soziale Medien','About':'Über uns','Contact':'Kontakt'
};
Object.assign(labels,{
'Adds uniform noise between −amplitude and +amplitude.':'Fügt gleichverteiltes Rauschen zwischen −Amplitude und +Amplitude hinzu.',
'Read a comma-separated UTF-8 CSV up to 2 MB / 10,000 rows in this tab. Nothing is uploaded or automatically saved. Only selected numeric columns enter the model; exports happen only when you choose.':'Eine UTF-8-CSV mit Kommas bis 2 MB / 10.000 Zeilen in diesem Tab lesen. Kein Upload und keine automatische Speicherung. Nur ausgewählte numerische Spalten gehen ins Modell; Export nur auf Ihren Wunsch.',
'Identifiers and postcodes are numeric too; they are not automatically useful prediction features. Generator controls return you to synthetic data.':'Kennungen und Postleitzahlen sind ebenfalls Zahlen, aber nicht automatisch sinnvolle Merkmale. Die Generatorsteuerung führt zu synthetischen Daten zurück.',
'All labels and measurements are invented. These examples demonstrate methods, not a real machine’s performance.':'Alle Bezeichnungen und Messwerte sind erfunden. Die Beispiele zeigen Methoden und keine Leistung einer echten Maschine.',
'The shuffled split keeps test labels out of the fit. Start by inspecting the pattern.':'Die zufällige Aufteilung hält Testwerte aus der Anpassung heraus. Zuerst das Muster prüfen.',
'Choose a model, then fit the training data. The gold test points will judge predictions it has not learned from.':'Modell wählen und Trainingsdaten anpassen. Die goldenen Testpunkte prüfen Vorhersagen für unbekannte Daten.',
'Compare errors on training and held-out data':'Fehler an Trainings- und Testdaten vergleichen',
'Training-mean baseline, on test':'Trainingsmittelwert als Referenz für Testdaten',
'Look for structure. A curve in the residuals suggests a missing relationship; an isolated large error may be an outlier. A small chart alone cannot prove that a model generalises.':'Nach Strukturen suchen. Eine Kurve in den Residuen deutet auf einen fehlenden Zusammenhang hin; ein einzelner großer Fehler kann ein Ausreißer sein. Ein kleines Diagramm beweist keine Verallgemeinerung.',
'Export only the generated observations, their partition and the chart you see.':'Nur die erzeugten Beobachtungen, ihre Aufteilung und das sichtbare Diagramm exportieren.',
'Generated values only; no uploaded or personal data':'Nur erzeugte Werte; keine hochgeladenen oder persönlichen Daten',
'01 / THE EXPERIMENT':'01 / DAS EXPERIMENT','LOOK BELOW THE LINE':'UNTER DIE LINIE SCHAUEN','RESIDUAL = y − ŷ':'RESIDUUM = y − ŷ'
});
function german(source){
 if(labels[source.trim()])return source.replace(source.trim(),labels[source.trim()]);
 if(/^(Linear|Quadratic) · held-out RMSE/.test(source))return source.replace('Quadratic','Quadratisch').replace('Linear','Linear').replace('held-out','Testdaten').replace('training','Training').replace('baseline','Referenz');
 if(/^\d+ observations$/.test(source))return source.replace('observations','Beobachtungen');
 if(/^\d+ training · \d+ held out$/.test(source))return source.replace('training','Training').replace('held out','Test');
 return source;
}
let language='en';try{if(localStorage.getItem('hb-ml-language')==='de')language='de';}catch{}
const original=new WeakMap();
function translate(){
 document.documentElement.lang=language;
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;
 while((node=walker.nextNode())){
  if(node.parentElement.closest('script,style,pre,code,svg,#command-results'))continue;
  const current=node.textContent,prior=original.get(node);
  const source=prior && (current===prior || current===german(prior))?prior:current;
  original.set(node,source);
  const next=language==='de'?german(source):source;
  if(current!==next)node.textContent=next;
 }
}
const selector=document.getElementById('language');selector.value=language;
selector.addEventListener('change',()=>{language=selector.value;try{localStorage.setItem('hb-ml-language',language);}catch{}translate();render();});
const commands=[['controls','Einstellungen · Signal · Rauschen','Controls · signal · noise'],['degree','Modell · linear · quadratisch','Model · linear · quadratic'],['fit','Trainingsdaten anpassen','Fit training data'],['local-csv','Lokale CSV importieren','Import local CSV'],['plot','Diagramm · Beobachtungen','Chart · observations'],['export-csv','CSV exportieren','Export CSV'],['export-svg','SVG exportieren','Export SVG']];
const query=document.getElementById('command-query'),results=document.getElementById('command-results');
function render(){
 results.replaceChildren();const term=query.value.trim().toLocaleLowerCase();
 for(const [id,german,english]of commands){
  if(term && ![german,english].some(x=>x.toLocaleLowerCase().includes(term)))continue;
  const button=document.createElement('button');button.type='button';button.textContent=language==='de'?german:english;
  button.addEventListener('click',()=>{const target=document.getElementById(id);if(id==='local-csv')target.closest('details').open=true;document.querySelector('.command-search').open=false;target.scrollIntoView({block:'center'});if(!target.matches('input,select,button'))target.tabIndex=-1;target.focus({preventScroll:true});});results.append(button);
 }
 if(!results.children.length)results.textContent=language==='de'?'Keine passenden Bedienelemente.':'No matching controls.';
}
query.addEventListener('input',render);render();translate();
let queued=false;new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;translate();});}}).observe(document.body,{childList:true,characterData:true,subtree:true});
