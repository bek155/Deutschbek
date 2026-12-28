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
// Original, teacher-approved A1 W-Fragen assignment.
function wfragen(){
 const words=[
 ['wer','kim','','Wer bist du?','Sen kimsan?','___ bist du?','Wer'],
 ['was','nima','','Was machst du?','Nima qilyapsan?','___ machst du?','Was'],
 ['wo','qayerda','','Wo wohnst du?','Qayerda yashaysan?','___ wohnst du?','Wo'],
 ['woher','qayerdan','','Woher kommst du?','Qayerdansan?','___ kommst du?','Woher'],
 ['wohin','qayerga','','Wohin gehst du?','Qayerga ketyapsan?','___ gehst du?','Wohin'],
 ['wann','qachon','','Wann beginnt der Kurs?','Kurs qachon boshlanadi?','___ beginnt der Kurs?','Wann'],
 ['warum','nima uchun','','Warum lernst du Deutsch?','Nima uchun nemis tilini o‘rganyapsan?','___ lernst du Deutsch?','Warum'],
 ['wie','qanday','','Wie heißt du?','Isming nima?','___ heißt du?','Wie'],
 ['wie viel','qancha','','Wie viel kostet das Buch?','Kitob qancha turadi?','___ kostet das Buch?','Wie viel'],
 ['wie viele','nechta','','Wie viele Bücher hast du?','Nechta kitobing bor?','___ Bücher hast du?','Wie viele'],
 ['wie lange','qancha vaqt','','Wie lange dauert der Kurs?','Kurs qancha davom etadi?','___ dauert der Kurs?','Wie lange'],
 ['wie oft','necha marta','','Wie oft lernst du Deutsch?','Nemis tilini qanchalik tez-tez o‘rganasan?','___ lernst du Deutsch?','Wie oft'],
 ['wie spät','soat necha','','Wie spät ist es?','Soat necha bo‘ldi?','___ ist es?','Wie spät'],
 ['wie alt','necha yoshda','','Wie alt bist du?','Necha yoshdasan?','___ bist du?','Wie alt'],
 ['wie groß','bo‘yi qancha','','Wie groß bist du?','Bo‘ying qancha?','___ bist du?','Wie groß'],
 ['wie weit','qancha uzoqlikda','','Wie weit ist der Bahnhof?','Vokzal qancha uzoqlikda?','___ ist der Bahnhof?','Wie weit'],
 ['welcher','qaysi (der)','','Welcher Bus fährt zum Bahnhof?','Qaysi avtobus vokzalga boradi?','___ Bus fährt zum Bahnhof?','Welcher'],
 ['welche','qaysi (die)','','Welche Sprache lernst du?','Qaysi tilni o‘rganyapsan?','___ Sprache lernst du?','Welche'],
 ['welches','qaysi (das)','','Welches Buch liest du?','Qaysi kitobni o‘qiyapsan?','___ Buch liest du?','Welches'],
 ['wen','kimni','','Wen besuchst du?','Kimnikiga mehmonga borasan?','___ besuchst du?','Wen'],
 ['wem','kimga','','Wem hilfst du?','Kimga yordam beryapsan?','___ hilfst du?','Wem'],
 ['heißen','atalmoq','','Ich heiße Ali.','Mening ismim Ali.','Ich ___ Ali.','heiße'],
 ['wohnen','yashamoq','','Ich wohne in Asaka.','Men Asakada yashayman.','Ich ___ in Asaka.','wohne'],
 ['kommen','kelmoq','','Ich komme aus Usbekistan.','Men O‘zbekistondanman.','Ich ___ aus Usbekistan.','komme'],
 ['gehen','bormoq','','Ich gehe zur Schule.','Men maktabga boraman.','Ich ___ zur Schule.','gehe'],
 ['arbeiten','ishlamoq','','Ich arbeite im Hotel.','Men mehmonxonada ishlayman.','Ich ___ im Hotel.','arbeite'],
 ['lernen','o‘rganmoq','','Ich lerne Deutsch.','Men nemis tilini o‘rganyapman.','Ich ___ Deutsch.','lerne'],
 ['kosten','narxi turmoq','','Das Buch kostet zehn Euro.','Kitob o‘n yevro turadi.','Das Buch ___ zehn Euro.','kostet'],
 ['der Beruf','kasb','die Berufe','Was ist dein Beruf?','Kasbing nima?','Was ist dein ___?','Beruf'],
 ['die Telefonnummer','telefon raqami','die Telefonnummern','Wie lautet deine Telefonnummer?','Telefon raqaming nima?','Wie lautet deine ___?','Telefonnummer']
 ].map(([de,uz,plural,example,translation,gap,gapAnswer])=>({de,uz,plural,example,translation,gap:gap+' — '+translation,gapAnswer}));
 const grammar=[
 ['___ heißt du? – Ich heiße Ali.','Wie','Wo','Was'],
 ['___ wohnst du? – In Asaka.','Wo','Wohin','Wann'],
 ['___ kommst du? – Aus Usbekistan.','Woher','Wie','Wer'],
 ['___ gehst du? – Zur Schule.','Wohin','Warum','Woher'],
 ['___ beginnt der Unterricht? – Um 9 Uhr.','Wann','Was','Wer'],
 ['___ lernst du Deutsch? – Weil ich in Deutschland studieren möchte.','Warum','Wo','Wann'],
 ['___ ist das? – Das ist mein Bruder.','Wer','Was','Wie'],
 ['___ ist das? – Das ist ein Buch.','Was','Wer','Wo'],
 ['___ alt bist du? – 20 Jahre alt.','Wie','Wann','Was'],
 ['___ kostet der Stift? – Zwei Euro.','Wie viel','Wie viele','Wie oft'],
 ['___ Geschwister hast du? – Drei.','Wie viele','Wie lange','Wie spät'],
 ['___ dauert der Kurs? – Zwei Stunden.','Wie lange','Wie oft','Wie alt'],
 ['___ spielst du Fußball? – Zweimal pro Woche.','Wie oft','Wie viel','Wie spät'],
 ['___ ist es? – Es ist 10 Uhr.','Wie spät','Wie alt','Wie weit'],
 ['___ Bus fährt zum Bahnhof?','Welcher','Welche','Welches'],
 ['___ Sprache sprichst du?','Welche','Welcher','Welches'],
 ['___ Buch liest du?','Welches','Welcher','Welche'],
 ['___ besuchst du? – Meinen Freund.','Wen','Wem','Wer'],
 ['___ hilfst du? – Meiner Mutter.','Wem','Wen','Was'],
 ['___ arbeitet im Krankenhaus? – Meine Schwester.','Wer','Was','Warum']
 ].map(r=>Q(r[0],r[1],r.slice(2)));
 const ex=[
 ['So‘zlarni tartiblang: du / wohin / heute / gehst (so‘roq gap, vaqt so‘zi oxirida).','Wohin gehst du heute?'],
 ['So‘zlarni tartiblang: der Kurs / wann / beginnt','Wann beginnt der Kurs?'],
 ['So‘zlarni tartiblang: das Ticket / wie viel / kostet','Wie viel kostet das Ticket?'],
 ['So‘zlarni tartiblang: Deutsch / warum / du / lernst','Warum lernst du Deutsch?'],
 ['So‘zlarni tartiblang: sie / wie oft / arbeitet (sie = u ayol)','Wie oft arbeitet sie?'],
 ['Xatoni tuzating: Wo du wohnst?','Wo wohnst du?'],
 ['Xatoni tuzating: Wie du heißt?','Wie heißt du?'],
 ['Xatoni tuzating: Wohin kommst du? — Aus Deutschland.','Woher kommst du?'],
 ['Xatoni tuzating: Wann der Unterricht beginnt?','Wann beginnt der Unterricht?'],
 ['Xatoni tuzating: Wie viele kostet das Buch?','Wie viel kostet das Buch?'],
 ['So‘roq gap tuzing (du): Ich wohne in Asaka. — yashash joyi haqida so‘rang.','Wo wohnst du?'],
 ['So‘roq gap tuzing (du): Ich komme aus Usbekistan. — kelib chiqishi haqida so‘rang.','Woher kommst du?'],
 ['So‘roq gap tuzing (du): Ich gehe zum Bahnhof. — yo‘nalish haqida so‘rang.','Wohin gehst du?'],
 ['So‘roq gap tuzing: Der Kurs dauert 90 Minuten. — davomiyligi haqida so‘rang.','Wie lange dauert der Kurs?'],
 ['So‘roq gap tuzing (du): Ich lerne Deutsch, weil ich in Deutschland studieren möchte. — sababi haqida so‘rang.','Warum lernst du Deutsch?'],
 ['Nemischaga tarjima (du; heißen): Isming nima?','Wie heißt du?'],
 ['Nemischaga tarjima (du): Qayerda ishlaysan?','Wo arbeitest du?'],
 ['Nemischaga tarjima (du; gehen; heute oxirida): Bugun qayerga borasan?','Wohin gehst du heute?'],
 ['Nemischaga tarjima (du): Nechta kitobing bor?','Wie viele Bücher hast du?'],
 ['Nemischaga tarjima (du): Nima uchun nemis tilini o‘rganyapsan?','Warum lernst du Deutsch?']
 ].map(r=>Q(r[0],r[1]));
 const readingText='Hallo! Ich heiße Leyla. Ich bin 20 Jahre alt und komme aus Usbekistan. Jetzt wohne ich in Leipzig. Von Montag bis Freitag besuche ich einen Deutschkurs. Der Kurs beginnt um neun Uhr und dauert zwei Stunden. Ich fahre mit dem Bus zur Sprachschule. Am Samstag gehe ich mit meiner Freundin Anna in die Bibliothek. Ich lerne Deutsch, weil ich in Deutschland eine Ausbildung machen möchte. Für meinen Kurs kaufe ich ein Wörterbuch. Es kostet 15 Euro.';
 const reading=[
 ['Wie alt ist Leyla?','20','22','19'],
 ['Woher kommt sie?','Usbekistan','Deutschland','Österreich'],
 ['Wo wohnt sie jetzt?','Leipzig','Berlin','Bonn'],
 ['Was besucht sie?','Einen Deutschkurs','Einen Sportkurs','Eine Universität'],
 ['Wann beginnt der Kurs?','Um 9 Uhr','Um 10 Uhr','Um 8 Uhr'],
 ['Wie lange dauert der Kurs?','2 Stunden','3 Stunden','1 Stunde'],
 ['Wohin geht Leyla am Samstag?','In die Bibliothek','Ins Kino','Zur Arbeit'],
 ['Wie heißt ihre Freundin?','Anna','Maria','Julia'],
 ['Warum lernt Leyla Deutsch?','Für eine Ausbildung','Für eine Reise','Für den Sport'],
 ['Wie viel kostet das Wörterbuch?','15 Euro','10 Euro','20 Euro']
 ].map(r=>Q(r[0],r[1],r.slice(2)));
 const audio=[
 'Guten Tag! Ich heiße Max Weber. Ich bin 24 Jahre alt und komme aus Österreich. Ich wohne in Berlin und arbeite in einem Hotel. Ich beginne um acht Uhr. Ich fahre mit der U-Bahn zur Arbeit.',
 'Hallo Aylin! Hier ist Felix. Unser Deutschkurs ist heute um 16 Uhr in Raum 12. Er dauert 90 Minuten. Bring bitte zwei Hefte mit. Nach dem Kurs gehe ich zum Supermarkt. Ruf mich bitte an.'
 ];
 const listening=[
 ['Wie heißt der Mann?','Max Weber','Paul Müller','Felix Klein'],
 ['Wie alt ist er?','24 Jahre','20 Jahre','22 Jahre'],
 ['Woher kommt er?','Österreich','Deutschland','Italien'],
 ['Wo arbeitet er?','In einem Hotel','In einer Schule','In einer Bank'],
 ['Wann beginnt er?','Um 8 Uhr','Um 7 Uhr','Um 9 Uhr'],
 ['Wann beginnt der Deutschkurs?','Um 16 Uhr','Um 15 Uhr','Um 18 Uhr'],
 ['In welchem Raum ist der Kurs?','Raum 12','Raum 20','Raum 10'],
 ['Wie lange dauert der Kurs?','90 Minuten','60 Minuten','45 Minuten'],
 ['Wie viele Hefte soll Aylin mitbringen?','Zwei','Drei','Vier'],
 ['Wohin geht Felix nach dem Kurs?','Zum Supermarkt','Zum Bahnhof','Ins Kino']
 ].map((r,i)=>Q(r[0],r[1],r.slice(2),'',i<5?1:2));
 const writing=[
 'Aufgabe 1 – Ein neuer Kursteilnehmer. Kursingizga yangi o‘quvchi keldi. Unga 10 ta nemischa so‘roq gap yozing. Quyidagi so‘roq so‘zlaridan foydalaning: wie, wer, was, wo, woher, wohin, wann, warum, wie alt, wie viele.',
 'Aufgabe 2 – Ein Interview. Ikki kishining ilk tanishuvi haqida 12–16 qatordan iborat dialog yozing. Kamida 6 ta turli so‘roq so‘zini ishlating.'
 ];
 const speaking=[
 'Sich vorstellen: ismingiz, yoshingiz, yashash joyingiz haqida nemis tilida gapiring.',
 'Ein Interview: boshqa o‘quvchiga 5 ta turli nemischa so‘roq gap bering.',
 'Im Geschäft: mahsulot narxi va miqdori haqida savollar bering.',
 'In der Stadt: wo, woher va wohin yordamida 3 ta savol tuzing.',
 'Freies Sprechen: warum, wann, wie oft va wie lange yordamida nemis tilini o‘rganishingiz haqida suhbatlashing.'
 ];
 const final=[
 ['wort','Woher so‘zining tarjimasi?','Qayerdan','Qayerga','Qayerda'],
 ['wort','Wie oft qanday tarjima qilinadi?','Necha marta','Qancha vaqt','Qancha pul'],
 ['wort','Wen nimani anglatadi?','Kimni','Kimga','Kim'],
 ['wort','Welches qaysi artikldagi ot bilan bosh kelishikda ishlatiladi?','das','der','die'],
 ['wort','Warum so‘zining tarjimasi?','Nima uchun','Qachon','Qanday'],
 ['grammatik','___ fährst du? – Nach Berlin.','Wohin','Woher','Wo'],
 ['grammatik','___ kostet das Handy? – 200 Euro.','Wie viel','Wie viele','Wie oft'],
 ['grammatik','___ kommt heute? – Mein Freund.','Wer','Wem','Wen'],
 ['grammatik','___ Uhr ist es? – 12 Uhr.','Wie viel','Wie viele','Wie spät'],
 ['grammatik','___ Tasche kaufst du?','Welche','Welches','Welcher'],
 ['satzbau','To‘g‘ri so‘roq gapni tanlang: du / wann / kommst','Wann kommst du?','Du wann kommst?','Kommst wann du?'],
 ['satzbau','To‘g‘ri so‘roq gapni tanlang: viel / Auto / wie / kostet / das','Wie viel kostet das Auto?','Wie das Auto viel kostet?','Wie viel das Auto kostet?'],
 ['satzbau','To‘g‘ri so‘roq gapni tanlang: arbeitet / wo / dein Vater','Wo arbeitet dein Vater?','Wo dein Vater arbeitet?','Arbeitet wo dein Vater?'],
 ['satzbau','To‘g‘ri so‘roq gapni tanlang: du / warum / lachst','Warum lachst du?','Warum du lachst?','Du warum lachst?'],
 ['korrektur','Xatoni tuzating: Woher wohnst du?','Wo wohnst du?','Wohin wohnst du?','Wann wohnst du?'],
 ['korrektur','Xatoni tuzating: Wie du heißt?','Wie heißt du?','Wie heißen du?','Wie du heißen?'],
 ['korrektur','Xatoni tuzating: Wie viele kostet das Ticket?','Wie viel kostet das Ticket?','Wie lange kostet das Ticket?','Wie oft kostet das Ticket?'],
 ['lesen','An welchen Tagen besucht Leyla den Deutschkurs?','Von Montag bis Freitag','Nur am Samstag','Am Sonntag'],
 ['lesen','Wie fährt sie zur Sprachschule?','Mit dem Bus','Mit dem Zug','Mit dem Fahrrad'],
 ['lesen','Was kauft sie für ihren Kurs?','Ein Wörterbuch','Ein Handy','Einen Computer']
 ].map(r=>Q(r[1],r[2],r.slice(3),r[0]));
 return {words,grammar,exercises:ex,readingText,reading,audio,listening,writing,speaking,final};
}
w.DBUstoz305Content={sample,wfragen};
})(typeof window!=='undefined'?window:globalThis);
