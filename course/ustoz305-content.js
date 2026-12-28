/* Original exercises, not reproduced from a textbook. */
(function(w){
'use strict';
const Q=w.DBUstoz305Core.Q;
const rows=[
['der Apfel','olma','die Äpfel','einen Apfel','Men olma sotib olaman.'],
['der Stift','ruchka','die Stifte','einen Stift','Men ruchka sotib olaman.'],
['der Tisch','stol','die Tische','einen Tisch','Men stol sotib olaman.'],
['der Stuhl','stul','die Stühle','einen Stuhl','Men stul sotib olaman.'],
['der Schrank','shkaf','die Schränke','einen Schrank','Men shkaf sotib olaman.'],
['der Teppich','gilam','die Teppiche','einen Teppich','Men gilam sotib olaman.'],
['der Bleistift','qalam','die Bleistifte','einen Bleistift','Men qalam sotib olaman.'],
['der Kalender','taqvim','die Kalender','einen Kalender','Men taqvim sotib olaman.'],
['der Computer','kompyuter','die Computer','einen Computer','Men kompyuter sotib olaman.'],
['der Rucksack','ryukzak','die Rucksäcke','einen Rucksack','Men ryukzak sotib olaman.'],
['die Tasche','sumka','die Taschen','eine Tasche','Men sumka sotib olaman.'],
['die Lampe','chiroq','die Lampen','eine Lampe','Men chiroq sotib olaman.'],
['die Uhr','soat','die Uhren','eine Uhr','Men soat sotib olaman.'],
['die Flasche','shisha idish','die Flaschen','eine Flasche','Men shisha idish sotib olaman.'],
['die Zeitung','gazeta','die Zeitungen','eine Zeitung','Men gazeta sotib olaman.'],
['die Jacke','kurtka','die Jacken','eine Jacke','Men kurtka sotib olaman.'],
['die Hose','shim','die Hosen','eine Hose','Men shim sotib olaman.'],
['die Brille','ko‘zoynak','die Brillen','eine Brille','Men ko‘zoynak sotib olaman.'],
['die Tasse','piyola','die Tassen','eine Tasse','Men piyola sotib olaman.'],
['die Banane','banan','die Bananen','eine Banane','Men banan sotib olaman.'],
['das Buch','kitob','die Bücher','ein Buch','Men kitob sotib olaman.'],
['das Heft','daftar','die Hefte','ein Heft','Men daftar sotib olaman.'],
['das Handy','mobil telefon','die Handys','ein Handy','Men telefon sotib olaman.'],
['das Fahrrad','velosiped','die Fahrräder','ein Fahrrad','Men velosiped sotib olaman.'],
['das Bild','rasm','die Bilder','ein Bild','Men rasm sotib olaman.'],
['das Hemd','ko‘ylak','die Hemden','ein Hemd','Men ko‘ylak sotib olaman.'],
['das Brot','non','die Brote','ein Brot','Men non sotib olaman.'],
['das Glas','stakan','die Gläser','ein Glas','Men stakan sotib olaman.'],
['das Geschenk','sovg‘a','die Geschenke','ein Geschenk','Men sovg‘a sotib olaman.'],
['das Ticket','chipta','die Tickets','ein Ticket','Men chipta sotib olaman.']
];
function sample(){
const words=rows.map(([de,uz,plural,obj,translation])=>({de,uz,plural,example:'Ich kaufe '+obj+'.',translation,gap:'Ich kaufe ___ ('+de+').',gapAnswer:obj}));
const grammar=[
['Ich sehe ___ Mann.','den','der','dem'],['Sie kauft ___ Tasche.','eine','einen','ein'],['Wir brauchen ___ Heft.','ein','einen','eine'],['Er hat ___ Hund.','einen','ein','eine'],['Ich lese ___ Zeitung.','die','den','das'],['Du öffnest ___ Fenster.','das','den','der'],['Lena sucht ___ Schlüssel.','den','der','dem'],['Ich finde ___ Brille nicht.','die','den','das'],['Wir essen ___ Apfel.','einen','ein','eine'],['Sie trinkt ___ Glas Wasser.','ein','eine','einen'],['Tom hat ___ Schwester.','eine','einen','ein'],['Ich brauche ___ Computer.','einen','eine','ein'],['Er nimmt ___ Buch.','das','der','dem'],['Wir kaufen ___ Lampe.','eine','einen','ein'],['Du besuchst ___ Freund.','deinen','dein','deine'],['Sie ruft ___ Mutter an.','ihre','ihren','ihr'],['Ich sehe Paul. Ich sehe ___.','ihn','er','ihm'],['Ich kenne Maria. Ich kenne ___.','sie','ihr','ihn'],['Wir haben kein Auto. → Wir haben ___ Auto.','kein','keinen','keine'],['Welches Fragewort fragt nach einem Akkusativobjekt (Person)?','Wen?','Wer?','Wem?']
].map(r=>Q(r[0],r[1],r.slice(2)));
const ex=[
['ich / kaufen / einen Apfel','Ich kaufe einen Apfel.'],['wir / brauchen / den Tisch','Wir brauchen den Tisch.'],['sie (Singular) / lesen / die Zeitung','Sie liest die Zeitung.'],['du / suchen / das Handy','Du suchst das Handy.'],['er / besuchen / seinen Bruder','Er besucht seinen Bruder.'],['Bilden Sie eine Frage: Du kaufst ein Buch.','Kaufst du ein Buch?'],['Bilden Sie eine Frage: Sie braucht eine Lampe. (sie = u ayol)','Braucht sie eine Lampe?'],['Korrigieren: Ich habe ein Hund.','Ich habe einen Hund.'],['Korrigieren: Er sieht der Lehrer.','Er sieht den Lehrer.'],['Korrigieren: Wir kaufen einen Tasche.','Wir kaufen eine Tasche.'],['Korrigieren: Ich lese der Zeitung.','Ich lese die Zeitung.'],['Ersetzen Sie das Objekt durch ein Pronomen: Ich sehe den Mann.','Ich sehe ihn.'],['Ersetzen Sie das Objekt: Wir kaufen das Buch.','Wir kaufen es.'],['Ersetzen Sie das Objekt: Er kennt die Frau.','Er kennt sie.'],['Negation mit kein: Ich habe einen Stift.','Ich habe keinen Stift.'],['Negation mit kein: Sie kauft eine Lampe.','Sie kauft keine Lampe.'],['Tarjima: Men kitob o‘qiyman. (das Buch, unbestimmt)','Ich lese ein Buch.'],['Tarjima: Biz stol sotib olamiz. (unbestimmt)','Wir kaufen einen Tisch.'],['Ergänzen: Ich trinke ___ Saft. (ein)','einen'],['Ergänzen: Ich brauche ___ Heft. (mein)','mein']
].map(r=>Q(...r));
const readingText='Am Samstag geht Amir in die Stadt. Er braucht einen Rucksack für den Deutschkurs. Im Geschäft sieht er einen schwarzen Rucksack für 35 Euro. Er kauft ihn. Danach sucht er eine Lampe für seinen Schreibtisch. Die Lampe kostet 18 Euro. In der Buchhandlung kauft er ein Wörterbuch und zwei Hefte. Das Wörterbuch kostet 12 Euro. Seine Freundin Lara wartet vor dem Café. Amir bestellt einen Tee, Lara nimmt einen Kaffee. Um vier Uhr fahren sie nach Hause.';
const rd=[['Wann geht Amir in die Stadt?','Am Samstag','Am Montag','Am Freitag'],['Wofür braucht er einen Rucksack?','Für den Deutschkurs','Für den Sport','Für die Reise'],['Welche Farbe hat der Rucksack?','Schwarz','Rot','Blau'],['Was kostet der Rucksack?','35 Euro','18 Euro','12 Euro'],['Was sucht Amir danach?','Eine Lampe','Ein Auto','Eine Jacke'],['Was kostet die Lampe?','18 Euro','35 Euro','12 Euro'],['Was kauft er in der Buchhandlung?','Ein Wörterbuch und zwei Hefte','Drei Bücher','Ein Handy'],['Wo wartet Lara?','Vor dem Café','Im Bus','Zu Hause'],['Was bestellt Amir?','Einen Tee','Einen Kaffee','Ein Wasser'],['Wann fahren sie nach Hause?','Um vier Uhr','Um fünf Uhr','Um sieben Uhr']].map(r=>Q(r[0],r[1],r.slice(2)));
const audio=['Guten Morgen, ich heiße Sara. Heute brauche ich einen Stift und ein Heft. Ich gehe um neun Uhr in den Laden. Der Stift kostet zwei Euro. Das Heft kostet drei Euro. Ich bezahle fünf Euro.',
'Hallo, hier ist Jonas. Ich suche ein Geschenk für meinen Bruder. Er mag Musik. Im Kaufhaus finde ich einen Kopfhörer für zwanzig Euro. Ich kaufe den Kopfhörer und eine Karte. Danach fahre ich mit dem Bus nach Hause.'];
const ls=[['Wie heißt die Frau?','Sara','Lara','Mia'],['Was braucht sie?','Einen Stift und ein Heft','Eine Tasche','Ein Wörterbuch'],['Um wie viel Uhr geht sie in den Laden?','Um neun Uhr','Um acht Uhr','Um zehn Uhr'],['Was kostet das Heft?','Drei Euro','Zwei Euro','Fünf Euro'],['Wie viel bezahlt Sara?','Fünf Euro','Drei Euro','Sieben Euro'],['Für wen sucht Jonas ein Geschenk?','Für seinen Bruder','Für seine Mutter','Für seine Schwester'],['Was mag sein Bruder?','Musik','Sport','Kino'],['Was findet Jonas?','Einen Kopfhörer','Ein Buch','Ein Fahrrad'],['Wie viel kostet der Kopfhörer?','Zwanzig Euro','Zehn Euro','Dreißig Euro'],['Wie fährt Jonas nach Hause?','Mit dem Bus','Mit dem Zug','Zu Fuß']].map((r,i)=>Q(r[0],r[1],r.slice(2),'',i<5?1:2));
const final=[
 ['wort','Was bedeutet Rucksack?','Ryukzak','Kitob','Chiroq'],['wort','Was bedeutet Geschenk?','Sovg‘a','Stol','Chipta'],['wort','Was bedeutet Zeitung?','Gazeta','Daftar','Qalam'],['wort','Was bedeutet Brille?','Ko‘zoynak','Shim','Stul'],['wort','Was bedeutet Fahrrad?','Velosiped','Kompyuter','Mobil telefon'],
 ['grammatik','Er kauft ___ Teppich.','einen','ein','eine'],['grammatik','Sie sieht ___ Kind.','das','der','dem'],['grammatik','Wir suchen ___ Uhr.','eine','einen','ein'],['grammatik','Ich kenne Peter. Ich kenne ___.','ihn','ihm','er'],['grammatik','Ich habe ___ Schlüssel. (Negation)','keinen','keine','kein'],
 ['satzbau','Ordnen: kauft / Lisa / einen Stift','Lisa kauft einen Stift.','Lisa einen Stift kauft.','Kauft Lisa einen Stift.'],['satzbau','Ordnen: die Lampe / wir / brauchen','Wir brauchen die Lampe.','Wir die Lampe brauchen.','Die Lampe wir brauchen.'],['satzbau','Ordnen: findet / er / das Handy (Aussagesatz mit er am Anfang)','Er findet das Handy.','Er das Handy findet.','Findet er das Handy.'],['satzbau','Ordnen: ich / meinen Freund / besuche','Ich besuche meinen Freund.','Ich meinen Freund besuche.','Meinen Freund ich besuche.'],
 ['korrektur','Korrigieren: Ich kaufe ein Stuhl.','Ich kaufe einen Stuhl.','Ich kaufe eine Stuhl.','Ich kaufe der Stuhl.'],['korrektur','Korrigieren: Er liest den Zeitung.','Er liest die Zeitung.','Er liest das Zeitung.','Er liest dem Zeitung.'],['korrektur','Korrigieren: Sie hat einen Fahrrad.','Sie hat ein Fahrrad.','Sie hat eine Fahrrad.','Sie hat den Fahrrad.'],
 ['lesen','Was braucht Amir für seinen Schreibtisch?','Eine Lampe','Eine Hose','Ein Fahrrad'],['lesen','Wie viel kostet das Wörterbuch?','12 Euro','18 Euro','35 Euro'],['lesen','Was nimmt Lara im Café?','Einen Kaffee','Einen Tee','Ein Glas Wasser']
].map(r=>Q(r[1],r[2],r.slice(3),r[0]));
return {words,grammar,exercises:ex,readingText,reading:rd,audio,listening:ls,writing:['Schreiben Sie eine Einkaufsliste und einen Text mit 5–7 Sätzen. Verwenden Sie mindestens fünf verschiedene Akkusativobjekte.','Schreiben Sie eine kurze Nachricht an einen Freund: Was brauchen Sie für den Kurs, was kaufen Sie und was kostet es? 40–60 Wörter.'],speaking:['Was brauchen Sie für Ihren Deutschkurs? Nennen Sie fünf Dinge mit Artikel im Akkusativ.','Was kaufen Sie normalerweise am Wochenende?','Fragen Sie einen Partner, was er für seine Wohnung braucht.','Spielen Sie einen kurzen Dialog im Geschäft: fragen, auswählen und bezahlen.','Beschreiben Sie drei Dinge, die Sie heute nicht kaufen. Verwenden Sie kein/keine/keinen.'],final};
}
w.DBUstoz305Content={sample};
})(typeof window!=='undefined'?window:globalThis);
