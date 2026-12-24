/* Deutschbek — independent, original C1 course; topic alignment only. */
(function(){
'use strict';
const stoppers=[];
function createChapter(config){
const chapter=config?config.number:1,chapterTitle=config?config.title:'Alltägliches',chapterLabel='Kapitel '+chapter;
// Vocabulary: German | Uzbek | approximate Uzbek pronunciation. No textbook text is reproduced.
let lessons = [
{
group:'Auftakt', title:'Alltag zwischen Routine und Veränderung', uz:'Odat va o‘zgarish orasidagi kundalik hayot',
text:'Unser Alltag besteht aus Gewohnheiten, die uns Orientierung geben und Entscheidungen erleichtern. Doch gerade das Vertraute kann dazu führen, dass wir Veränderungen kaum noch wahrnehmen. Wer jeden Morgen denselben Weg nimmt, bemerkt möglicherweise erst spät, wie sich die Umgebung wandelt. Ein bewusster Bruch mit der Routine muss nicht spektakulär sein: Schon ein anderer Arbeitsweg oder ein Gespräch mit einem unbekannten Menschen kann den Blickwinkel erweitern. Entscheidend ist, Gewohnheiten nicht grundsätzlich abzulehnen, sondern ihren Nutzen regelmäßig zu hinterfragen. So lässt sich Stabilität mit Offenheit verbinden.',
translation:'Kundalik hayotimiz yo‘nalish beradigan va qarorlarni osonlashtiradigan odatlardan iborat. Ammo aynan tanish narsalar o‘zgarishlarni deyarli sezmay qolishimizga sabab bo‘lishi mumkin. Kim har kuni ertalab bir xil yo‘ldan yursa, atrof qanday o‘zgarayotganini kech sezishi mumkin. Odatdan ongli ravishda chekinish ajoyib hodisa bo‘lishi shart emas: boshqa yo‘ldan ishga borish yoki notanish inson bilan suhbat ham dunyoqarashni kengaytirishi mumkin. Asosiysi odatlarni butunlay rad etish emas, ularning foydasini muntazam tekshirishdir. Shu tariqa barqarorlik va ochiqlikni birlashtirish mumkin.',
analysis:'Muallif odatlarning ikki tomonini ko‘rsatadi: ular vaqtni tejaydi, biroq kuzatuvchanlikni kamaytirishi mumkin. „Wer …, der …“ tuzilmasida der tushirib qoldirilishi mumkin; „nicht …, sondern …“ qarama-qarshi tuzatishni ifodalaydi. „So lässt sich … verbinden“ Passiversatz bo‘lib, imkoniyatni bildiradi.',
opinion:'Meines Erachtens ist Routine unverzichtbar, sofern sie bewusst gestaltet wird. Gerade kleine Abweichungen können verhindern, dass der Alltag zur bloßen Wiederholung wird.', opinionUz:'Menimcha, odat ongli shakllantirilsa, juda zarur. Aynan kichik o‘zgarishlar kundalik hayotning shunchaki takrorga aylanishini oldini oladi.',
words:`die Gewohnheit|odat|dii gevoonhayt
die Orientierung|yo‘nalish topish|dii orientiirung
vertraut|tanish, yaqin|fertraut
wahrnehmen|sezmoq, idrok etmoq|vaarnemen
der Blickwinkel|nuqtayi nazar|der blikvinkel
der Bruch|uzilish|der brux
spektakulär|hayratlanarli|shpektakuleer
hinterfragen|tanqidiy tekshirmoq|hinterfragen
die Stabilität|barqarorlik|dii shtabilitet
die Offenheit|ochiqlik|dii offenhayt
bewusst|ongli|bevust
der Wandel|o‘zgarish jarayoni|der vandel
die Abweichung|chekinish, og‘ish|dii apvayxung
unverzichtbar|voz kechib bo‘lmaydigan|unfertsixbaar
sofern|sharti bilan|zofern
bloß|shunchaki|blooss
regelmäßig|muntazam|reegelmeesig
erweitern|kengaytirmoq|ervaytern`,
ex:[['Fassen Sie die Kernaussage in einem Satz zusammen.','Asosiy fikrni bir gapda ifodalang.','Gewohnheiten geben Sicherheit, sollten aber bewusst hinterfragt werden, damit Offenheit für Veränderungen erhalten bleibt.'],['Nennen Sie einen Vorteil und einen Nachteil von Routinen.','Bitta foyda va bitta kamchilikni ayting.','Routinen entlasten uns bei Entscheidungen; sie können jedoch unsere Aufmerksamkeit für Veränderungen einschränken.'],['Formulieren Sie „Man kann Stabilität mit Offenheit verbinden“ ohne „man“.','man ishlatmasdan qayta tuzing.','Stabilität lässt sich mit Offenheit verbinden.'],['Worin besteht der Unterschied zwischen einer Gewohnheit und einem Zwang?','Odat va majburiyat farqini izohlang.','Eine Gewohnheit ist ein wiederkehrendes Verhalten, während ein Zwang den Handlungsspielraum erheblich einschränkt.'],['Beschreiben Sie eine Routine, die Sie verändern möchten, und begründen Sie Ihre Wahl.','O‘zgartirmoqchi bo‘lgan odatingiz va sababini yozing.','Ich möchte morgens nicht sofort auf mein Handy schauen, sondern zunächst meinen Tag planen. Dadurch gewinne ich mehr Ruhe und Konzentration.']]
},
{
group:'Auftakt',title:'Die Kunst, Prioritäten zu setzen',uz:'Ustuvorliklarni belgilash san’ati',
text:'Nicht alles, was dringend erscheint, ist tatsächlich wichtig. Im beruflichen wie im privaten Alltag konkurrieren zahlreiche Anforderungen um unsere Aufmerksamkeit. Wer lediglich auf äußere Erwartungen reagiert, verliert leicht die eigenen Ziele aus dem Blick. Eine nachhaltige Planung setzt daher voraus, dass wir zwischen Verpflichtungen und selbst gewählten Aufgaben unterscheiden. Dabei ist es hilfreich, Puffer einzubauen: Unvorhergesehenes gehört zum Leben. Ein durchgetakteter Kalender vermittelt zwar das Gefühl von Kontrolle, lässt jedoch kaum Raum für spontane Begegnungen. Produktivität sollte folglich nicht allein an der Anzahl erledigter Aufgaben gemessen werden, sondern auch daran, ob die wesentlichen Ziele erreicht wurden.',
translation:'Shoshilinch ko‘ringan hamma narsa ham muhim emas. Kasbiy va shaxsiy hayotda ko‘plab talablar e’tiborimiz uchun raqobatlashadi. Faqat tashqi kutuvlarga javob qaytaradigan inson o‘z maqsadlarini osongina yo‘qotib qo‘yadi. Shu sababli barqaror rejalashtirish majburiyatlar va o‘zi tanlagan vazifalarni farqlashni talab qiladi. Zaxira vaqt ajratish foydalidir: kutilmagan hodisalar hayotning bir qismi. Juda tig‘iz taqvim nazorat hissini bersa-da, tasodifiy uchrashuvlarga oz joy qoldiradi. Demak, samaradorlik faqat bajarilgan vazifalar soni bilan emas, muhim maqsadlarga erishish bilan ham o‘lchanishi kerak.',
analysis:'„zwar …, jedoch …“ yon berish va zidlikni bog‘laydi. „daran, ob …“ predlogli obyektning ergash gapga ishorasi. Matn shoshilinchlikni muhimlikdan ajratadi; folglich xulosani bildiradi.',
opinion:'Ich halte einen flexiblen Tagesplan für sinnvoller als eine lückenlose Terminliste. Wer regelmäßig Prioritäten überprüft, kann auch unter Druck handlungsfähig bleiben.',opinionUz:'Men moslashuvchan kun rejasini bo‘shliqsiz jadvaldan ma’qul ko‘raman. Ustuvorliklarni muntazam tekshirgan inson bosim ostida ham harakat qila oladi.',
words:`dringend|shoshilinch|dringent
die Anforderung|talab|dii anforderung
konkurrieren|raqobatlashmoq|konkurriiren
lediglich|faqatgina|leediglih
die Erwartung|kutuv|dii ervartung
die Verpflichtung|majburiyat|dii ferpflichtung
voraussetzen|shart qilib qo‘ymoq|forauszetsen
unterscheiden|farqlamoq|untershayden
der Puffer|zaxira vaqt|der puffer
unvorhergesehen|kutilmagan|unforhergezeen
durchgetaktet|tig‘iz rejalashtirilgan|durxgetaktet
vermitteln|yetkazmoq, uyg‘otmoq|fermitteln
spontan|oldindan rejasiz|shpontaan
folglich|demak, natijada|folglix
erledigen|bajarib tugatmoq|erleedigen
wesentlich|muhim, asosiy|veezentlih
lückenlos|bo‘shliqsiz|lyukkenloos
handlungsfähig|harakatga qodir|handlungsfeehig`,
ex:[['Was kritisiert der Text an einem vollständig verplanten Tag?','To‘liq band kunning nimasi tanqid qilinadi?','Ein solcher Tag lässt kaum Raum für unerwartete Ereignisse und spontane Begegnungen.'],['Erklären Sie „dringend“ und „wichtig“ anhand eines eigenen Beispiels.','Ikki so‘zni misol bilan farqlang.','Eine Nachricht kann dringend sein, während die langfristige Vorbereitung auf eine Prüfung wichtiger ist.'],['Verbinden Sie: Der Kalender ist voll. Ich plane trotzdem eine Pause ein.','zwar … jedoch bilan bog‘lang.','Der Kalender ist zwar voll, jedoch plane ich eine Pause ein.'],['Was bedeutet „aus dem Blick verlieren“?','Iborani nemischada tushuntiring.','Etwas nicht mehr ausreichend beachten oder sich nicht mehr daran orientieren.'],['Schreiben Sie drei Regeln für eine nachhaltige Tagesplanung.','Barqaror rejalashtirish uchun uch qoida yozing.','Ich setze höchstens drei zentrale Ziele, reserviere Zeit für Pausen und überprüfe am Abend, welche Aufgaben wirklich notwendig waren.']]
},
{
group:'Modul 1 · Zeitgefühl',title:'Warum Zeit subjektiv vergeht',uz:'Nega vaqt turlicha his qilinadi?',
text:'Eine Stunde bleibt objektiv eine Stunde, subjektiv kann sie jedoch sehr unterschiedlich erlebt werden. Beim Warten richtet sich die Aufmerksamkeit häufig auf den Zeitverlauf, sodass bereits wenige Minuten lang erscheinen. Wer in eine anspruchsvolle Tätigkeit vertieft ist, nimmt die verstreichende Zeit hingegen kaum wahr. Rückblickend können abwechslungsreiche Tage wiederum länger wirken, weil zahlreiche Erinnerungen entstanden sind. Diese scheinbar widersprüchlichen Erfahrungen verdeutlichen, dass Zeitempfinden vom jeweiligen Kontext abhängt. Statt ständig mehr Aufgaben in denselben Zeitraum zu pressen, könnte es sinnvoll sein, einzelne Erfahrungen intensiver wahrzunehmen.',
translation:'Bir soat obyektiv jihatdan bir soatligicha qoladi, lekin subyektiv tarzda turlicha kechadi. Kutishda e’tibor ko‘pincha vaqt oqimiga qaratiladi, shuning uchun bir necha daqiqa ham uzoq tuyuladi. Murakkab faoliyatga sho‘ng‘igan inson esa o‘tib borayotgan vaqtni deyarli sezmaydi. Ortga nazar tashlaganda xilma-xil kunlar uzoqroq tuyulishi mumkin, chunki ko‘plab xotiralar paydo bo‘lgan. Bir-biriga ziddek ko‘ringan tajribalar vaqt hissi vaziyatga bog‘liqligini ko‘rsatadi. Bir xil muddatga yanada ko‘proq vazifa joylash o‘rniga ayrim tajribalarni chuqurroq his etish foydali bo‘lishi mumkin.',
analysis:'Matn hozirgi va retrospektiv vaqt hissini farqlaydi. „sodass“ natija bildiruvchi ergash gapni boshlaydi, fe’l oxirida. „hingegen“ zidlikni, „wiederum“ qayta solishtirishni anglatadi. „statt … zu“ muqobil harakatni ko‘rsatadi.',
opinion:'Der subjektive Wert der Zeit hängt für mich weniger von ihrer Länge als von der Qualität der Erlebnisse ab. Deshalb möchte ich nicht jede freie Minute verplanen.',opinionUz:'Men uchun vaqtning subyektiv qiymati davomiyligidan ko‘ra tajribalar sifatiga bog‘liq. Shu sababli har bir bo‘sh daqiqani band qilishni istamayman.',
words:`das Zeitempfinden|vaqtni his etish|das tsaytempfinden
objektiv|xolis, obyektiv|obyektiif
subjektiv|subyektiv|zubyektiif
der Zeitverlauf|vaqt oqimi|der tsaytferlauf
anspruchsvoll|yuqori talab qiladigan|anshpruxsfol
vertieft|sho‘ng‘igan|fertiift
verstreichen|o‘tib ketmoq (vaqt)|fershtrayxen
hingegen|aksincha|hingeegen
rückblickend|ortga nazar tashlab|ryukblikent
abwechslungsreich|xilma-xil|apvekslungsrayx
die Erinnerung|xotira|dii erinnerung
scheinbar|ko‘rinishidan shunday, aslida emas|shaynbar
widersprüchlich|ziddiyatli|viidershpryuxlih
verdeutlichen|yaqqol tushuntirmoq|ferdoytlixen
der Kontext|kontekst, vaziyat|der kontekst
der Zeitraum|vaqt oralig‘i|der tsaytraum
intensiv|chuqur, jadal|intenziif
verplanen|vaqtni to‘liq band qilmoq|ferplaanen`,
ex:[['Vergleichen Sie Wartezeit und die Zeit während einer interessanten Tätigkeit.','Kutish va qiziqarli mashg‘ulotdagi vaqtni taqqoslang.','Beim Warten achtet man auf jede Minute; bei einer fesselnden Tätigkeit tritt die Zeit in den Hintergrund.'],['Warum können abwechslungsreiche Tage im Rückblick lang erscheinen?','Nega xilma-xil kunlar xotirada uzun ko‘rinadi?','Weil mehr unterschiedliche Eindrücke und Erinnerungen vorhanden sind.'],['Verbinden Sie: Ich konzentriere mich auf die Aufgabe. Ich vergesse die Zeit.','sodass bilan birlashtiring.','Ich konzentriere mich auf die Aufgabe, sodass ich die Zeit vergesse.'],['Formulieren Sie eine Alternative mit „statt … zu“.','statt … zu orqali muqobil taklif qiling.','Statt jede Minute zu verplanen, sollte man sich auf ausgewählte Tätigkeiten konzentrieren.'],['Erklären Sie eine persönliche Erfahrung mit subjektiver Zeit.','Shaxsiy tajribangizni tushuntiring.','Während einer Zugverspätung kam mir eine halbe Stunde sehr lang vor. Im Gespräch mit einem Freund verging dieselbe Zeit wie im Flug.']]
},
{
group:'Modul 1 · Zeitgefühl',title:'Zeitdruck und Entschleunigung',uz:'Vaqt bosimi va sur’atni sekinlashtirish',
text:'Beschleunigung gilt vielfach als Zeichen des Fortschritts: Nachrichten erreichen uns unverzüglich, Bestellungen kommen schneller an, Termine lassen sich digital koordinieren. Dennoch entsteht aus gewonnener Zeit nicht automatisch mehr Freizeit. Häufig werden die frei gewordenen Zeitfenster sofort mit zusätzlichen Verpflichtungen gefüllt. Entschleunigung bedeutet keineswegs, jede technische Errungenschaft abzulehnen. Vielmehr geht es darum, den eigenen Rhythmus zu bestimmen und bewusst Grenzen zu setzen. Wer ständig erreichbar ist, sollte sich fragen, ob diese Verfügbarkeit tatsächlich erforderlich ist. Individuelle Entscheidungen reichen allerdings nicht aus, wenn am Arbeitsplatz permanente Erreichbarkeit vorausgesetzt wird. Auch Organisationen tragen Verantwortung für eine gesunde Zeitkultur.',
translation:'Tezlashuv ko‘pincha taraqqiyot belgisi sanaladi: xabarlar darhol yetib keladi, buyurtmalar tezroq keladi, uchrashuvlar raqamli muvofiqlashtiriladi. Shunga qaramay, tejalgan vaqt avtomatik ravishda bo‘sh vaqtga aylanmaydi. Bo‘shagan davrlar tezda qo‘shimcha majburiyatlarga to‘ldiriladi. Sur’atni sekinlashtirish texnik yutuqlarni rad etish degani emas. Aksincha, o‘z ritmini belgilash va chegaralarni ongli qo‘yishdir. Doim aloqada bo‘lgan kishi bu haqiqatan zarurmi deb so‘rashi kerak. Ammo ish joyida doimiy aloqada bo‘lish talab qilinsa, shaxsiy qarorlar yetarli emas. Tashkilotlar ham sog‘lom vaqt madaniyati uchun mas’ul.',
analysis:'„dennoch“ kutilmagan zid natija. „keineswegs … vielmehr“ noto‘g‘ri tushunchani tuzatadi. „wenn …“ shartni bildiradi. Muammo shaxs va tashkilot darajasida tahlil qilinadi.',
opinion:'Meiner Ansicht nach muss Entschleunigung nicht im Widerspruch zu Leistung stehen. Erst klare Erholungszeiten ermöglichen langfristig konzentriertes Arbeiten.',opinionUz:'Menimcha, sekinlashish samaradorlikka zid bo‘lishi shart emas. Aniq dam olish vaqtlari uzoq muddat diqqat bilan ishlashni ta’minlaydi.',
words:`der Zeitdruck|vaqt bosimi|der tsaytdruk
die Beschleunigung|tezlashuv|dii beshloynigung
die Entschleunigung|sur’atni sekinlashtirish|dii entshloynigung
der Fortschritt|taraqqiyot|der fortshrit
unverzüglich|darhol|unfertsyuglih
koordinieren|muvofiqlashtirmoq|koordiniiren
das Zeitfenster|vaqt bo‘shlig‘i|das tsaytfenster
die Errungenschaft|yutuq|dii errungenshaft
keineswegs|aslo|kaynesveeks
vielmehr|aksincha, to‘g‘rirog‘i|fiilmeer
der Rhythmus|ritm|der ritmus
die Verfügbarkeit|mavjudlik|dii ferfyugbarkayt
erforderlich|zarur|erforderlih
permanent|doimiy|permanent
die Erreichbarkeit|aloqada bo‘lish imkoniyati|dii errayxbarkayt
die Verantwortung|mas’uliyat|dii ferantwortung
die Erholung|dam olish, tiklanish|dii erholung
langfristig|uzoq muddatli|langfristig`,
ex:[['Worin liegt das Paradox der Beschleunigung?','Tezlashuv paradoksi nimada?','Obwohl technische Mittel Zeit sparen, füllen wir die gewonnene Zeit häufig mit weiteren Aufgaben.'],['Wer trägt laut Text Verantwortung für die Zeitkultur?','Vaqt madaniyatiga kim mas’ul?','Sowohl einzelne Menschen als auch Arbeitgeber und Organisationen.'],['Verbinden Sie: Die Technik spart Zeit. Wir haben nicht mehr Freizeit.','dennoch yordamida bog‘lang.','Die Technik spart Zeit; dennoch haben wir nicht automatisch mehr Freizeit.'],['Erläutern Sie „permanente Erreichbarkeit“.','Iborani izohlang.','Damit ist die Erwartung gemeint, jederzeit auf Anrufe oder Nachrichten reagieren zu können.'],['Entwerfen Sie zwei Regeln für den Umgang mit beruflichen Nachrichten.','Ish xabarlari uchun ikki qoida tuzing.','Außerhalb der Arbeitszeit sollten nur Notfälle beantwortet werden. Darüber hinaus braucht jedes Team feste Zeitfenster für konzentrierte Arbeit.']]
},
{
group:'Modul 2 · Vereine heute',title:'Ehrenamt und gesellschaftlicher Zusammenhalt',uz:'Ko‘ngillilik va jamiyat birdamligi',
text:'Vereine bieten Menschen die Möglichkeit, gemeinsame Interessen unabhängig von Herkunft und Beruf zu verfolgen. Über regelmäßige Begegnungen entstehen Kontakte, die im Alltag sonst kaum zustande kämen. Besonders ehrenamtlich Engagierte übernehmen Aufgaben, ohne dafür eine finanzielle Gegenleistung zu erwarten. Dieses Engagement stärkt den gesellschaftlichen Zusammenhalt, sofern sich neue Mitglieder willkommen fühlen. Allerdings stehen viele Vereine vor der Herausforderung, Nachwuchs zu gewinnen und Verantwortung gerecht zu verteilen. Starre Strukturen können abschreckend wirken. Flexible Möglichkeiten der Mitarbeit und transparente Entscheidungen tragen dazu bei, dass sich auch Menschen mit wenig Freizeit beteiligen.',
translation:'Uyushmalar kelib chiqish va kasbdan qat’i nazar umumiy qiziqishlar bilan shug‘ullanish imkonini beradi. Muntazam uchrashuvlar orqali odatda yuzaga kelmaydigan aloqalar paydo bo‘ladi. Ko‘ngilli faol insonlar moliyaviy mukofot kutmasdan vazifalarni oladilar. Yangi a’zolar o‘zini xush kelgan deb his qilsa, bu faoliyat jamiyat birdamligini kuchaytiradi. Ammo ko‘p uyushmalar yangi avlodni jalb etish va mas’uliyatni adolatli taqsimlash muammosiga duch keladi. Qotib qolgan tuzilmalar odamlarni cho‘chitishi mumkin. Moslashuvchan ishtirok va shaffof qarorlar bo‘sh vaqti oz insonlarni ham jalb qiladi.',
analysis:'„unabhängig von“ Dativ bilan keladi. „zustande kommen“ yuzaga kelmoq degani. „ohne … zu“ bajarilmagan qo‘shimcha harakatni ifodalaydi. „sofern“ shart: hamjihatlik a’zolarning qabul qilinishiga bog‘liq.',
opinion:'Vereine sind aus meiner Sicht wichtige Orte demokratischer Teilhabe. Sie sollten allerdings darauf achten, dass Verantwortung nicht dauerhaft bei wenigen Personen bleibt.',opinionUz:'Men uchun uyushmalar demokratik ishtirokning muhim joylari. Biroq mas’uliyat doim bir nechta inson zimmasida qolmasligiga e’tibor qilish kerak.',
words:`der Verein|uyushma, klub|der ferayn
das Ehrenamt|ko‘ngilli jamoat faoliyati|das eerenamt
der Zusammenhalt|birdamlik|der tsuzammenhalt
die Herkunft|kelib chiqish|dii heerkunft
zustande kommen|yuzaga kelmoq|tsushtande kommen
engagiert|faol, fidoyi|angajiirt
die Gegenleistung|evaziga xizmat yoki haq|dii geegenlaystung
das Mitglied|a’zo|das mitgliit
die Herausforderung|murakkab vazifa|dii herausforderung
der Nachwuchs|yosh avlod, yangi a’zolar|der naaxvuxs
gerecht|adolatli|gereht
starr|qotib qolgan|shtar
abschreckend|cho‘chituvchi|apshrekent
die Mitarbeit|hamkorlik, ishtirok|dii mitarbayt
transparent|shaffof|transparent
sich beteiligen|ishtirok etmoq|zih betayligen
die Teilhabe|jamiyatdagi ishtirok|dii taylhaabe
dauerhaft|uzoq davom etadigan|dauerhaft`,
ex:[['Welchen gesellschaftlichen Nutzen haben Vereine?','Uyushmalar jamiyatga qanday foyda beradi?','Sie schaffen Begegnungen, ermöglichen Teilhabe und stärken den Zusammenhalt.'],['Warum könnten starre Strukturen problematisch sein?','Qotib qolgan tuzilmalar nega muammo?','Sie erschweren Menschen mit unterschiedlichen Lebenssituationen die Mitarbeit.'],['Ergänzen Sie: Ehrenamtliche arbeiten, ohne …','ohne … zu shaklida davom ettiring.','Ehrenamtliche arbeiten, ohne eine finanzielle Gegenleistung zu erwarten.'],['Was bedeutet es, Verantwortung gerecht zu verteilen?','Mas’uliyatni adolatli taqsimlashni izohlang.','Aufgaben werden so aufgeteilt, dass nicht einzelne Personen übermäßig belastet werden.'],['Wie könnte ein Verein junge Mitglieder gewinnen?','Uyushma yoshlarni qanday jalb qilishi mumkin?','Durch flexible Projekte, digitale Kommunikation und die Möglichkeit, eigene Ideen umzusetzen.']]
},
{
group:'Modul 2 · Vereine heute',title:'Mitbestimmen statt nur teilnehmen',uz:'Faqat qatnashish emas, qaror qabul qilishda ishtirok',
text:'Eine Mitgliedschaft allein garantiert noch keine wirkliche Beteiligung. Wenn Entscheidungen ausschließlich von einem kleinen Vorstand getroffen werden, fühlen sich andere Mitglieder möglicherweise übergangen. Mitbestimmung setzt voraus, dass Informationen rechtzeitig zugänglich sind und Vorschläge ernst genommen werden. Online-Abstimmungen können die Teilnahme erleichtern, dürfen aber diejenigen nicht ausschließen, die weniger technikaffin sind. Zudem sollte eine lebendige Vereinskultur Raum für unterschiedliche Meinungen lassen. Konflikte sind nicht zwangsläufig ein Zeichen des Scheiterns; konstruktiv ausgetragen, können sie sogar Verbesserungen anstoßen. Entscheidend ist, dass Regeln nachvollziehbar sind und die Beteiligten respektvoll miteinander umgehen.',
translation:'Faqat a’zolik haqiqiy ishtirokni kafolatlamaydi. Qarorlar faqat kichik boshqaruv tomonidan qabul qilinsa, boshqa a’zolar o‘zlarini e’tiborsiz his qilishlari mumkin. Birgalikda qaror qilish axborot o‘z vaqtida mavjud bo‘lishini va takliflar jiddiy qabul qilinishini talab qiladi. Onlayn ovoz berish qatnashishni osonlashtirishi mumkin, ammo texnologiyaga kamroq moyil kishilarni chetda qoldirmasligi kerak. Faol uyushma turli fikrlarga joy berishi lozim. Nizolar doim muvaffaqiyatsizlik belgisi emas; konstruktiv hal etilsa, o‘zgarishlarni boshlab beradi. Qoidalar tushunarli va odamlar bir-biriga hurmatli bo‘lishi muhim.',
analysis:'„ausschließlich“ cheklov. „diejenigen, die …“ ko‘rsatish olmoshi + nisbiy gap. „konstruktiv ausgetragen“ qisqartirilgan shartli Partizip konstruktsiyasi; „wenn sie konstruktiv ausgetragen werden“ bilan kengaytiriladi.',
opinion:'Ich würde digitale und persönliche Abstimmungen kombinieren, damit möglichst viele Mitglieder mitwirken können. Transparenz ist dabei wichtiger als reine Geschwindigkeit.',opinionUz:'Imkon qadar ko‘p a’zo ishtirok etishi uchun raqamli va yuzma-yuz ovoz berishni birlashtirgan bo‘lardim. Bunda shaffoflik tezlikdan muhimroq.',
words:`die Mitgliedschaft|a’zolik|dii mitgliitshaft
die Mitbestimmung|qaror qabul qilishda ishtirok|dii mitbeshtimmung
ausschließlich|faqat|ausshliislih
der Vorstand|boshqaruv kengashi|der forshtant
übergehen|e’tiborsiz qoldirmoq|yubergeen
zugänglich|foydalanish mumkin bo‘lgan|tsugeenglih
der Vorschlag|taklif|der forshlaag
die Abstimmung|ovoz berish|dii apshtimmung
technikaffin|texnikaga moyil|technikafiin
ausschließen|chetlatmoq|ausshliisen
lebendig|jonli|leebendig
zwangsläufig|muqarrar|tsvangsloyfig
das Scheitern|muvaffaqiyatsizlik|das shaytern
konstruktiv|konstruktiv|konstruktif
austragen|hal etmoq (nizoni)|austraagen
anstoßen|boshlab bermoq, turtki bermoq|anshtoossen
nachvollziehbar|tushunarli, asosli|naaxfoltsiibar
mitwirken|hamkorlikda ishtirok etmoq|mitvirken`,
ex:[['Wodurch unterscheidet sich Mitgliedschaft von Mitbestimmung?','A’zolik va qarorda ishtirok farqi nima?','Mitgliedschaft bedeutet Zugehörigkeit, Mitbestimmung dagegen die tatsächliche Möglichkeit, Entscheidungen zu beeinflussen.'],['Welche Gefahr bergen reine Online-Abstimmungen?','Faqat onlayn ovoz berishning xatari nima?','Menschen ohne Zugang oder ausreichende digitale Kenntnisse könnten ausgeschlossen werden.'],['Formulieren Sie die Partizipkonstruktion „konstruktiv ausgetragen“ als Nebensatz.','Partizipni ergash gapga aylantiring.','Wenn Konflikte konstruktiv ausgetragen werden, können sie Verbesserungen anstoßen.'],['Nennen Sie zwei Merkmale transparenter Entscheidungen.','Shaffof qarorning ikki belgisini ayting.','Die Entscheidungsgrundlagen sind zugänglich, und die Ergebnisse werden nachvollziehbar begründet.'],['Diskutieren Sie: Sollte jedes Mitglied gleich viel Einfluss haben?','Har a’zo bir xil ta’sirga ega bo‘lishi kerakmi?','Grundsätzlich sollte jedes Mitglied eine Stimme haben. Bei fachlichen Fragen ist es sinnvoll, Fachwissen zusätzlich zu berücksichtigen, ohne andere auszuschließen.']]
}
];
lessons.push(
{
group:'Modul 3 · Zuletzt online …',title:'Aufmerksamkeit im digitalen Alltag',uz:'Raqamli hayotda e’tibor',
text:'Digitale Dienste erleichtern den Austausch, konkurrieren aber zugleich um unsere Aufmerksamkeit. Benachrichtigungen unterbrechen selbst Tätigkeiten, die ein hohes Maß an Konzentration erfordern. Wer ständig zwischen Anwendungen wechselt, hat womöglich das Gefühl, viel geschafft zu haben, obwohl einzelne Aufgaben nur oberflächlich bearbeitet wurden. Ein bewusster Medienkonsum besteht nicht darin, sämtliche Geräte zu verbannen. Vielmehr sollten Nutzerinnen und Nutzer entscheiden, wann eine Unterbrechung gerechtfertigt ist. Wer unnötige Mitteilungen deaktiviert und feste Zeiten für Nachrichten einrichtet, gewinnt Handlungsspielraum zurück. Die Verantwortung liegt jedoch nicht allein beim Individuum: Auch die Gestaltung digitaler Angebote beeinflusst unser Verhalten.',
translation:'Raqamli xizmatlar muloqotni osonlashtiradi, biroq e’tiborimiz uchun raqobatlashadi. Bildirishnomalar chuqur diqqat talab qiladigan ishlarni ham bo‘ladi. Ilovalar orasida tinmay almashadigan inson ko‘p ish qilgandek his qilishi mumkin, vaholanki ayrim vazifalar yuzaki bajarilgan. Ongli media iste’moli barcha qurilmalarni chetlatish degani emas. Foydalanuvchilar uzilish qachon asosli ekanini o‘zlari hal qilishlari kerak. Keraksiz xabarlarni o‘chirib, xabarlar uchun belgilangan vaqt ajratgan inson erkin harakatini qaytaradi. Mas’uliyat faqat shaxs zimmasida emas: raqamli xizmatlarning tuzilishi ham xulqimizga ta’sir qiladi.',
analysis:'„obwohl“ yon beruvchi ergash gap; „darin, … zu“ predlogli obyektni ochadi. „ein hohes Maß an“ katta darajani bildiradi. Matn foydalanuvchi va xizmat dizayni mas’uliyatini farqlaydi.',
opinion:'Digitale Selbstbestimmung setzt meines Erachtens voraus, dass man nicht jede Unterbrechung akzeptiert. Eine sinnvolle Gestaltung von Anwendungen könnte dabei unterstützen.',opinionUz:'Menimcha raqamli mustaqillik har bir uzilishga rozi bo‘lmaslikni talab qiladi. Ilovalarning oqilona dizayni bunga yordam beradi.',
words:`der Austausch|axborot almashinuvi|der austausch
die Benachrichtigung|bildirishnoma|dii benaxrihtigung
unterbrechen|uzib qo‘ymoq|unterbrehen
das Maß|daraja, o‘lchov|das maas
erfordern|talab qilmoq|erfordern
womöglich|ehtimol|vomeeglih
oberflächlich|yuzaki|ooberflehlih
der Medienkonsum|media iste’moli|der mediienkonsum
sämtlich|barcha|zemtlih
verbannen|chetlatmoq|ferbannen
gerechtfertigt|asosli, oqlangan|gerehtfertigt
deaktivieren|faolsizlantirmoq|deaktiiviiren
einrichten|tashkil etmoq, sozlamoq|aynrihten
der Handlungsspielraum|harakat erkinligi|der handlungsshpiilraum
das Individuum|alohida shaxs|das individuum
die Gestaltung|shakllantirish, dizayn|dii geshtaltung
beeinflussen|ta’sir qilmoq|beaynflussen
die Selbstbestimmung|o‘zini o‘zi belgilash|dii zelbstbeshtimmung`,
ex:[['Erklären Sie den Unterschied zwischen Aktivität und Produktivität.','Faollik va samaradorlik farqi.','Aktivität bedeutet, beschäftigt zu sein. Produktivität setzt voraus, dass relevante Aufgaben mit ausreichender Qualität erledigt werden.'],['Welche zwei Maßnahmen werden vorgeschlagen?','Matndagi ikki chorani ayting.','Unnötige Mitteilungen deaktivieren und feste Zeiten für Nachrichten einrichten.'],['Bilden Sie einen Satz mit „obwohl“ zum Medienkonsum.','obwohl bilan gap tuzing.','Obwohl ich viele digitale Dienste nutze, schalte ich Benachrichtigungen beim Lernen aus.'],['Wer trägt zur digitalen Selbstbestimmung bei?','Mas’uliyat kimlarda?','Sowohl Nutzende als auch Anbieter, die ihre Anwendungen verständlich und weniger ablenkend gestalten können.'],['Formulieren Sie einen persönlichen Medienplan.','Shaxsiy media rejasini yozing.','Ich lese Nachrichten zweimal am Tag, lasse wichtige Anrufe zu und lege mein Handy während konzentrierter Arbeit außer Reichweite.']]
},
{
group:'Modul 3 · Zuletzt online …',title:'Privatsphäre und digitale Kommunikation',uz:'Maxfiylik va raqamli muloqot',
text:'In digitalen Gesprächen werden Informationen häufig schneller weitergegeben, als ihre möglichen Folgen bedacht werden. Was in einer kleinen Gruppe harmlos erscheint, kann durch eine Weiterleitung ein völlig anderes Publikum erreichen. Daher gewinnt der verantwortungsvolle Umgang mit persönlichen Daten an Bedeutung. Nicht jede Einwilligung ist wirklich freiwillig, wenn die Alternative darin besteht, von wichtigen Diensten ausgeschlossen zu werden. Neben verständlichen Einstellungen braucht es Medienkompetenz: Nutzer sollten erkennen können, welche Angaben notwendig sind und welche nicht. Vertrauen lässt sich langfristig nur aufbauen, wenn Anbieter ihre Verfahren offenlegen und Menschen die Kontrolle über ihre Daten behalten.',
translation:'Raqamli suhbatlarda axborot ehtimoliy oqibatlari o‘ylanmasidan tezroq uzatiladi. Kichik guruhda zararsiz ko‘ringan narsa qayta jo‘natish orqali boshqa auditoriyaga yetishi mumkin. Shu sababli shaxsiy ma’lumotlarga mas’uliyatli munosabat ahamiyat kasb etmoqda. Muqobil yo‘l muhim xizmatlardan chetda qolish bo‘lsa, har bir rozilik chinakam ixtiyoriy emas. Tushunarli sozlamalar bilan birga media savodxonligi kerak: foydalanuvchi qaysi ma’lumot zarurligini bilishi lozim. Ishonch xizmat beruvchilar jarayonlarini oshkor etib, insonlar o‘z ma’lumotlarini nazorat qilib tursagina uzoq muddat shakllanadi.',
analysis:'„Was …, kann …“ erkin nisbiy gap. „als“ bu yerda qiyoslashni ifodalaydi. „gewinnt an Bedeutung“ mustahkam birikma. Xulosa shartli: „nur … wenn“. ',
opinion:'Meiner Überzeugung nach sollte Datenschutz nicht als Hindernis für Innovationen betrachtet werden. Er bildet vielmehr eine Voraussetzung für nachhaltiges Vertrauen.',opinionUz:'Fikrimcha, ma’lumot himoyasi innovatsiyaga to‘siq deb qaralmasligi kerak. Aksincha u barqaror ishonchning shartidir.',
words:`die Privatsphäre|shaxsiy hayot daxlsizligi|dii privaatsfeere
weitergeben|uzatmoq|vaytergeeben
die Folge|oqibat|dii folge
bedenken|hisobga olmoq|bedenken
harmlos|zararsiz|harmloss
die Weiterleitung|qayta jo‘natish|dii vayterlaytung
das Publikum|auditoriya|das publikum
verantwortungsvoll|mas’uliyatli|ferantwortungsfol
die Einwilligung|rozilik|dii aynvilligung
freiwillig|ixtiyoriy|frayvillig
die Alternative|muqobil yo‘l|dii alternatiive
die Einstellung|sozlama, munosabat|dii aynshtellung
die Medienkompetenz|media savodxonligi|dii mediienkompetents
die Angabe|ma’lumot, ko‘rsatma|dii angaabe
offenlegen|oshkor qilmoq|offenleegen
behalten|saqlab qolmoq|behalten
das Hindernis|to‘siq|das hindernis
der Datenschutz|shaxsiy ma’lumotlarni himoya qilish|der daatenshuts`,
ex:[['Warum können private Nachrichten unerwartete Folgen haben?','Maxfiy xabarlar nega kutilmagan oqibatga olib kelishi mumkin?','Sie können weitergeleitet und damit einem größeren Publikum zugänglich gemacht werden.'],['Wann ist eine Einwilligung möglicherweise nicht freiwillig?','Rozilik qachon ixtiyoriy bo‘lmasligi mumkin?','Wenn Menschen ohne Zustimmung keinen Zugang zu einem wichtigen Dienst hätten.'],['Vervollständigen Sie: Vertrauen lässt sich nur aufbauen, wenn …','Shart gapni tugating.','Vertrauen lässt sich nur aufbauen, wenn Anbieter transparent mit Daten umgehen.'],['Erklären Sie den Ausdruck „an Bedeutung gewinnen“.','Iborani izohlang.','Etwas wird zunehmend wichtiger und erhält mehr Aufmerksamkeit.'],['Nehmen Sie Stellung zur Weitergabe von Fotos in Gruppen.','Guruhda suratlar uzatilishi haqida fikr bildiring.','Fotos sollten nur mit Einverständnis der abgebildeten Personen weitergegeben werden, da sich ihre Verbreitung später kaum kontrollieren lässt.']]
},
{
group:'Modul 4 · Unser Zuhause',title:'Wohnen als Ausdruck von Bedürfnissen',uz:'Uy-joy ehtiyojlarning ifodasi sifatida',
text:'Ein Zuhause ist weit mehr als eine Unterkunft. Es bietet Rückzugsmöglichkeiten, vermittelt Zugehörigkeit und spiegelt persönliche Bedürfnisse wider. Während manche Menschen Wert auf großzügigen Wohnraum legen, bevorzugen andere eine kompakte Wohnung in gut angebundener Lage. Unterschiedliche Lebensphasen führen dazu, dass sich die Anforderungen an das Wohnen verändern. Besonders in dicht besiedelten Städten stehen bezahlbare Mieten und ausreichende Wohnfläche häufig in einem Spannungsverhältnis. Neue Wohnkonzepte versuchen deshalb, private Bereiche durch gemeinschaftlich genutzte Räume zu ergänzen. Ob ein solches Modell überzeugt, hängt nicht zuletzt davon ab, wie gut individuelle Freiräume respektiert werden.',
translation:'Uy boshpanadan ancha ortiq. U yolg‘iz qolish imkonini beradi, mansublik hissini uyg‘otadi va shaxsiy ehtiyojlarni aks ettiradi. Ba’zilar keng uyga ahamiyat bersa, boshqalar transporti qulay joydagi ixcham xonadonni afzal ko‘radi. Hayotning turli bosqichlarida uyga talablar o‘zgaradi. Zich joylashgan shaharlarda arzon ijara va yetarli uy maydoni orasida ko‘pincha ziddiyat bor. Yangi uy konsepsiyalari shaxsiy joylarni umumiy foydalaniladigan xonalar bilan to‘ldirmoqchi. Bunday modelning ma’qullanishi shaxsiy erkinlikka qanchalik hurmat qilinishiga ham bog‘liq.',
analysis:'„Wert auf etwas legen“ biror narsaga ahamiyat berish. „während“ bu yerda vaqt emas, zidlik. „nicht zuletzt“ qo‘shimcha muhim sabab. „gemeinschaftlich genutzte“ Partizip II aniqlovchi.',
opinion:'Ein gelungenes Wohnkonzept sollte Begegnungen ermöglichen, ohne Rückzugsmöglichkeiten einzuschränken. Gemeinsame Flächen funktionieren nur bei gegenseitigem Respekt.',opinionUz:'Yaxshi uy konsepsiyasi shaxsiy makonni cheklamasdan uchrashuvlarga imkon berishi kerak. Umumiy maydonlar faqat o‘zaro hurmat bilan ishlaydi.',
words:`die Unterkunft|boshpana, turar joy|dii unterkunft
die Rückzugsmöglichkeit|yolg‘iz qolish, shaxsiy makon imkoniyati|dii ryuktsuugsmeeglikayt
die Zugehörigkeit|mansublik|dii tsugehoerikayt
widerspiegeln|aks ettirmoq|viidershpiigeln
großzügig|keng, saxiy|groostsyugig
der Wohnraum|yashash joyi|der voonraum
kompakt|ixcham|kompakt
angebunden|bog‘langan, transporti qulay|angebunden
die Lebensphase|hayot bosqichi|dii leebensfaaze
besiedelt|aholi yashaydigan|beziidelt
bezahlbar|hamyonbop|betsaalbar
die Wohnfläche|uy maydoni|dii voonflehe
das Spannungsverhältnis|ziddiyatli munosabat|das shpanungsferheltnis
gemeinschaftlich|jamoaviy|gemaynshaftlih
ergänzen|to‘ldirmoq|ergentsen
überzeugen|ishontirmoq|yubertsoygen
der Freiraum|erkin shaxsiy makon|der frayraum
gegenseitig|o‘zaro|geegenzaytig`,
ex:[['Welche Funktionen hat ein Zuhause außer Schutz?','Uy himoyadan tashqari nima beradi?','Es ermöglicht Rückzug, stiftet Zugehörigkeit und bietet Raum für individuelle Bedürfnisse.'],['Erläutern Sie das Spannungsverhältnis in Großstädten.','Shahardagi uy ziddiyatini izohlang.','Bezahlbare Wohnungen bieten häufig wenig Platz; größere Wohnungen sind für viele Menschen zu teuer.'],['Verbinden Sie mit „während“: Ich bevorzuge Ruhe. Mein Freund wohnt gern zentral.','während yordamida birlashtiring.','Während ich Ruhe bevorzuge, wohnt mein Freund gern zentral.'],['Formulieren Sie „Räume, die gemeinschaftlich genutzt werden“ kürzer.','Partizipli aniqlovchiga aylantiring.','gemeinschaftlich genutzte Räume'],['Entwerfen Sie Ihr ideales Wohnmodell.','Ideal uy modelini tasvirlang.','Ich wünsche mir eine kleine private Wohnung mit einem Gemeinschaftsgarten und einem Raum, den alle Bewohner für Veranstaltungen nutzen können.']]
},
{
group:'Modul 4 · Unser Zuhause',title:'Nachbarschaft und Zusammenleben',uz:'Qo‘shnichilik va birga yashash',
text:'Gute Nachbarschaft entsteht selten von selbst. Anonyme Wohnviertel können dazu führen, dass Menschen trotz räumlicher Nähe kaum miteinander in Kontakt treten. Gemeinsame Projekte, etwa ein Hofgarten oder ein Tauschregal, schaffen niedrigschwellige Gelegenheiten zur Begegnung. Zugleich darf von niemandem erwartet werden, sich ständig am Gemeinschaftsleben zu beteiligen. Unterschiedliche Vorstellungen von Ruhe, Sauberkeit oder Privatsphäre können zu Spannungen führen. Werden Beschwerden frühzeitig und sachlich angesprochen, lassen sich viele Konflikte entschärfen. Ein respektvolles Miteinander beruht somit nicht auf völliger Übereinstimmung, sondern auf der Bereitschaft, Unterschiede anzuerkennen und praktikable Lösungen auszuhandeln.',
translation:'Yaxshi qo‘shnichilik kamdan-kam o‘z-o‘zidan yuzaga keladi. Anonim mahallalarda odamlar jismoniy yaqinlikka qaramay kam muloqot qiladi. Hovli bog‘i yoki almashuv javoni kabi loyihalar oson uchrashuv imkonini yaratadi. Lekin hech kimdan doim jamoa hayotida qatnashish kutilmasligi kerak. Tinchlik, tozalik yoki maxfiylik haqidagi turli qarashlar ziddiyat keltiradi. Shikoyatlar erta va xolis bildirilsa, ko‘p nizolarni yumshatish mumkin. Hurmatli birga hayot to‘la kelishuv emas, farqlarni tan olish va amaliy yechimlarni kelishib olishga tayyorlikka asoslanadi.',
analysis:'„Werden Beschwerden …, lassen sich …“ wenn tushirilgan shartli gap: fe’l birinchi o‘rinda. „beruhen auf“ Dativ bilan ishlatiladi. „somit“ mantiqiy xulosa.',
opinion:'Nachbarschaftliche Solidarität sollte freiwillig bleiben. Ein Austausch gelingt am ehesten, wenn gemeinsame Regeln klar sind und niemand überfordert wird.',opinionUz:'Qo‘shnichilik birdamligi ixtiyoriy bo‘lib qolishi kerak. Umumiy qoidalar aniq bo‘lib, hech kimga ortiqcha yuk tushmasa, muloqot muvaffaqiyatli bo‘ladi.',
words:`die Nachbarschaft|qo‘shnichilik|dii naaxbarshaft
anonym|bir-birini tanimaydigan|anonuum
das Wohnviertel|turar joy mahallasi|das voonfirtel
räumlich|makon jihatdan|roymlih
die Nähe|yaqinlik|dii neehe
das Tauschregal|almashuv javoni|das taushregaal
niedrigschwellig|kirish oson, to‘siqsiz|niidrigshvellig
die Gelegenheit|imkoniyat|dii gelee genhayt
die Sauberkeit|tozalik|dii zauberkayt
die Spannung|taranglik|dii shpanung
die Beschwerde|shikoyat|dii beshveerde
frühzeitig|o‘z vaqtida, erta|fryutsaytig
sachlich|xolis, dalillarga asoslangan|zaxlih
entschärfen|keskinlikni kamaytirmoq|entsheerfen
beruhen auf|asoslanmoq|beruuen auf
die Übereinstimmung|kelishuv, moslik|dii yubereynshtimmung
anerkennen|tan olmoq|anerkennen
aushandeln|muzokarada kelishmoq|aushandeln`,
ex:[['Was erschwert Kontakte in anonymen Wohnvierteln?','Nima qo‘shnichilik aloqasini qiyinlashtiradi?','Räumliche Nähe allein führt nicht zu Begegnungen, wenn gemeinsame Aktivitäten und Gelegenheiten fehlen.'],['Welche Konflikte können in einer Nachbarschaft auftreten?','Qanday nizo chiqishi mumkin?','Konflikte über Lärm, die Nutzung gemeinsamer Räume oder Sauberkeit.'],['Schreiben Sie den Satzanfang „Werden Beschwerden …“ mit wenn.','wenn bilan qayta yozing.','Wenn Beschwerden frühzeitig und sachlich angesprochen werden, lassen sich viele Konflikte entschärfen.'],['Nennen Sie eine niedrigschwellige Aktivität für ein Wohnhaus.','Oson jamoaviy faoliyat taklif qiling.','Ein monatliches Nachbarschaftscafé, zu dem alle ohne Anmeldung kommen können.'],['Formulieren Sie eine höfliche Beschwerde über nächtlichen Lärm.','Tungi shovqin haqida xushmuomala shikoyat yozing.','Könnten Sie bitte abends auf die Lautstärke achten? Da ich früh aufstehen muss, wäre ich Ihnen sehr dankbar.']]
},
{
group:'Porträt',title:'Erfindungen, die den Alltag verändern',uz:'Kundalik hayotni o‘zgartiradigan ixtirolar',
text:'Technische Neuerungen werden häufig einzelnen Erfinderinnen und Erfindern zugeschrieben. Tatsächlich beruhen viele Entwicklungen auf jahrelanger Zusammenarbeit, wiederholten Versuchen und der Verbesserung früherer Ideen. Eine alltagstaugliche Erfindung muss nicht nur technisch funktionieren, sondern auch verständlich, zuverlässig und erschwinglich sein. Besonders eindrucksvoll sind Lösungen, die eine alltägliche Belastung verringern, ohne neue Probleme zu schaffen. Dennoch werden mögliche Nebenwirkungen neuer Technologien oft erst im breiten Einsatz sichtbar. Innovation sollte deshalb nicht allein als technische Leistung bewertet werden. Ebenso wichtig ist die Frage, wem eine Neuerung zugutekommt und welche langfristigen Folgen sie hat.',
translation:'Texnik yangiliklar ko‘pincha ayrim ixtirochilarga nisbat beriladi. Aslida ko‘p ishlanmalar yillar davomidagi hamkorlik, takroriy tajribalar va eski g‘oyalarni takomillashtirishga asoslanadi. Kundalik hayotga mos ixtiro nafaqat texnik ishlashi, balki tushunarli, ishonchli va hamyonbop bo‘lishi kerak. Kundalik yukni yangi muammosiz kamaytiradigan yechimlar ayniqsa ta’sirli. Ammo yangi texnologiyalarning nojo‘ya oqibatlari ko‘pincha keng qo‘llanilgandagina ko‘rinadi. Innovatsiya faqat texnik yutuq sifatida baholanmasligi kerak. Yangilik kimga foyda keltirishi va uzoq oqibatlari ham muhim.',
analysis:'„zugeschrieben werden“ Passiv va Dativ: jemandem etwas zuschreiben. „nicht nur …, sondern auch …“ ikki mezonni qo‘shadi. „jemandem zugutekommen“ Dativ bilan. Ushbu original matn muayyan tarixiy ixtiro haqidagi da’vo emas, innovatsiya tushunchasini tahlil qiladi.',
opinion:'Der gesellschaftliche Wert einer Erfindung bemisst sich für mich daran, ob sie möglichst vielen Menschen zugutekommt und Ressourcen verantwortungsvoll nutzt.',opinionUz:'Men uchun ixtironing qiymati uning imkon qadar ko‘p insonga foydasi va resurslardan mas’uliyatli foydalanishi bilan o‘lchanadi.',
words:`die Neuerung|yangilik|dii noyerung
die Erfindung|ixtiro|dii erfindung
zuschreiben|nisbat bermoq|tsushrayben
die Entwicklung|rivojlanish, ishlanma|dii entviklung
die Zusammenarbeit|hamkorlik|dii tsuzammenarbayt
der Versuch|urinish, tajriba|der ferzuux
die Verbesserung|takomillashtirish|dii ferbesserung
alltagstauglich|kundalik foydalanishga mos|altagstauglix
zuverlässig|ishonchli|tsuferlessig
erschwinglich|hamyonbop|ershvinglih
eindrucksvoll|ta’sirchan|ayndruksfol
die Belastung|yuk, zo‘riqish|dii belastung
verringern|kamaytirmoq|ferringern
die Nebenwirkung|qo‘shimcha salbiy ta’sir|dii neebenvirkung
der Einsatz|qo‘llash|der aynzats
bewerten|baholamoq|beveerten
zugutekommen|foyda keltirmoq|tsuguutekommen
die Ressource|resurs|dii resursse`,
ex:[['Warum greift die Vorstellung vom einzelnen Erfinder oft zu kurz?','Nega bitta ixtirochi haqidagi tasavvur yetarli emas?','Weil Entwicklungen häufig gemeinschaftlich entstehen und auf früheren Ideen aufbauen.'],['Nennen Sie drei Kriterien für eine alltagstaugliche Erfindung.','Uch mezonni ayting.','Sie sollte zuverlässig, verständlich und erschwinglich sein.'],['Formulieren Sie im Aktiv: Neuerungen werden Erfindern zugeschrieben.','Aktivga aylantiring.','Man schreibt Neuerungen Erfindern zu.'],['Was bedeutet „jemandem zugutekommen“?','Iboraning mazmunini tushuntiring.','Eine Person profitiert von einer Maßnahme oder erhält dadurch einen Vorteil.'],['Bewerten Sie eine technische Lösung aus Ihrem Alltag.','Kundalik texnik yechimni baholang.','Eine wiederverwendbare Trinkflasche spart Einwegverpackungen. Ihr Nutzen hängt jedoch davon ab, wie lange und regelmäßig sie verwendet wird.']]
},
{
group:'Film · Nachhaltiges Dorf',title:'Ein nachhaltiges Dorf als Zukunftsmodell',uz:'Barqaror qishloq — kelajak modeli',
text:'Ein nachhaltig gestaltetes Dorf versucht, ökologische Ziele mit sozialem Zusammenhalt und wirtschaftlicher Tragfähigkeit zu verbinden. In einem fiktiven Beispiel teilen Bewohner Werkzeuge, bauen einen Teil ihrer Lebensmittel gemeinsam an und nutzen erneuerbare Energie. Dadurch sinkt der Bedarf an einzelnen Anschaffungen. Gleichzeitig entstehen neue Aufgaben: Wer wartet die gemeinsam genutzten Geräte, wer entscheidet über Investitionen, und wie werden Kosten verteilt? Ein solches Zusammenleben erfordert Verlässlichkeit und klare Absprachen. Es wäre allerdings unrealistisch, dieses Modell unverändert auf jede Region zu übertragen. Vielmehr können einzelne Ansätze als Anregung dienen, vor Ort passende Lösungen zu entwickeln.',
translation:'Barqaror tashkil etilgan qishloq ekologik maqsadlar, ijtimoiy birdamlik va iqtisodiy yashovchanlikni birlashtirishga urinadi. Xayoliy misolda aholi asboblarni bo‘lishadi, oziq-ovqatning bir qismini birga yetishtiradi va qayta tiklanadigan energiyadan foydalanadi. Natijada alohida xaridlar ehtiyoji kamayadi. Shu bilan birga yangi vazifalar kelib chiqadi: umumiy asboblarni kim parvarishlaydi, sarmoyani kim hal qiladi, xarajatlar qanday taqsimlanadi? Bunday hayot ishonchlilik va aniq kelishuvni talab etadi. Lekin modelni har bir hududga o‘zgarishsiz tatbiq etish real emas. Ayrim g‘oyalar mahalliy yechimlar uchun ilhom bo‘la oladi.',
analysis:'Bu original tinglash matni, kitobdagi film yoki uning stenogrammasi emas. „Dadurch“ vosita/natija bog‘lovchi ravish; „gleichzeitig“ parallel vaziyat. „Es wäre unrealistisch …“ Konjunktiv II orqali ehtiyotkor baholash.',
opinion:'Nachhaltige Gemeinschaften können wertvolle Impulse liefern, sofern ihre Konzepte an lokale Bedürfnisse angepasst werden. Eine pauschale Übertragung wäre dagegen wenig sinnvoll.',opinionUz:'Barqaror jamoalar konsepsiyalari mahalliy ehtiyojlarga moslashtirilsa, foydali turtki beradi. Hammasiga bir xil tatbiq etish esa oqilona emas.',
words:`nachhaltig|barqaror, uzoqni ko‘zlagan|naaxhaltig
ökologisch|ekologik|ookoloogish
wirtschaftlich|iqtisodiy|virtshaftlih
die Tragfähigkeit|barqaror faoliyatga qodirlik|dii traagfeehikayt
fiktiv|xayoliy|fiktiif
das Werkzeug|asbob|das verk tsoyg
anbauen|yetishtirmoq|anbauen
erneuerbar|qayta tiklanuvchi|ernoyerbar
der Bedarf|ehtiyoj|der bedarf
die Anschaffung|xarid, sotib olish|dii anshaffung
warten|texnik parvarishlamoq|varten
die Investition|sarmoya|dii investitsioon
verteilen|taqsimlamoq|fertaylen
die Verlässlichkeit|ishonchlilik|dii ferleslikayt
die Absprache|kelishuv|dii apshpraaxe
übertragen|tatbiq etmoq|yubertraagen
die Anregung|turtki, g‘oya|dii anreegung
pauschal|hammasiga bir xil tatbiq qilingan|paushaal`,
ex:[['Welche drei Ziele verbindet das Dorfmodell?','Model qaysi uch maqsadni birlashtiradi?','Ökologische Ziele, sozialen Zusammenhalt und wirtschaftliche Tragfähigkeit.'],['Welche neuen Aufgaben entstehen durch das Teilen?','Bo‘lishish qanday yangi vazifa tug‘diradi?','Gemeinsame Geräte müssen gewartet und Kosten sowie Zuständigkeiten geregelt werden.'],['Formulieren Sie mit „dadurch“: Die Bewohner teilen Werkzeuge. Sie kaufen weniger Geräte.','dadurch bilan bog‘lang.','Die Bewohner teilen Werkzeuge; dadurch kaufen sie weniger Geräte.'],['Warum sollte das Modell nicht unverändert übernommen werden?','Nega aynan bir modelni ko‘chirib bo‘lmaydi?','Regionen unterscheiden sich hinsichtlich ihrer Ressourcen, sozialen Strukturen und wirtschaftlichen Bedingungen.'],['Entwickeln Sie eine realistische Initiative für Ihre Umgebung.','Atrofingiz uchun real tashabbus taklif qiling.','Eine gemeinschaftliche Leihstation könnte selten genutzte Geräte bereitstellen. Zuständigkeiten und Wartungskosten müssten von Anfang an geklärt werden.']]
}
);

let grammar = [
{title:'Konnektoren · Bog‘lovchilar', intro:'C1 darajasida bog‘lovchilar fikrlar orasidagi mantiqiy aloqani aniqlashtiradi. Sabab, oqibat, zidlik, shart, maqsad va vaqt munosabatlarini bir-biridan farqlang. Bir xil mazmundagi bog‘lovchilar ham sintaksis va uslub jihatidan farq qilishi mumkin.',
rules:[
['1. Teng bog‘lovchilar (Position 0)','und, aber, oder, denn, sondern: bog‘lovchi gap bo‘lagi hisoblanmaydi. Keyingi bosh gapning tuslangan fe’li ikkinchi bo‘lakda: S + V + … . denn sabab, sondern esa inkor qilingan fikrni tuzatish uchun ishlatiladi.'],
['2. Ergash gap bog‘lovchilari (Verb am Ende)','weil, obwohl, wenn, falls, sofern, sodass, damit, während, indem, bevor, nachdem, seitdem, sobald, außer wenn: tuslangan fe’l oxiriga boradi. Agar ergash gap avval kelsa, butun ergash gap bosh gapning birinchi bo‘lagi bo‘ladi va undan keyin fe’l keladi: Obwohl es regnet, gehen wir hinaus.'],
['3. Bog‘lovchi ravishlar (Verb auf Position 2)','deshalb, deswegen, daher, folglich, somit, demnach, dennoch, trotzdem, hingegen, andernfalls, zugleich, außerdem: birinchi o‘rinda kelishi mumkin; bunda fe’l darhol keyin, ega undan keyin: Dennoch arbeiten wir weiter. Ravish o‘rtada ham kelishi mumkin: Wir arbeiten dennoch weiter.'],
['4. Qo‘sh bog‘lovchilar','zwar … aber / jedoch, nicht nur … sondern auch, einerseits … andererseits, sowohl … als auch, weder … noch, entweder … oder. Parallel gap bo‘laklarini bog‘lang. „je … desto/umso“: je qismida fe’l oxirida, desto qismida qiyosiy bo‘lakdan keyin tuslangan fe’l keladi.'],
['5. Infinitivli va predlogli muqobillar','um … zu (maqsad), ohne … zu (amalga oshmagan harakat), statt … zu (muqobil): odatda bir xil ega bo‘lganda. Ega farq qilsa damit / ohne dass / statt dass mos. wegen + Genitiv sabab; trotz + Genitiv zidlik. „aufgrund des Zeitdrucks“ ergash gap emas, otli birikma.'],
['6. Xatolardan saqlanish','Noto‘g‘ri: Deshalb ich gehe früher. To‘g‘ri: Deshalb gehe ich früher. Noto‘g‘ri: Obwohl es ist spät. To‘g‘ri: Obwohl es spät ist. „denn“ va „weil“ sababni bir xil ma’noda ifodalashi mumkin, ammo so‘z tartibi turlicha. „wenn“ shart yoki takroriy vaqt, „als“ o‘tmishdagi bir martalik voqea.']
],
examples:`Ich bleibe zu Hause, denn ich brauche Ruhe.|Men uyda qolaman, chunki tinchlik kerak.
Der Plan ist gut, aber er ist teuer.|Reja yaxshi, ammo qimmat.
Sie arbeitet nicht allein, sondern sie holt sich Hilfe.|U yolg‘iz ishlamaydi, balki yordam oladi.
Wir können warten oder wir können gehen.|Kutishimiz yoki ketishimiz mumkin.
Er liest den Text und sie macht Notizen.|U matnni o‘qiydi, sherigi qayd qiladi.
Weil die Zeit knapp ist, setzen wir Prioritäten.|Vaqt tig‘izligi uchun ustuvorlik belgilaymiz.
Obwohl er müde ist, nimmt er teil.|Charchagan bo‘lsa-da, qatnashadi.
Wenn du Zeit hast, besuch uns.|Vaqting bo‘lsa, biznikiga kel.
Falls der Termin ausfällt, rufe ich dich an.|Uchrashuv bekor bo‘lsa, qo‘ng‘iroq qilaman.
Sofern alle zustimmen, beginnen wir morgen.|Hamma rozi bo‘lsa, ertaga boshlaymiz.
Sie plant gut, sodass sie Pausen machen kann.|U yaxshi rejalashtiradi, natijada dam ola oladi.
Damit alle mitreden können, sprechen wir langsam.|Hamma fikr bildirishi uchun sekin gapiramiz.
Während ich Ruhe brauche, liebt er das Stadtleben.|Menga tinchlik kerak, u esa shahar hayotini yoqtiradi.
Indem man Aufgaben bündelt, spart man Zeit.|Vazifalarni birlashtirish orqali vaqt tejaladi.
Bevor wir abstimmen, diskutieren wir.|Ovoz berishdan avval muhokama qilamiz.
Nachdem sie den Vortrag gehört hatte, stellte sie Fragen.|Ma’ruzani tinglagach, u savollar berdi.
Seitdem ich weniger online bin, schlafe ich besser.|Internetda kamroq vaqt o‘tkazganimdan beri yaxshiroq uxlayman.
Sobald die Sitzung endet, rufe ich an.|Yig‘ilish tugashi bilan qo‘ng‘iroq qilaman.
Wir treffen uns draußen, außer wenn es stark regnet.|Qattiq yomg‘ir yog‘masa, tashqarida uchrashamiz.
Als ich gestern ankam, war niemand zu Hause.|Kecha kelganimda uyda hech kim yo‘q edi.
Die Miete steigt; deshalb suche ich eine Alternative.|Ijara oshmoqda, shuning uchun muqobil yo‘l izlayman.
Der Weg ist gesperrt; deswegen nehmen wir den Bus.|Yo‘l yopiq, shu sababli avtobusga chiqamiz.
Die Nachfrage wächst; daher steigen die Preise.|Talab o‘smoqda, shundan narxlar oshmoqda.
Die Mittel fehlen; folglich wird das Projekt verschoben.|Mablag‘ yo‘q, natijada loyiha kechiktiriladi.
Alle haben zugestimmt; somit ist der Beschluss gültig.|Hamma rozi bo‘ldi, demak qaror kuchga ega.
Die Umfrage ist eindeutig; demnach besteht Handlungsbedarf.|So‘rov aniq, unga ko‘ra chora ko‘rish kerak.
Er hat wenig Zeit; dennoch hilft er uns.|Vaqti oz, shunga qaramay yordam beradi.
Es regnet; trotzdem gehen wir spazieren.|Yomg‘ir yog‘moqda, baribir sayr qilamiz.
Anna wohnt zentral; Paul hingegen lebt auf dem Land.|Anna markazda, Paul esa qishloqda yashaydi.
Beeil dich; andernfalls verpassen wir den Zug.|Shoshil, aks holda poyezdga kech qolamiz.
Das Modell spart Ressourcen; zugleich fördert es Begegnungen.|Model resurs tejaydi va ayni paytda uchrashuvlarni rag‘batlantiradi.
Der Verein ist offen; außerdem ist er gut organisiert.|Uyushma ochiq, ustiga-ustak yaxshi tashkil etilgan.
Die Wohnung ist zwar klein, aber sie ist hell.|Uy kichik bo‘lsa-da, yorug‘.
Er liest nicht nur, sondern er schreibt auch.|U nafaqat o‘qiydi, balki yozadi ham.
Einerseits ist die Technik nützlich, andererseits lenkt sie ab.|Texnika bir tomondan foydali, boshqa tomondan chalg‘itadi.
Sowohl die Mitglieder als auch der Vorstand stimmen ab.|A’zolar ham, boshqaruv ham ovoz beradi.
Weder der Preis noch die Lage überzeugen mich.|Na narx, na joylashuv meni ishontiradi.
Entweder wir fahren heute, oder wir bleiben bis morgen.|Yo bugun ketamiz, yo ertagacha qolamiz.
Je klarer die Regeln sind, desto leichter fällt die Zusammenarbeit.|Qoidalar qanchalik aniq bo‘lsa, hamkorlik shunchalik oson.
Sie schaltet das Handy aus, um sich zu konzentrieren.|U diqqatini jamlash uchun telefonni o‘chiradi.`,
questions:[
['Die Wohnung ist teuer; ___ gefällt sie mir.','dennoch','deshalb','damit','weil','Zidlik va V2.'],
['___ es spät ist, arbeiten wir weiter.','Obwohl','Denn','Trotzdem','Deshalb','Ergash gap: fe’l oxirida.'],
['Er bleibt zu Hause, ___ er ist krank.','denn','weil','obwohl','sodass','denn bilan bosh gap tartibi.'],
['___ alle bereit sind, beginnen wir.','Sofern','Dennoch','Folglich','Außerdem','Shart va fe’l oxirida.'],
['Ich stelle den Wecker, ___ ich rechtzeitig aufstehe.','damit','dennoch','denn','hingegen','Maqsadni bildiradi.'],
['Die Frist endet heute; ___ müssen wir uns beeilen.','folglich','obwohl','während','falls','Natija bildiruvchi ravish.'],
['___ früher wir anfangen, desto mehr schaffen wir.','Je','Wenn','Seit','Weil','je … desto qiyosiy tuzilmasi.'],
['Sie lernt, ___ ständig auf ihr Handy zu schauen.','ohne','weil','damit','denn','ohne … zu + infinitiv.'],
['Ich gehe spazieren, ___ im Internet zu surfen.','statt','trotz','sodass','denn','Muqobil: statt … zu.'],
['Er ist nicht unfreundlich, ___ nur müde.','sondern','denn','oder','folglich','Inkor qilingan fikrni tuzatish.'],
['Beeil dich; ___ verpasst du die Bahn.','andernfalls','obwohl','damit','sofern','Aks holdagi natija.'],
['___ ich gestern ankam, war das Büro leer.','Als','Wenn','Indem','Sobald','O‘tmishda bir martalik hodisa.']
]},
{title:'Trennbare und untrennbare Verben · Ajraladigan va ajralmaydigan fe’llar', intro:'Old qo‘shimchaning turi, urg‘usi va ma’nosi fe’lning gapdagi holatini belgilaydi. C1 darajasida ayniqsa bir xil yoziladigan, ammo urg‘usi va ma’nosi tufayli ajralishi farqlanadigan fe’llarga e’tibor beriladi.',
rules:[
['1. Ajraladigan old qo‘shimchalar','ab-, an-, auf-, aus-, bei-, ein-, fest-, mit-, nach-, vor-, weg-, zurück-, zu-, zusammen- odatda urg‘uli. Bosh gapda tuslangan fe’l V2, qo‘shimcha oxirida: Ich stehe früh auf. Ergash gapda birga: weil ich früh aufstehe.'],
['2. Perfekt va zu-infinitiv','Ajraladigan fe’lda ge- qo‘shimchadan keyin: auf + ge + standen = aufgestanden; an + ge + rufen = angerufen. zu ham orasiga kiradi: aufzustehen, anzurufen. Modal fe’l bilan to‘liq infinitiv: Ich muss früh aufstehen.'],
['3. Ajralmaydigan old qo‘shimchalar','be-, emp-, ent-, er-, ge-, miss-, ver-, zer- odatda urg‘usiz. Bosh gapda ham ajralmaydi: Ich verstehe dich. Perfektda ge- yo‘q: verstanden. zu fe’ldan oldin: zu verstehen. -ieren bilan tugaydigan fe’llarda ham Perfekt ge-siz: studiert.'],
['4. Ikki xil qo‘llanadigan qo‘shimchalar','durch-, über-, um-, unter-, wieder-, wider- ma’no va urg‘uga qarab farqlanishi mumkin. Ajraladigan: UMfahren (urib yiqitish) — fährt um, umgefahren; ajralmaydigan: umFAHren (aylanib o‘tish) — umfährt, umfahren. Barcha fe’llarni bitta qoidaga solib bo‘lmaydi: lug‘at va talaffuzga qarang.'],
['5. Ma’noni kontekstdan topish','ÜBERsetzen (narigi qirg‘oqqa o‘tish) — setzt über, übergesetzt; überSETZen (tarjima qilish) — übersetzt. WIEDERholen (qaytarib olib kelish) — holt wieder, wiedergeholt; wiederHOLen (takrorlash) — wiederholt. UMstellen (joyini o‘zgartirish) va umSTELLEN (o‘rab olish) ham bir xil yoziladi.'],
['6. Ko‘p uchraydigan xatolar','Noto‘g‘ri: Ich aufstehe früh. To‘g‘ri: Ich stehe früh auf. Noto‘g‘ri: Ich habe geverstanden. To‘g‘ri: Ich habe verstanden. Noto‘g‘ri: Ich versuche, zu aufstehen. To‘g‘ri: Ich versuche, aufzustehen. Partizip II va ma’noni birgalikda o‘rganing.']
],
examples:`Ich stehe um sechs Uhr auf.|Soat oltida turaman.
Sie ruft ihre Kollegin an.|U hamkasbiga qo‘ng‘iroq qiladi.
Wir schalten das Licht aus.|Biz chiroqni o‘chiramiz.
Er nimmt an der Sitzung teil.|U yig‘ilishda qatnashadi.
Ich lege die Unterlagen zurück.|Men hujjatlarni joyiga qaytaraman.
Sie bereitet das Treffen vor.|U uchrashuvni tayyorlaydi.
Der Verein nimmt neue Mitglieder auf.|Uyushma yangi a’zolarni qabul qiladi.
Wir bauen Gemüse an.|Biz sabzavot yetishtiramiz.
Er räumt das Zimmer auf.|U xonani yig‘ishtiradi.
Ich gebe die Nachricht weiter.|Xabarni uzataman.
Ich weiß, dass sie früh aufsteht.|U erta turishini bilaman.
Wir bleiben, weil alle mitmachen.|Hamma qatnashayotgani uchun qolamiz.
Sie hat mich gestern angerufen.|U kecha menga qo‘ng‘iroq qildi.
Das Licht ist ausgegangen.|Chiroq o‘chdi.
Er hat die Sitzung vorbereitet.|U yig‘ilishga tayyorlandi.
Ich versuche, früher aufzustehen.|Men ertaroq turishga harakat qilaman.
Es ist wichtig, gut zuzuhören.|Diqqat bilan tinglash muhim.
Wir planen, die Kosten aufzuteilen.|Xarajatlarni taqsimlashni rejalashtiryapmiz.
Du musst die Datei herunterladen.|Faylni yuklab olishing kerak.
Sie möchte sich beteiligen.|U qatnashmoqchi.
Ich verstehe deine Argumente.|Dalillaringni tushunaman.
Er besucht seine Nachbarn.|U qo‘shnilarini ziyorat qiladi.
Wir empfangen morgen Gäste.|Ertaga mehmon kutamiz.
Die Firma entwickelt eine Lösung.|Kompaniya yechim ishlab chiqadi.
Sie erklärt uns den Vorschlag.|U taklifni tushuntiradi.
Das Missverständnis zerstört das Vertrauen.|Tushunmovchilik ishonchni buzadi.
Wir haben das Problem erkannt.|Biz muammoni angladik.
Er hat die Rechnung bezahlt.|U hisobni to‘ladi.
Die Sitzung ist gut verlaufen.|Yig‘ilish yaxshi o‘tdi.
Sie hat das Dokument übersetzt.|U hujjatni tarjima qildi.
Ich versuche, seine Meinung zu verstehen.|Uning fikrini tushunishga harakat qilaman.
Sie hat in Berlin studiert.|U Berlinda o‘qigan.
Der Fahrer fährt den Pfosten um.|Haydovchi ustunni urib yiqitadi.
Der Fahrer umfährt die Baustelle.|Haydovchi qurilish joyini aylanib o‘tadi.
Das Boot setzt ans andere Ufer über.|Qayiq narigi qirg‘oqqa o‘tadi.
Sie übersetzt einen Roman.|U roman tarjima qiladi.
Wir stellen die Möbel um.|Mebellarni boshqa joyga qo‘yamiz.
Die Polizei umstellt das Gebäude.|Politsiya binoni qurshab oladi.
Ich hole das ausgeliehene Buch wieder.|Qarzga bergan kitobimni qaytarib olaman.
Ich wiederhole die schwierigen Wörter.|Qiyin so‘zlarni takrorlayman.`,
questions:[
['Ich ___ jeden Morgen früh ___.','stehe … auf','aufstehe … —','stehe … geauf','auf … stehe','Bosh gapda auf ajraladi.'],
['Sie hat mich gestern ___.','angerufen','geanrufen','anruft','angerufen hat','Perfekt: an-ge-rufen.'],
['Er versucht, früher ___.','aufzustehen','zu aufstehen','aufstehen zu','aufgestanden','zu ajraladigan qo‘shimchadan keyin.'],
['Ich habe das Problem ___.','verstanden','geverstanden','vergestanden','verstehen','ver- ajralmaydi, ge- yo‘q.'],
['Ich weiß, dass er morgen ___.','anruft','ruft an','an gerufen','an rufen','Ergash gap: qo‘shimcha fe’l bilan.'],
['Sie ___ den Text ins Usbekische.','übersetzt','setzt … über','übergesetzt','über … setzt','Tarjima ma’nosidagi übersetzen ajralmaydi.'],
['Das Boot ___ zum anderen Ufer ___.','setzt … über','übersetzt … —','über … setzt','setzt … geüber','Qirg‘oqqa o‘tish: ajraladigan übersetzen.'],
['Wir ___ die Möbel im Wohnzimmer ___.','stellen … um','umstellen … —','um … stellen','stellen … geum','Joyini o‘zgartirish: umstellen ajraladi.'],
['Die Polizei ___ das Gebäude.','umstellt','stellt … um','umgestellt','um stellen','O‘rab olish: ajralmaydigan umstellen.'],
['Sie hat den Vorschlag ___.','erklärt','geerklärt','erklären','erklärt ge','er- ajralmaydi.'],
['Er hat an der Besprechung ___.','teilgenommen','geteilnehmen','teilnehmen','teilgenimmt','teil-ge-nommen.'],
['Sie hat zwei Jahre in Köln ___.','studiert','gestudiert','studieren','studiere','-ieren fe’llarida ge- yo‘q.']
]}
];

let essays=[
['Auftakt','Sollte man jeden Tag fest planen?','Erörtern Sie Vor- und Nachteile eines festen Tagesplans (ca. 100–150 Wörter).','Ein fester Tagesplan kann Orientierung bieten, insbesondere wenn mehrere Verpflichtungen gleichzeitig zu bewältigen sind. Wer Prioritäten setzt, vermeidet unnötigen Zeitdruck und erkennt frühzeitig, welche Aufgaben verschoben werden können. Allerdings wäre es problematisch, jede Minute im Voraus festzulegen. Unvorhergesehene Ereignisse gehören zum Alltag und lassen sich nicht vollständig kontrollieren. Darüber hinaus kann eine zu strikte Planung die Freude an spontanen Begegnungen beeinträchtigen. Meines Erachtens ist deshalb eine flexible Struktur vorzuziehen: Ich würde die wichtigsten Aufgaben notieren, ausreichend Puffer einplanen und die übrige Zeit bewusst offenlassen. Entscheidend ist nicht, möglichst viele Punkte abzuhaken, sondern die eigenen Ziele zu erreichen, ohne die persönliche Erholung zu vernachlässigen.'],
['Zeitgefühl','Beschleunigung und Lebensqualität','Nehmen Sie begründet Stellung zur Aussage: Zeitersparnis macht das Leben besser.','Technischer Fortschritt ermöglicht es, zahlreiche Aufgaben in kürzerer Zeit zu erledigen. Daraus folgt jedoch nicht zwangsläufig eine höhere Lebensqualität. Häufig werden eingesparte Minuten unmittelbar mit weiteren Verpflichtungen gefüllt. Infolgedessen steigt der Druck, ständig erreichbar und produktiv zu sein. Andererseits wäre es unangemessen, technische Möglichkeiten grundsätzlich abzulehnen: Sie können körperliche Belastung verringern und den Zugang zu Informationen erleichtern. Entscheidend ist vielmehr, wie die gewonnene Zeit genutzt wird. Wer bewusst Grenzen setzt und Erholungsphasen schützt, kann von Beschleunigung profitieren. Auch Arbeitgeber sollten dazu beitragen, indem sie klare Regeln für die Erreichbarkeit vereinbaren. Zusammenfassend lässt sich sagen, dass nicht die Geschwindigkeit an sich, sondern der selbstbestimmte Umgang mit Zeit unsere Lebensqualität prägt.'],
['Vereine heute','Ehrenamt im Wandel','Schlagen Sie Maßnahmen vor, um jüngere Mitglieder für Vereine zu gewinnen.','Viele Vereine stehen vor der Herausforderung, jüngere Menschen langfristig einzubinden. Ein wesentlicher Grund dafür könnte sein, dass traditionelle Mitgliedschaftsmodelle nicht immer mit Ausbildung, Beruf und Familie vereinbar sind. Statt eine dauerhafte Mitarbeit vorauszusetzen, könnten Vereine zeitlich begrenzte Projekte anbieten. Darüber hinaus wäre es sinnvoll, jüngeren Mitgliedern echte Mitbestimmung zu ermöglichen. Digitale Kommunikationskanäle können zwar die Organisation erleichtern, ersetzen jedoch nicht den persönlichen Austausch. Damit auch weniger technikaffine Menschen beteiligt bleiben, sollten analoge Angebote erhalten werden. Aus meiner Sicht ist es besonders wichtig, dass ehrenamtliche Arbeit Anerkennung findet, ohne zusätzlichen Leistungsdruck zu erzeugen. Ein Verein gewinnt dauerhaft an Attraktivität, wenn seine Mitglieder eigene Ideen verwirklichen und Verantwortung in angemessenem Umfang übernehmen können.'],
['Vereine heute','Mitbestimmung und Verantwortung','Erörtern Sie, warum Vereine transparente Entscheidungen brauchen.','Transparenz stellt eine zentrale Voraussetzung für das Vertrauen in einen Verein dar. Wenn nur wenige Personen über wichtige Angelegenheiten entscheiden, kann bei anderen Mitgliedern der Eindruck entstehen, dass ihre Interessen keine Rolle spielen. Eine nachvollziehbare Entscheidungsfindung trägt hingegen dazu bei, Konflikte konstruktiv auszutragen. Dies bedeutet nicht, dass jede Kleinigkeit gemeinsam diskutiert werden muss. Der Vorstand sollte selbstverständlich handlungsfähig bleiben. Grundlegende Fragen, etwa die Verwendung größerer Geldbeträge oder die langfristige Ausrichtung, bedürfen jedoch einer angemessenen Beteiligung. Ich halte klare Zuständigkeiten, zugängliche Protokolle und regelmäßige Abstimmungen für sinnvoll. So lässt sich Verantwortung verteilen, ohne unnötige Bürokratie zu schaffen. Letztendlich ist Mitbestimmung nicht nur ein Recht, sondern auch eine Möglichkeit, sich aktiv für gemeinsame Ziele einzusetzen.'],
['Zuletzt online','Digitale Erreichbarkeit','Diskutieren Sie die Vor- und Nachteile ständiger digitaler Erreichbarkeit.','Ständige Erreichbarkeit erleichtert zweifellos die Kommunikation und ermöglicht es, bei dringenden Problemen rasch zu reagieren. Sie kann insbesondere für Menschen mit räumlich entfernten Angehörigen von Vorteil sein. Dennoch birgt die Erwartung, jederzeit antworten zu müssen, erhebliche Nachteile. Wer regelmäßig unterbrochen wird, kann sich weniger gut auf anspruchsvolle Tätigkeiten konzentrieren. Außerdem verschwimmen die Grenzen zwischen Beruf und Privatleben. Meiner Ansicht nach sollten wir daher zwischen dringenden Mitteilungen und gewöhnlichen Nachrichten unterscheiden. Feste Kommunikationszeiten sowie verständliche Einstellungen für Benachrichtigungen könnten dabei helfen. Gleichzeitig sollte keine Person aus wichtigen Diensten ausgeschlossen werden, nur weil sie nicht rund um die Uhr online sein möchte. Eine verantwortungsvolle digitale Kultur erfordert klare Absprachen und gegenseitigen Respekt.'],
['Unser Zuhause','Gemeinschaftlich wohnen','Entwerfen Sie ein gemeinschaftliches Wohnkonzept und erklären Sie mögliche Schwierigkeiten.','Ein gemeinschaftliches Wohnkonzept sollte sowohl individuelle Rückzugsmöglichkeiten als auch Orte der Begegnung bieten. Denkbar wäre ein Gebäude mit kleinen privaten Wohnungen, einer gemeinsamen Werkstatt und einem Garten. Auf diese Weise ließen sich selten genutzte Gegenstände teilen, wodurch Kosten und Ressourcen gespart werden könnten. Allerdings führt die gemeinsame Nutzung nicht automatisch zu einem harmonischen Zusammenleben. Unterschiedliche Vorstellungen von Sauberkeit, Ruhe und Verantwortlichkeit können Konflikte hervorrufen. Deshalb müssten Regeln für die Nutzung und Pflege gemeinsamer Bereiche vereinbart werden. Ich würde außerdem regelmäßige, freiwillige Treffen organisieren, bei denen Probleme frühzeitig angesprochen werden können. Voraussetzung ist, dass die Privatsphäre aller Bewohner respektiert wird. Ein solches Modell wäre attraktiv, sofern gemeinschaftliche Angebote als Möglichkeit und nicht als Verpflichtung verstanden werden.'],
['Porträt','Wann ist eine Erfindung wertvoll?','Beurteilen Sie technische Neuerungen anhand gesellschaftlicher Kriterien.','Eine Erfindung wird häufig danach beurteilt, wie neuartig oder technisch komplex sie ist. Aus gesellschaftlicher Perspektive reicht dieses Kriterium jedoch nicht aus. Eine Lösung kann beeindruckend sein und trotzdem kaum Nutzen für den Alltag bringen. Umgekehrt besitzen einfache Verbesserungen mitunter einen erheblichen Wert, wenn sie Menschen entlasten oder Ressourcen einsparen. Darüber hinaus sollte berücksichtigt werden, ob die Neuerung zuverlässig, erschwinglich und für unterschiedliche Bevölkerungsgruppen zugänglich ist. Langfristige Folgen verdienen ebenfalls Aufmerksamkeit, da technische Vorteile mit ökologischen oder sozialen Belastungen einhergehen können. Meines Erachtens sollten Innovationen deshalb anhand mehrerer Kriterien beurteilt werden. Eine wertvolle Erfindung ist nicht unbedingt die komplizierteste Lösung, sondern eine, die ein tatsächliches Problem nachhaltig, sicher und möglichst fair bewältigt.'],
['Nachhaltiges Dorf','Nachhaltigkeit vor Ort','Entwickeln Sie eine Initiative zur Ressourcenschonung in Ihrer Nachbarschaft.','Viele Gegenstände werden im Privathaushalt nur selten benötigt, obwohl sie Anschaffungs- und Lagerkosten verursachen. Eine gemeinschaftliche Leihstation könnte hier Abhilfe schaffen. Bewohnerinnen und Bewohner könnten Werkzeuge, Gartenmaterial oder andere geeignete Gegenstände ausleihen, statt sie einzeln zu kaufen. Eine solche Initiative würde nicht nur Ressourcen schonen, sondern auch Gelegenheiten für nachbarschaftliche Begegnungen schaffen. Allerdings muss die Organisation verlässlich sein: Zuständigkeiten für Wartung, Rückgabe und mögliche Schäden sollten von Anfang an geklärt werden. Ich würde mit einer überschaubaren Anzahl von Gegenständen beginnen und anschließend die Erfahrungen auswerten. Dabei wäre es wichtig, auch Menschen ohne Smartphone einen Zugang zu ermöglichen. Wenn das Angebot tatsächlich gebraucht wird, könnte es schrittweise erweitert werden.']
];

const phrases=[
['Meines Erachtens …','Menimcha …'],['Aus meiner Sicht …','Mening nuqtayi nazarimdan …'],['Es lässt sich feststellen, dass …','Shuni aniqlash mumkinki …'],['Daraus ergibt sich, dass …','Bundan kelib chiqadiki …'],['Ein wesentlicher Einwand besteht darin, dass …','Muhim e’tiroz shundan iboratki …'],['Dem ist entgegenzuhalten, dass …','Bunga qarshi shuni aytish mumkinki …'],['Nicht zu unterschätzen ist …','Kam baholab bo‘lmaydigan jihat …'],['Unter der Voraussetzung, dass …','… sharti bilan'],['Abschließend lässt sich sagen, dass …','Xulosa qilib aytganda …'],['Es wäre meines Erachtens sinnvoll, …','Menimcha … oqilona bo‘lar edi.']
];

const chapter1Examples=[["Aus der Gewohnheit ist ein fester Teil meines Alltags geworden.","Die Wegweiser erleichtern die Orientierung in der Stadt.","Mit diesem Verfahren bin ich bereits vertraut.","Viele Menschen nehmen kleine Veränderungen kaum wahr.","Ein Perspektivwechsel erweitert den eigenen Blickwinkel.","Der Umzug bedeutete einen Bruch mit der bisherigen Routine.","Die Entdeckung war keineswegs spektakulär.","Wir sollten unsere Entscheidungen regelmäßig hinterfragen.","Ein geregelter Alltag vermittelt Stabilität.","Offenheit gegenüber Kritik erleichtert das Lernen.","Ich verzichte bewusst auf unnötige Termine.","Der gesellschaftliche Wandel betrifft auch unseren Alltag.","Eine Abweichung vom Zeitplan ist durchaus möglich.","Verlässliche Informationen sind für die Planung unverzichtbar.","Ich nehme teil, sofern ich rechtzeitig Feierabend habe.","Es handelt sich nicht bloß um eine Frage der Zeit.","Wir überprüfen die Ergebnisse regelmäßig.","Neue Erfahrungen können unseren Horizont erweitern."],["Die Entscheidung ist dringend, aber nicht besonders wichtig.","Die Anforderungen an das Team sind gestiegen.","Mehrere Aufgaben konkurrieren um unsere Aufmerksamkeit.","Ich habe lediglich zwei Termine verschoben.","Die Erwartungen der Kundschaft sind hoch.","Berufliche Verpflichtungen lassen sich nicht immer verschieben.","Die Teilnahme setzt eine Anmeldung voraus.","Man muss zwischen Dringlichkeit und Bedeutung unterscheiden.","Wir planen einen zeitlichen Puffer ein.","Unvorhergesehene Ereignisse können den Zeitplan verändern.","Mein Vormittag ist vollständig durchgetaktet.","Ein klarer Plan vermittelt Sicherheit.","Wir haben uns spontan zu einem Spaziergang entschlossen.","Die Frist ist abgelaufen; folglich müssen wir umplanen.","Ich erledige wichtige Aufgaben zuerst.","Die wesentlichen Argumente stehen am Anfang.","Eine lückenlose Dokumentation ist hier erforderlich.","Trotz der Verzögerung bleibt das Team handlungsfähig."],["Das Zeitempfinden hängt von unserer Aufmerksamkeit ab.","Die Ergebnisse lassen sich objektiv überprüfen.","Die Bewertung fällt zwangsläufig subjektiv aus.","Im Laufe der Zeit verändert sich unsere Erinnerung, weshalb der Zeitverlauf eine Rolle spielt.","Das Projekt erwies sich als äußerst anspruchsvoll.","Sie war so vertieft in ihre Arbeit, dass sie die Zeit vergaß.","Bis zur Entscheidung verstrichen mehrere Wochen.","Der Hinweg war lang, der Rückweg hingegen kurz.","Rückblickend würde ich anders entscheiden.","Ein abwechslungsreicher Alltag bleibt oft besser in Erinnerung.","Diese Begegnung ist mir in guter Erinnerung geblieben.","Die Lösung ist scheinbar einfach, birgt jedoch Risiken.","Die beiden Aussagen wirken zunächst widersprüchlich.","Ein Beispiel soll den Unterschied verdeutlichen.","Die Bedeutung eines Ausdrucks erschließt sich aus dem Kontext.","Die Untersuchung umfasst einen Zeitraum von drei Jahren.","Wir haben uns intensiv mit der Frage beschäftigt.","Man sollte nicht jede freie Minute verplanen."],["Unter Zeitdruck passieren häufiger Flüchtigkeitsfehler.","Die Beschleunigung vieler Arbeitsabläufe hat auch Nachteile.","Ein Spaziergang ermöglicht eine bewusste Entschleunigung.","Technischer Fortschritt verändert unsere Arbeitsweise.","Bitte melden Sie die Störung unverzüglich.","Die Beteiligten müssen ihre Aufgaben koordinieren.","Für das Gespräch steht ein kurzes Zeitfenster zur Verfügung.","Diese Errungenschaft erleichtert vielen Menschen den Alltag.","Hohe Geschwindigkeit bedeutet keineswegs hohe Qualität.","Es geht nicht um Eile, sondern vielmehr um Effizienz.","Jeder Mensch hat seinen eigenen Rhythmus.","Die Verfügbarkeit des Dienstes ist eingeschränkt.","Für die Teilnahme ist eine Anmeldung erforderlich.","Permanente Unterbrechungen erschweren konzentriertes Arbeiten.","Ständige Erreichbarkeit kann belastend sein.","Die Verantwortung für diese Entscheidung trägt die Leitung.","Nach der Arbeit brauche ich Zeit zur Erholung.","Langfristig lohnt sich eine sorgfältige Planung."],["Der Verein bietet regelmäßig Veranstaltungen an.","Viele Menschen übernehmen ein Ehrenamt.","Gemeinsame Projekte stärken den sozialen Zusammenhalt.","Die Herkunft eines Menschen sagt wenig über seine Fähigkeiten aus.","Das Treffen kam erst nach mehreren Anläufen zustande.","Engagierte Mitglieder übernehmen zusätzliche Aufgaben.","Sie halfen, ohne eine Gegenleistung zu erwarten.","Jedes Mitglied darf Vorschläge einreichen.","Die Finanzierung stellt eine erhebliche Herausforderung dar.","Der Verein möchte mehr Nachwuchs gewinnen.","Die Aufgaben sollten gerecht verteilt werden.","Zu starre Regeln können die Mitarbeit erschweren.","Hohe Gebühren wirken auf Interessierte abschreckend.","Wir bedanken uns für Ihre aktive Mitarbeit.","Die Verwendung der Beiträge muss transparent sein.","Viele Jugendliche beteiligen sich an dem Projekt.","Barrierefreie Räume ermöglichen gesellschaftliche Teilhabe.","Das Angebot soll dauerhaft bestehen bleiben."],["Die Mitgliedschaft kann online beantragt werden.","Mitbestimmung stärkt das Vertrauen in gemeinsame Entscheidungen.","Die Regelung gilt ausschließlich für neue Mitglieder.","Der Vorstand legt den Jahresbericht vor.","Bei der Abstimmung darf niemand übergangen werden.","Die Informationen müssen allen zugänglich sein.","Der Vorschlag wurde ausführlich diskutiert.","Nach der Debatte fand eine Abstimmung statt.","Technikaffine Mitglieder unterstützen andere bei der Bedienung.","Hohe Hürden können Menschen von der Teilnahme ausschließen.","Eine lebendige Debatte erfordert unterschiedliche Perspektiven.","Veränderungen führen nicht zwangsläufig zu Konflikten.","Aus dem Scheitern eines Vorhabens können wir lernen.","Der Einwand war kritisch, aber konstruktiv.","Konflikte sollten respektvoll ausgetragen werden.","Die Initiative hat eine wichtige Debatte angestoßen.","Die Entscheidung muss für alle nachvollziehbar sein.","Auch neue Mitglieder können an der Planung mitwirken."],["Der fachliche Austausch erweitert unsere Perspektiven.","Ich habe die Benachrichtigungen während der Sitzung ausgeschaltet.","Ständige Anrufe unterbrechen den Arbeitsfluss.","Beim Medienkonsum kommt es auf das richtige Maß an.","Konzentriertes Lesen erfordert ungestörte Zeit.","Womöglich unterschätzen wir die Wirkung solcher Gewohnheiten.","Eine oberflächliche Recherche reicht hierfür nicht aus.","Der tägliche Medienkonsum lässt sich bewusst begrenzen.","Sämtliche Geräte wurden vor Beginn ausgeschaltet.","Wir müssen digitale Medien nicht aus dem Alltag verbannen.","Die Kritik an der Maßnahme ist teilweise gerechtfertigt.","Ich deaktiviere unnötige Hinweise auf meinem Telefon.","Sie hat einen störungsfreien Arbeitsplatz eingerichtet.","Flexible Regeln erweitern unseren Handlungsspielraum.","Jedes Individuum hat unterschiedliche Bedürfnisse.","Die Gestaltung des Arbeitsplatzes beeinflusst unsere Konzentration.","Soziale Medien können unsere Wahrnehmung beeinflussen.","Selbstbestimmung setzt bewusste Entscheidungen voraus."],["Die Privatsphäre anderer muss respektiert werden.","Bitte geben Sie persönliche Informationen nicht ungefragt weiter.","Die Folgen einer Veröffentlichung sind schwer abzuschätzen.","Wir sollten mögliche Risiken im Voraus bedenken.","Die Nachricht schien zunächst harmlos.","Die Weiterleitung dieser Datei ist nicht gestattet.","Die Beiträge richten sich an ein breites Publikum.","Mit sensiblen Daten muss man verantwortungsvoll umgehen.","Vor der Veröffentlichung ist eine Einwilligung erforderlich.","Die Teilnahme an der Befragung ist freiwillig.","Eine sichere Alternative wäre ein verschlüsselter Dienst.","Die Einstellungen lassen sich jederzeit ändern.","Medienkompetenz umfasst auch den kritischen Umgang mit Quellen.","Die Angaben im Formular sind unvollständig.","Das Unternehmen muss seine Datennutzung offenlegen.","Du kannst die Unterlagen vorerst behalten.","Fehlendes Vertrauen stellt ein erhebliches Hindernis dar.","Datenschutz ist eine technische und organisatorische Aufgabe."],["Wir suchen eine Unterkunft in der Nähe des Bahnhofs.","Auch in einer Wohngemeinschaft braucht man eine Rückzugsmöglichkeit.","Gemeinsame Erfahrungen stärken das Gefühl der Zugehörigkeit.","Die Einrichtung spiegelt ihre Persönlichkeit wider.","Der Wohnbereich ist großzügig gestaltet.","In Ballungsräumen ist bezahlbarer Wohnraum knapp.","Die Wohnung ist kompakt und funktional eingerichtet.","Das Viertel ist gut an den öffentlichen Nahverkehr angebunden.","In jeder Lebensphase ändern sich die Wohnbedürfnisse.","Das Gebiet ist relativ dicht besiedelt.","Die Wohnungen sollen auch für Familien bezahlbar sein.","Die Wohnfläche beträgt siebzig Quadratmeter.","Zwischen Nähe und Unabhängigkeit besteht ein Spannungsverhältnis.","Die Bewohner nutzen den Garten gemeinschaftlich.","Die gemeinsamen Räume ergänzen die privaten Bereiche.","Das Konzept überzeugt durch seine Flexibilität.","Jeder Mensch braucht einen gewissen persönlichen Freiraum.","Die Nachbarn unterstützen sich gegenseitig."],["Eine gute Nachbarschaft entsteht nicht von selbst.","In großen Wohnanlagen bleibt das Zusammenleben oft anonym.","Das Wohnviertel wurde in den vergangenen Jahren erneuert.","Die Arbeitsplätze sind räumlich voneinander getrennt.","Die räumliche Nähe erleichtert spontane Begegnungen.","Im Tauschregal können gebrauchte Bücher abgelegt werden.","Das Angebot soll möglichst niedrigschwellig sein.","Die Veranstaltung bietet Gelegenheit zum Kennenlernen.","Für die Sauberkeit des Treppenhauses sind alle verantwortlich.","Unklare Regeln können zu Spannungen führen.","Die Hausverwaltung hat eine Beschwerde erhalten.","Probleme sollten frühzeitig angesprochen werden.","Bitte bleiben Sie auch bei Kritik sachlich.","Ein persönliches Gespräch kann den Konflikt entschärfen.","Die Zusammenarbeit beruht auf gegenseitigem Vertrauen.","Zwischen beiden Vorschlägen besteht weitgehende Übereinstimmung.","Wir sollten die unterschiedlichen Bedürfnisse anerkennen.","Die Bewohner müssen gemeinsame Regeln aushandeln."],["Nicht jede technische Neuerung verbessert den Alltag.","Die Erfindung erleichtert die tägliche Arbeit.","Man schreibt den Erfolg häufig einer einzelnen Person zu.","Die Entwicklung des Geräts dauerte mehrere Jahre.","Das Ergebnis war nur durch intensive Zusammenarbeit möglich.","Der erste Versuch verlief nicht wie geplant.","Eine kleine Veränderung brachte eine deutliche Verbesserung.","Das Gerät muss sich als alltagstauglich erweisen.","Die Anlage arbeitet auch bei hoher Belastung zuverlässig.","Die Technik soll für private Haushalte erschwinglich sein.","Die Ergebnisse der Untersuchung sind eindrucksvoll.","Lärm kann eine erhebliche Belastung darstellen.","Die neue Methode soll den Energieverbrauch verringern.","Auch positive Veränderungen können unerwünschte Nebenwirkungen haben.","Der Einsatz der Software spart Zeit.","Die Auswirkungen lassen sich erst später bewerten.","Die Verbesserung kommt vor allem älteren Menschen zugute.","Wir sollten vorhandene Ressourcen sinnvoll nutzen."],["Die Stadt möchte ihre Infrastruktur nachhaltig gestalten.","Ökologische Folgen müssen bei der Planung berücksichtigt werden.","Das Vorhaben muss auch wirtschaftlich sinnvoll sein.","Die langfristige Tragfähigkeit des Konzepts wird noch untersucht.","Der Text beschreibt ein fiktives Beispiel.","Digitale Werkzeuge erleichtern die Zusammenarbeit.","Viele Bewohner bauen gemeinsam Gemüse an.","Die Gemeinde setzt verstärkt auf erneuerbare Energie.","Der Bedarf an Strom schwankt im Tagesverlauf.","Vor der Anschaffung sollten die Gesamtkosten berechnet werden.","Die Geräte müssen regelmäßig gewartet werden.","Eine solche Investition lohnt sich erst langfristig.","Die Aufgaben werden auf mehrere Personen verteilt.","Die Verlässlichkeit der Informationen wurde geprüft.","Änderungen bedürfen einer vorherigen Absprache.","Das Prinzip lässt sich auf andere Projekte übertragen.","Vielen Dank für die hilfreiche Anregung.","Man sollte nicht pauschal über alle Projekte urteilen."]];
if(config){lessons=config.lessons;grammar=config.grammar;essays=config.essays;}
lessons.forEach((l,i)=>{l.words=Array.isArray(l.words)?l.words:l.words.split('\n').map(row=>row.split('|'));if(chapter===1)l.words.forEach((w,k)=>{w[3]=chapter1Examples[i][k];});});
grammar.forEach(g=>{g.examples=Array.isArray(g.examples)?g.examples:g.examples.split('\n').map(row=>row.split('|'));});
const allWords=lessons.flatMap(l=>l.words);
const audioIds=new Map(), pad=n=>String(n+1).padStart(2,'0');
function audioId(text,id){audioIds.set(String(text).trim(),id);}
lessons.forEach((l,i)=>{
  const n=pad(i);audioId(l.text,'text-'+n);audioId(l.opinion,'opinion-'+n);
  l.words.forEach((w,k)=>audioId(w[0],'word-'+n+'-'+pad(k)));
  l.ex.forEach((x,k)=>audioId(x[2],'answer-'+n+'-'+pad(k)));
});
grammar.forEach((g,i)=>g.examples.forEach((r,k)=>audioId(r[0],'grammar-'+pad(i)+'-'+pad(k))));
essays.forEach((a,i)=>audioId(a[3],'essay-'+pad(i)));

// Independent, transparent offline rubric. These checks are evidence of form and
// relevant concepts, not a semantic AI grader; alternative responses may be valid.
let rubric = [
[
[['Odat xavfsizlik yoki yengillik beradi',/gewohnheit|routine|sicher|orientier|stabil|entlast/],['Odatni tanqidiy baholash / o‘zgarishga ochiqlik',/hinterfrag|verander|abweich|offen|bewusst|flexib/]],
[['Foyda: vaqt, xavfsizlik yoki qaror qabul qilish',/entlast|erleichter|spar|sicher|struktur|orientier|effizien|gewohnheit.*hilf/],['Kamchilik: e’tibor, moslashish yoki yangilik cheklanishi',/einschrank|beschrank|langweil|uber(seh|geh)|unflexib|verander|wenig.*aufmerksam|monoton/]],
[['„man“ ishlatilmasligi',/^(?!.*\bman\b)/],['Stabilität va Offenheit saqlanishi',/stabilitat.*offenheit|offenheit.*stabilitat/],['„lässt sich … verbinden“ yoki passiv',/lass[t]?\s+sich.*verbind|kann.*verbunden\s+werden|lasst.*verbinden/]],
[['Odat: takroriy yoki ixtiyoriy xatti-harakat',/wiederkehr|wiederhol|regelmass|freiwill|gewohnheit.*verhalten|routine/],['Majburiyat: erkinlik cheklanishi yoki ichki bosim',/zwang.*(einschrank|druck|muss|unfrei|zwanghaft)|handlungs.*einschrank|kontrollverlust|nicht.*frei/]],
[['Shaxsiy odat yoki reja',/\bich\b|\bmein\w*\b|\bmir\b/],['Sabab / kutilgan foyda',/weil|dadurch|damit|denn|deshalb|um .* zu|so kann|so bekomme|ruhe|konzentration/]]
],
[
[['Tig‘iz jadvalning kamchiligi',/kaum|kein.*(raum|zeit)|wenig|unflexib|stress|druck|uberlast|starr|fehl/],['Kutilmagan voqealar / spontanlik / dam',/unerwart|unvorher|spontan|puffer|pause|ereignis|begegnung|erhol/]],
[['Shoshilinch vazifa yoki misol',/dring|sofort|frist|nachricht|notfall|anruf/],['Muhim vazifa yoki uzoq muddatli maqsad',/wichtig|langfrist|ziel|prufung|vorbereit|gesundheit/],['Taqqoslash yoki farqlash',/wahrend|dagegen|hingegen|aber|jedoch|nicht.*sondern|im gegensatz/]],
[['„zwar … jedoch/aber“ bog‘lovchilari',/\bzwar\b.*\b(jedoch|aber)\b/],['Taqvim to‘la va tanaffus rejalangan',/kalender.*voll.*pause|pause.*kalender.*voll/],['„jedoch plane ich“ / „aber ich plane“ tartibi',/jedoch\s+plan\w*\s+ich|aber\s+ich\s+plan/]],
[['Endi e’tibor bermaslik yoki unutish',/nicht mehr|vergess|aus den augen|nicht.*beacht|nicht.*orientier|verlust|vernachlass/]],
[['Ustuvor maqsadlar',/priorit|ziel|wichtig|aufgab/],['Tanaffus yoki zaxira vaqt',/pause|puffer|erhol|freie zeit|flexib/],['Qayta ko‘rib chiqish yoki boshqa rejalash qoidasi',/uberpruf|kontroll|reflekt|plan|verteil|termin|abends|realist/]]
],
[
[['Kutishda vaqt sekin tuyulishi / diqqat vaqtga qaratilishi',/wart.*(lang|minute|zeit|langsam)|zeit.*wart|ungeduld/],['Qiziqarli ishda vaqt tez o‘tishi / vaqtni unutish',/fessel|interessant|vertief|hintergrund|verges|flieg|flug|schnell/]],
[['Ko‘proq turli taassurotlar yoki xotiralar',/eindruck|eindruc|erinner|erleb|erfahr|abwechsl/],['Ortga nazar tashlash / ko‘proq tafsilot',/ruckblick|mehr|zahlreich|unterschied|vielfal|langer/]],
[['„sodass“ natija bog‘lovchisi',/\bsodass\b|\bso dass\b/],['Mazmun saqlangan: diqqat va vaqt unutish',/konzentrier.*aufgab.*zeit.*vergess/],['Ergash gapda „vergesse“ oxirida',/(sodass|so dass).*zeit.*vergesse[.!?]?$/]],
[['„statt … zu“ shakli',/\bstatt\b.*\bzu\b/],['Muqobil harakat yoki taklif',/soll|kann|besser|statt.*zu.*[,;]/]],
[['Shaxsiy tajriba',/\bich\b|\bmir\b|\bmein\w*\b/],['Vaqtni qanday his qilganini ta’riflash',/zeit|minute|stunde|lang|schnell|flug|kurz|verging/],['Vaziyat yoki sabab',/wahrend|als|weil|beim|bei|gesprach|wart|arbeit|urlaub/]]
],
[
[['Texnologiya vaqtni tejaydi',/zeit.*spar|spar.*zeit|gewonn|schnell|technik/],['Bo‘sh vaqt ko‘paymaydi / qo‘shimcha majburiyat',/weitere|zusatz|verpflicht|aufgab|nicht.*freizeit|mehr.*arbeit|gefullt|fullen/]],
[['Shaxsning mas’uliyati',/einzel|mensch|individu|person|mitarbeit|arbeitnehm/],['Tashkilot / ish beruvchining mas’uliyati',/arbeitgeber|organis|unternehm|firma|betrieb/]],
[['„dennoch“ bog‘lovchisi',/\bdennoch\b/],['Vaqt tejalishi va bo‘sh vaqt oshmasligi',/zeit.*spar|spar.*zeit/],['„dennoch haben wir … nicht mehr Freizeit“ tartibi va mazmuni',/dennoch\s+haben\s+wir.*(nicht.*mehr|keine zusatzliche|weniger).*freizeit/]],
[['Doim / har vaqt aloqada bo‘lish',/jederzeit|immer|standig|permanent|rund um die uhr|ununterbroch/],['Xabar yoki qo‘ng‘iroqqa javob',/anruf|nachricht|reagier|antwort|erreich/]],
[['Ish va dam vaqtini ajratish',/arbeitszeit|feierabend|ausserhalb|ruhe|pause|nach.*arbeit|wochenende/],['Qoidalar: shoshilinchlik yoki belgilangan vaqt',/notfall|dring|zeitfenster|fest|benachrichtig|stumm|nur|regel/]]
],
[
[['Aloqalar va jamoada ishtirok',/begegn|kontakt|teilhab|gemeinsam|integration|austausch/],['Jamiyat birdamligi yoki hamkorlik',/zusammenhalt|solidar|gemeinschaft|vertrauen|unterstutz/]],
[['Qattiq struktura ishtirokni cheklaydi',/erschwer|hinder|abschreck|ausschliess|unflexib|wenig|verhinder/],['Turli hayot sharoitlari / vaqt / yangi a’zolar',/lebenssitu|zeit|mitarbeit|mitglied|nachwuchs|beruf|familie|interess/]],
[['„ohne“ va infinitivli „zu“',/\bohne\b.*\bzu\b/],['Pul yoki mukofot kutmaslik',/gegenleistung|geld|lohn|bezah|vergut|finanz|entgelt|belohn/]],
[['Vazifalarni adolatli taqsimlash',/aufteil|verteil|gerecht|gleich|fair/],['Ortiqcha yuk bitta shaxsda qolmasligi',/belast|einzel|niemand|wenige|uberforder|alle|jeder/]],
[['Yoshlar uchun aniq jalb qilish usuli',/flexib|projekt|digital|sozial|online|event|veranstalt|workshop|sport|kostenlos|schule/],['Yoshlar g‘oyalari / ishtirok imkoniyati',/idee|mitbestimm|teilhab|beteilig|mitwirk|mitarbeit|interess|jugend|mitglied/]]
],
[
[['A’zolik — mansublik',/zugehor|mitglied|beitritt|angehor|verein/],['Mitbestimmung — qarorga ta’sir',/entscheidung|einfluss|beeinfluss|stimme|abstimm|mitentscheid/]],
[['Texnik vosita / bilim yetishmasligi',/zugang|kenntnis|internet|technik|digital|computer|gerat|smartphone/],['Ayrim a’zolarning chetda qolishi',/ausschliess|ausgeschloss|benachteilig|nicht.*teilnehm|fehl.*teilhab/]],
[['wenn / falls ergash gap',/\b(wenn|falls)\b/],['konstruktiv ausgetragen werden shakli',/konstruktiv.*ausgetragen\s+werden/]],
[['Axborot / asoslar ochiq',/zugang|offen|information|grundlag|protokoll|veroffentlich/],['Natija yoki sabablar tushunarli',/nachvollzieh|begrund|ergebnis|erklar|transparenz/]],
[['Shaxsiy pozitsiya yoki teng ovoz / ta’sir',/ich|meines|grundsatz|gleich|stimme|mitglied|einfluss/],['Dalil yoki qarshi fikr',/weil|denn|aber|jedoch|allerdings|fach|sinnvoll|fair|gerecht/]]
],
[
[['Faollik — bandlik / bajarilgan harakat',/beschaftig|aktivitat|tatig|viel.*tun|bewegung/],['Samaradorlik — natija / sifat / muhim vazifa',/produktiv|relevan|qualitat|ergebnis|ziel|effizien|erfolg|wirklich.*erledig/]],
[['Keraksiz bildirishnomalarni o‘chirish',/deaktiv|ausschalt|abschalt|stumm|benachrichtig.*(aus|vermeid|reduzier)/],['Xabarlar uchun belgilangan vaqt',/fest.*zeit|zeitfenster|bestimm.*zeit|nachricht.*zeit|einricht/]],
[['„obwohl“ bog‘lovchisi',/\bobwohl\b/],['Media / raqamli xizmat mavzusi',/digit|medien|handy|online|internet|nachricht|benachrichtig|app|smartphone/],['Zidlikni ifodalovchi ikki gap bo‘lagi',/obwohl[^,]+,\s*\w+|,\s*obwohl\s+\w+/]],
[['Foydalanuvchining roli',/nutzer|nutzende|nutzerin|individu|mensch|verbrauch/],['Xizmat beruvchilar / dizayn',/anbieter|unternehm|gestalt|anwendung|entwickl|plattform/]],
[['Shaxsiy reja',/\bich\b|mein|mir/],['Belgilangan vaqt / chegaralar',/zweimal|einmal|tag|zeit|wahrend|pause|stunde|nur|deaktiv|ausschalt/],['Media yoki telefon bilan bog‘liq faoliyat',/nachricht|anruf|handy|medien|online|internet|app/]]
],
[
[['Xabar qayta yuborilishi',/weiterleit|weitergeb|verbreit|teil|veroffentlich|kopier/],['Boshqa/keng auditoriyaga chiqishi',/publikum|gruppe|andere|gross|offentlich|fremd|unbekannt|mehr.*mensch/]],
[['Rozilik bermaslikning oqibati',/ohne.*zustimm|ohne.*einwillig|wenn.*nicht|zwang|keine.*wahl|alternative/],['Muhim xizmatga kira olmaslik',/zugang|dienst|ausgeschloss|nicht.*nutz|ausschliess/]],
[['„wenn“ shartli gap',/\bwenn\b/],['Ishonchni ta’minlaydigan shart (shaffoflik/ma’lumot nazorati)',/transparen|daten|kontroll|offen|vertrau|sicher|ehrlich/]],
[['Ahamiyat ortishi',/wichtiger|zunehm|mehr.*bedeut|bedeut.*zun|mehr.*aufmerksam|relevan|an.*wichtigkeit/]],
[['Surat ulashish haqidagi pozitsiya yoki rozilik',/foto|bild|zustimm|einverstand|erlaub|recht|privat/],['Dalil: nazorat / maxfiylik / oqibat',/weil|denn|da\b|kontroll|datenschutz|privat|verbreit|risik|folge/]]
],
[
[['Shaxsiy makon / dam / xavfsizlik',/ruckzug|privat|ruhe|sicher|schutz|erhol/],['Mansublik / ehtiyoj / aloqalar',/zugehor|bedurf|gemeinschaft|kontakt|identitat|personlich|familie/]],
[['Arzon joyda uy maydoni kichik yoki uy yetishmaydi',/bezahlbar|gunstig|preiswert|miete|wohnraum/],['Keng uy narxi yuqori / ziddiyat',/teuer|gross|preis|wenig.*platz|klein|knapp|wohnflach/]],
[['„während“ bog‘lovchisi',/\bwahrend\b/],['Ruhe va markazda yashash taqqoslangan',/ruhe.*zentral|zentral.*ruhe/],['„während ich Ruhe bevorzuge“ ergash gap tartibi',/wahrend\s+ich\s+ruhe\s+bevorzuge/]],
[['Partizip-II aniqlovchi: „gemeinschaftlich genutzte Räume“',/gemeinschaftlich\s+genutzte\s+raume/]],
[['Shaxsiy uy turi yoki sharoit',/wohnung|haus|wohnen|raum|zimmer|wohnmodell/],['Joylashuv, qulaylik, shaxsiy yoki umumiy makon',/garten|gemeinschaft|privat|ruhig|zentral|verkehr|gross|klein|licht|platz/]]
],
[
[['Yaqinlikning o‘zi yetmasligi / anonimlik',/nahe|anonym|raumlich|allein|isolier|unbekannt/],['Birga faoliyat yoki uchrashuv yetishmasligi',/begegn|kontakt|aktivit|gelegen|gemeinsam|kennen|fehl/]],
[['Shovqin / tinchlik',/larm|laut|ruhe|musik|nacht/],['Boshqa nizo: tozalik / umumiy joy / maxfiylik',/sauber|mull|raum|nutz|privat|park|hund|haustier/]],
[['„wenn“ bog‘lovchisi',/\bwenn\b/],['Shikoyatni xolis yoki erta bildirish',/beschwerd.*angesprochen|beschwerd.*sachlich|beschwerd.*fruh/],['Ergash gapda „werden“ oxirida',/wenn[^,]*werden\s*,/]],
[['Yashash binosi uchun muayyan faoliyat',/cafe|treffen|garten|projekt|fest|tausch|spiel|essen|reinig|gemeinschaft|abend|kochen/],['Oson qatnashish / ixtiyoriylik / muntazamlik',/ohne anmeldung|alle|freiwill|kostenlos|monat|woche|regelmass|offen|niedrigschwellig/]],
[['Xushmuomala murojaat',/konnten sie|bitte|wurden sie|ich ware|dankbar|entschuldig|wurde mich freuen/],['Tungi shovqin / tovushni pasaytirish',/larm|laut|lautstarke|abend|nacht|ruhe|schlaf/]]
],
[
[['Hamkorlikdagi rivojlanish',/gemeinsam|gemeinschaft|zusammenarbeit|team|mehrere|kollektiv|forsch/],['Avvalgi g‘oyalar / yillar davomidagi rivoj',/fruher|idee|aufbau|entwicklung|versuch|jahr|verbesser/]],
[['Ishonchlilik / mustahkamlik',/zuverlass|sicher|robust|funktionier/],['Tushunarlilik / foydalanish qulayligi',/verstand|einfach|benutzer|leicht|praktisch|bedien/],['Hamyonboplik / foydalanish imkoniyati',/erschwinglich|bezahlbar|gunstig|preiswert|zugang/]],
[['Aktiv ega va fe’l: „Man schreibt … zu“',/\bman\s+schreibt\b.*\bzu\b|\b\w+\s+schreib\w*\b.*\bzu\b/],['Neuerungen va Erfinder mazmuni',/neuerung.*erfinder|erfinder.*neuerung/],['Passiv yordamchi fe’li ishlatilmagan',/^(?!.*\bwerden\b)/]],
[['Birovga foyda/afzallik keltirish',/profitier|vorteil|nutzen|hilf|gut.*fur|zugute|forder/]],
[['Texnik yechim / mahsulot misoli',/flasche|technik|gerat|maschine|smartphone|computer|app|fahrrad|lampe|energie|auto|losung|werkzeug/],['Baholash: foyda, xarajat, cheklov yoki shart',/spar|nutzen|vorteil|nachteil|kost|jedoch|weil|ressourc|sicher|halt|abhang/]]
],
[
[['Ekologik maqsad',/okolog|umwelt|ressourc|nachhalt/],['Ijtimoiy birdamlik',/sozial|zusammenhalt|gemeinschaft/],['Iqtisodiy hayotiylik',/wirtschaft|tragfahig|finanz|okonom/]],
[['Asbob-uskunani saqlash yoki ta’mirlash',/wart|repar|pfleg|gerat.*kontroll/],['Xarajatlar va mas’uliyat',/kost|zustandig|verantwort|regel|verteil/]],
[['„dadurch“ bog‘lovchisi',/\bdadurch\b/],['Asbob bo‘lishish, kam xarid',/teil.*werkzeug.*weniger.*gerat|werkzeug.*teil.*weniger.*gerat/],['„dadurch kaufen sie“ V2 tartibi',/dadurch\s+kaufen\s+(sie|die bewohner)/]],
[['Hududlar sharoitlari har xil',/region|unterschied|lokal|ort|gegend|verschieden/],['Resurs, ijtimoiy yoki iqtisodiy shartlar',/ressourc|sozial|wirtschaft|struktur|beding|klima|bedarf|kultur/]],
[['Aniq jamoaviy tashabbus',/leih|tausch|garten|projekt|station|recycling|gemeinschaft|werkzeug|initiative|solar/],['Amalga oshirish yoki mas’uliyat sharti',/zustandig|wart|kosten|regel|plan|organis|klar|teilnehm|mussen|finanz/]]
]
];
if(config)rubric=config.rubric.map(rows=>rows.map(criteria=>criteria.map(([label,pattern])=>[label,new RegExp(pattern)])));
function normalizeDe(v){return String(v||'').toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').replace(/[^a-z0-9,.;!?\-\s]/g,' ').replace(/\s+/g,' ').trim();}
const comparable=v=>String(v||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const tokens=v=>normalizeDe(v).match(/[a-z]+/g)||[];
const functionWords=new Set('ich du er sie es wir ihr man mein meine mir mich ein eine einer einen einem einem der die das den dem des und oder aber weil denn wenn obwohl wahrend jedoch daher dass so zu im in am an aus auf mit ohne fur von bei nach vor ist sind war waren sein hat haben kann konnen muss mussen soll sollten wird werden wurde wurden nicht kein keine auch mehr weniger als durch zum zur um sich sehr noch nur immer damit dadurch deshalb'.split(' '));
const isTransform=(i,k)=>k===2||(chapter===1&&((i===2||i===8)&&k===3));
function languageNotes(value,phrase){
  const notes=[], norm=normalizeDe(value), words=tokens(value);
  if(!phrase&&value.trim()&&!/^[A-ZÄÖÜ]/.test(value.trim()))notes.push('Gapni bosh harf bilan boshlang.');
  if(!phrase&&words.length>5&&!/[.!?]$/.test(value.trim()))notes.push('Gap oxirida tinish belgisi kerak.');
  if(/\b(deshalb|dadurch|dennoch|folglich|somit|daher|trotzdem|andernfalls)\s+(ich|du|er|sie|wir|ihr|man)\s+(habe[n]?|hat|bin|sind|ist|kann|konnen|muss|mussen|gehe[n]?|mache[n]?|plane[n]?|kaufen|arbeitet)\b/.test(norm))notes.push('Bog‘lovchi ravish gap boshida kelsa, tuslangan fe’l undan keyin: „Deshalb gehe ich …“.');
  if(/\b(weil|obwohl|dass|wenn|falls|sodass)\s+(ich|du|er|sie|wir|ihr|man|es)\s+(bin|bist|ist|sind|habe|hat|haben|kann|konnen|muss|mussen|werde|werden)\s+\w+/.test(norm))notes.push('Ergash gapda tuslangan fe’l odatda oxirida bo‘ladi: „weil ich Zeit habe“.');
  if(/\b(geverstanden|geerklart|gebezahlt|gestudiert|geanrufen)\b/.test(norm))notes.push('Partizip II shaklini tekshiring: verstanden, erklärt, bezahlt, studiert, angerufen.');
  return notes;
}
function evaluateAnswer(i,k,value){
  const l=lessons[i], model=l.ex[k][2], norm=normalizeDe(value), ws=tokens(value), exact=comparable(value)===comparable(model);
  const criteria=(rubric[i][k]).map(([label,re])=>({label,met:exact||re.test(norm)}));
  const realWords=ws.filter(w=>functionWords.has(w)).length;
  const seen=criteria.filter(c=>c.met).length;
  const short=ws.length<2||(!exact&&ws.length<4&&seen===0);
  const substantive=criteria.filter((c,j)=>c.met&&!String(rubric[i][k][j][1]).startsWith('/^(?!')).length;
  const repetitive=ws.length>=5&&new Set(ws).size/ws.length<.35;
  const gibberish=!exact&&(short||repetitive||(substantive===0&&realWords===0)||/(.)\1{6,}/.test(norm));
  return {exact,criteria,seen,gibberish,notes:languageNotes(value,i===8&&k===3),model,transform:isTransform(i,k)};
}
function exerciseFeedback(i,k,value){
  if(!value.trim())return '<p class="m">Avval nemis tilida javob yozing.</p>';
  const r=evaluateAnswer(i,k,value);
  const title=r.exact?'✓ Namunaviy javobga mos':r.gibberish?'Javobni qayta yozing':r.seen===r.criteria.length?'✓ Barcha mezonlar aniqlandi':r.seen?'Qisman mos — fikrni to‘ldiring':'Mezonlar hozircha aniqlanmadi';
  let html='<h4>'+e(title)+'</h4><p class="m">Sizning javobingiz</p>'+dp(value)+(r.gibberish?'<p>Tushunarli nemischa javob yetarli emas. Savolga mos so‘zlar va to‘liq gap yozing.</p>':'<p>Topilgan mezonlar: <b>'+r.seen+'/'+r.criteria.length+'</b></p>')+
    '<ul>'+r.criteria.map(c=>'<li class="'+(c.met?'c1k-met':'c1k-unmet')+'">'+(c.met?'✓ ':'○ ')+e(c.label)+'</li>').join('')+'</ul>';
  if(r.notes.length)html+='<h4>Grammatika va imlo bo‘yicha eslatmalar</h4><ul>'+r.notes.map(n=>'<li>'+e(n)+'</li>').join('')+'</ul>';
  html+='<h4>Namunaviy javob bilan taqqoslang</h4>'+details('Namunaviy javobni ochish',dp(r.model))+'<p class="m">'+(r.transform?'Gap tuzilishidagi belgilarga e’tibor bering.':'Boshqacha, asosli javob ham to‘g‘ri bo‘lishi mumkin.')+' Bu avtomatik, mahalliy mezon tekshiruvi — to‘liq AI grammatik yoki mazmuniy baholash emas.</p>';
  return html;
}
function bindExerciseCheck(btnId,inputId,outId,i,k){
  bind(btnId,()=>{const out=document.getElementById(outId),val=document.getElementById(inputId).value;out.innerHTML=exerciseFeedback(i,k,val);out.hidden=false;});
}
function essayFeedback(i,value){
  if(!value.trim())return '<p>Avval insho yozing.</p>';
  const ws=tokens(value),n=ws.length,norm=normalizeDe(value);
  const connectors=['weil','obwohl','dennoch','deshalb','daher','folglich','zudem','ausserdem','einerseits','andererseits','allerdings','jedoch','wahrend','indem','damit','folglich','somit','zusammenfassend','abschliessend','infolgedessen','daruber hinaus','meines erachtens','meiner ansicht nach'];
  const used=[...new Set(connectors)].filter(s=>new RegExp('\\b'+s+'\\b').test(norm));
  const sentenceCount=(value.match(/[.!?](?:\s|$)/g)||[]).length;
  const checks=[['100–150 so‘zli hajm',n>=100&&n<=150],['Kamida 3 xil bog‘lovchi / matn iborasi',used.length>=3],['Kirish / o‘z pozitsiyangiz',/meines erachtens|meiner ansicht|aus meiner sicht|ich (denke|finde|halte|bin|wurde)|meiner meinung|grundsatzlich/.test(norm)],['Sabab yoki dalil',/weil|denn|beispiel|daher|grund|deshalb|infolgedessen/.test(norm)],['Qarshi fikr / nuans',/aber|jedoch|allerdings|dennoch|andererseits|obwohl/.test(norm)],['Xulosa',/zusammenfassend|abschliessend|letztendlich|insgesamt|fazit|schluss|daraus folgt/.test(norm)],['Bir nechta tugallangan gap',sentenceCount>=4]];
  const notes=languageNotes(value,false);
  const german=ws.filter(w=>functionWords.has(w)).length;
  let html='<h4>'+((n<5||german===0)?'Nemischa insho yetarli emas':'Insho tahlili')+'</h4><p>'+n+' so‘z · '+used.length+' xil bog‘lovchi · '+sentenceCount+' tugallangan gap</p><ul>'+checks.map(([l,m])=>'<li class="'+(m?'c1k-met':'c1k-unmet')+'">'+(m?'✓ ':'○ ')+e(l)+'</li>').join('')+'</ul>';
  if(used.length)html+='<p><b>Bog‘lovchilar:</b> '+e(used.join(', '))+'</p>';
  if(notes.length)html+='<h4>Til bo‘yicha eslatma</h4><ul>'+notes.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>';
  return html+'<p class="m">Tuzilish, hajm va ayrim til belgilarini mahalliy tekshirish. To‘liq C1 daraja bahosi yoki AI tahlili emas. Mazmunni namunaviy insho bilan solishtiring.</p>';
}

const $q=s=>document.querySelector(s);
const e=s=>esc(s);
const de=s=>'<span lang="de" translate="no">'+e(s)+'</span>';
const p=s=>'<p>'+e(s)+'</p>';
const dp=s=>'<p class="dp" lang="de" translate="no">'+e(s)+'</p>';
const details=(name,body)=>'<details class="card c1k-details"><summary>'+e(name)+'</summary>'+body+'</details>';
const btn=(id,label,alt=true)=>'<button type="button" class="btn'+(alt?' alt':'')+'" id="'+id+'">'+e(label)+'</button>';
const tile=(id,icon,title,sub,german=true)=>'<button type="button" class="lv" id="'+id+'"><i>'+e(icon)+'</i><div><span'+(german?' lang="de" translate="no"':'')+'>'+e(title)+'</span><small>'+e(sub)+'</small></div></button>';
const source='<p class="m">Aspekte neu C1 darsligi mavzulari asosida tayyorlangan mustaqil Deutschbek kursi. Matnlar, misollar va topshiriqlar original; rasmiy darslikning nusxasi emas. <a href="https://www.klett-sprachen.de/aspekte-neu-c1/t-1/9783126050340" target="_blank" rel="noopener noreferrer">Klett — rasmiy darslik</a>.</p>';
const statsKey=()=> 'c1-kapitel'+chapter+'-v1:'+goalKey();
const empty=()=>({lessons:{},known:{},drafts:{},grammar:{},essays:{},final:null});
function progress(){const v=store.get(statsKey());return v&&v.lessons&&v.known&&v.drafts&&v.grammar&&v.essays?v:empty();}
function save(mut){const s=progress();mut(s);store.set(statsKey(),s);return s;}
function bind(id,fn){const x=document.getElementById(id);if(x)x.onclick=fn;}
function setup(back,title,html){
  exStop();if(typeof VK!=='undefined')VK='lesson';
  const view=$q('#view');view.innerHTML='<button type="button" class="back" id="c1k-back">‹ Orqaga</button><div class="c1k"><h2>'+title+'</h2><p class="m c1k-audio-status" id="c1k-audio-status" role="status" aria-live="polite" hidden></p>'+html+'</div>';
  bind('c1k-back',back);
  if(!document.getElementById('c1k-style')){
    const style=document.createElement('style');style.id='c1k-style';style.textContent='.c1k [hidden]{display:none!important}\n.c1k .c1k-details{margin:10px 0}.c1k summary{cursor:pointer;font-weight:700;padding:5px 0}.c1k details[open] summary{margin-bottom:12px}\n.c1k p{line-height:1.65;overflow-wrap:anywhere}.c1k textarea{box-sizing:border-box;width:100%;min-height:104px;resize:vertical;font:inherit;color:inherit;background:transparent;border:1px solid currentColor;border-radius:12px;padding:12px}\n.c1k .c1k-ex{margin:14px 0}.c1k .c1k-ex h3{margin-top:0}.c1k progress{width:100%;height:10px}.c1k .c1k-actions{display:flex;gap:8px;flex-wrap:wrap}.c1k .c1k-actions button{flex:1;min-width:110px}\n.c1k .c1k-correct{outline:2px solid #20a66b}.c1k .c1k-wrong{outline:2px solid #dc5050}\n.c1k .c1k-flash{width:100%;color:inherit;text-align:center;min-height:144px;display:grid;place-items:center;font-size:1.3rem}.c1k .c1k-draft-status{font-size:.85rem;opacity:.8}\n.c1k .c1k-word{display:grid!important;grid-template-columns:minmax(0,1fr) 46px;gap:12px;align-items:center;margin:9px 0;padding:13px 15px}\n.c1k .c1k-word>div{min-width:0;max-width:100%;overflow-wrap:break-word;word-break:normal}\n.c1k .c1k-word .c1k-term{display:block;font-size:1.1rem;line-height:1.45;font-weight:750;overflow-wrap:break-word;word-break:normal}\n.c1k .c1k-word .c1k-meaning{display:block;font-size:1rem;line-height:1.45;margin-top:4px}\n.c1k .c1k-word .c1k-pron{display:block;font-size:.83rem;line-height:1.4;margin-top:5px;opacity:.8}\n.c1k .c1k-word .c1k-speaker{box-sizing:border-box!important;display:inline-grid!important;place-items:center;width:46px!important;min-width:46px!important;max-width:46px!important;height:46px!important;min-height:46px!important;flex:none!important;margin:0!important;padding:0!important;border-radius:13px;font-size:20px;line-height:1;justify-self:end;align-self:center}\n.c1k button[aria-pressed="true"]{outline:2px solid var(--ac,#9a8eff);outline-offset:2px}.c1k input[type=search]{box-sizing:border-box;width:100%;min-height:48px;font-size:1rem;padding:10px 13px;margin:8px 0 12px;border-radius:12px}\n.c1k .c1k-feedback{border:1px solid var(--ac,#8d7ee8);margin:12px 0;padding:14px;border-radius:14px;overflow-wrap:break-word}\n.c1k .c1k-feedback h4{margin:8px 0}.c1k .c1k-feedback ul{padding-inline-start:20px}.c1k .c1k-feedback li{margin:6px 0;line-height:1.5}.c1k .c1k-met{font-weight:650}.c1k .c1k-unmet{opacity:.85}\n.c1k .c1k-audio-status{font-size:.86rem;margin:6px 0;line-height:1.4}.c1k .c1k-example{margin:7px 0 2px;font-size:.95rem;line-height:1.5}.c1k .c1k-known-mark{font-size:.78rem;opacity:.75;display:block;margin-top:4px}\n@media(max-width:340px){.c1k .c1k-word{grid-template-columns:minmax(0,1fr) 42px;gap:8px;padding:11px}.c1k .c1k-word .c1k-speaker{width:42px!important;min-width:42px!important;max-width:42px!important;height:42px!important}}\n';
    document.head.appendChild(style);
  }
  window.scrollTo(0,0);
}
let currentAudio=null, audioGeneration=0, userAudioButton=null, speaking=false;
function audioStatus(message){
  const el=$q('#c1k-audio-status');
  if(el){el.textContent=message||'';el.hidden=!message;}
}
function stopClip(){
  audioGeneration++;
  if(speaking){speaking=false;try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){} try{if(window.AndroidBridge&&typeof window.AndroidBridge.stopSpeaking==='function')window.AndroidBridge.stopSpeaking();}catch(e){}}
  const old=currentAudio;currentAudio=null;
  if(old){old.onended=old.onerror=old.onplaying=null;old.pause();old.removeAttribute('src');try{old.load();}catch(e){}}
  if(userAudioButton){userAudioButton.removeAttribute('aria-pressed');userAudioButton.removeAttribute('title');userAudioButton=null;}
  audioStatus('');
}
stoppers.push(stopClip);
function deviceSpeak(text,button){
  if(button&&button===userAudioButton&&speaking){stopClip();return;}
  stopPronunciation();stopClip();
  userAudioButton=button||null;if(button)button.setAttribute('aria-pressed','true');
  const generation=audioGeneration;
  if(window.AndroidBridge&&typeof window.AndroidBridge.speakDe==='function'){
    try{window.AndroidBridge.speakDe(text);speaking=true;audioStatus('Qurilmaning nemischa ovozi tanlandi.');return;}catch(e){}
  }
  if(!window.speechSynthesis||typeof window.SpeechSynthesisUtterance!=='function'){stopClip();audioStatus('Qurilmada nemischa ovoz mavjud emas. MP3 tugmasini sinab ko‘ring.');return;}
  const speech=window.speechSynthesis,voices=speech.getVoices()||[],choices=voices.filter(v=>/^de(?:-|_|$)/i.test(v.lang));
  if(voices.length&&!choices.length){stopClip();audioStatus('Nemischa ovoz topilmadi. Telefon sozlamalarida nemischa matnni ovozli o‘qish tilini o‘rnating yoki MP3ni tanlang.');return;}
  const u=new window.SpeechSynthesisUtterance(text);
  u.lang='de-DE';u.rate=.9;if(choices.length)u.voice=choices.find(v=>/^de-DE$/i.test(v.lang))||choices[0];
  speaking=true;audioStatus('Qurilma ovozi ishga tushirilmoqda…');
  u.onstart=()=>{if(generation===audioGeneration)audioStatus('🔊 Qurilmaning nemischa ovozi ijro etilmoqda.');};
  u.onend=()=>{if(generation===audioGeneration)stopClip();};
  u.onerror=()=>{if(generation===audioGeneration){stopClip();audioStatus('Qurilma ovozi ishlamadi. Nemischa ovoz sozlamasini tekshiring yoki MP3 tugmasini bosing.');}};
  try{speech.speak(u);if(speech.paused)speech.resume();}catch(e){stopClip();audioStatus('Ovoz ishga tushmadi. MP3 tugmasini sinab ko‘ring.');}
}
function listen(text,button){
  if(button&&button===userAudioButton&&currentAudio){stopClip();return;}
  stopPronunciation();stopClip();try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){}
  const id=audioIds.get(String(text).trim());
  if(!id||typeof Audio!=='function'){deviceSpeak(text,button);return;}
  const generation=audioGeneration,a=new Audio();currentAudio=a;userAudioButton=button||null;
  if(button)button.setAttribute('aria-pressed','true');
  a.preload='auto';audioStatus('🔊 Nemischa MP3 yuklanmoqda…');
  if(button)button.title='Tinglanmoqda — to‘xtatish uchun yana bosing';
  const fail=()=>{
    if(currentAudio!==a||generation!==audioGeneration)return;
    stopClip();
    deviceSpeak(text,button);
  };
  a.onplaying=()=>{if(currentAudio===a)audioStatus('🔊 Nemischa MP3 ijro etilmoqda.');};
  a.onended=()=>{if(currentAudio===a)stopClip();};a.onerror=fail;
  a.src=new URL('./course/audio/c1-kapitel'+chapter+'/'+id+'.mp3',document.baseURI).href;
  try{const playback=a.play();if(playback&&playback.catch)playback.catch(fail);}catch(err){fail();}
}

function draft(id,key){
  const el=document.getElementById(id);if(!el)return;
  el.value=progress().drafts[key]||'';
  el.addEventListener('input',()=>save(s=>{s.drafts[key]=el.value;}));
}
function audioButton(id,target,device=false){bind(id,()=>{const button=document.getElementById(id);if(device)deviceSpeak(target,button);else listen(target,button);});}
function knownCount(i){const k=progress().known;return i===undefined?allWords.filter(w=>k[w[0]]).length:lessons[i].words.filter(w=>k[w[0]]).length;}
function courseHome(){
  const s=progress(),done=lessons.filter((_,i)=>s.lessons[i]).length,gr=grammar.filter((_,i)=>s.grammar[i]).length,es=essays.filter((_,i)=>s.essays[i]).length;
  const pct=Math.round((done+gr+es+(s.final&&s.final.correct>=35?1:0))/(lessons.length+grammar.length+essays.length+1)*100);
  let html=source+'<section class="card"><h3>'+chapterLabel+' · O‘zlashtirish</h3><progress max="100" value="'+pct+'" aria-label="Kurs o‘zlashtirish foizi"></progress><p class="m">'+pct+'% · '+done+'/'+lessons.length+' dars · '+knownCount()+'/'+allWords.length+' yodlangan so‘z · '+gr+'/'+grammar.length+' grammatika · '+es+'/'+essays.length+' yozma ish</p><p class="m">Natijalar shu qurilmadagi akkauntingizga alohida saqlanadi. Kurs uchun tanga, token yoki olmos sarflanmaydi.</p></section>';
  let group='';
  lessons.forEach((l,i)=>{
    if(group!==l.group){group=l.group;html+='<h3 lang="de" translate="no">'+e(group)+'</h3>';}
    html+=tile('c1k-l-'+i,String(i+1),l.title,l.uz+' · '+l.words.length+' so‘z · 5 mashq'+(s.lessons[i]?' ✓':''));
    if(i===Math.ceil(lessons.length/3)-1)html+=tile('c1k-quick-g0','G',grammar[0].title,grammar[0].examples.length+' ta tarjimali misol');
    if(i===Math.ceil(lessons.length*2/3)-1)html+=tile('c1k-quick-g1','G',grammar[1].title,grammar[1].examples.length+' ta tarjimali misol');
  });
  html+='<h3>Mustahkamlash</h3>'+tile('c1k-g','G','Grammatik',grammar.length+' mavzu · '+grammar.reduce((n,g)=>n+g.examples.length,0)+' misol · 24 test')+tile('c1k-v','W','Wortschatz',allWords.length+' so‘z · misol, qidiruv, kartochka, test')+tile('c1k-e','S','Schreiben & Sprechen',essays.length+' ta namunaviy insho va og‘zaki mashq')+tile('c1k-final','✓','Abschlusstest','50 savol'+(s.final?' · Oxirgi natija: '+s.final.correct+'/50':''));
  setup(c1Home,chapterLabel+' · '+de(chapterTitle),html);
  lessons.forEach((l,i)=>bind('c1k-l-'+i,()=>lessonMenu(i)));
  bind('c1k-quick-g0',()=>grammarPage(0,courseHome));bind('c1k-quick-g1',()=>grammarPage(1,courseHome));
  bind('c1k-g',grammarHome);bind('c1k-v',()=>wordMenu(null));bind('c1k-e',essayHome);bind('c1k-final',finalIntro);
}
function lessonMenu(i){
  const l=lessons[i],s=progress();
  setup(courseHome,de(l.title),'<p class="m">'+de(l.group)+' · '+e(l.uz)+'</p>'+
    tile('c1k-read','📖','Lesen & Analyse','Matn, tarjima, tahlil va namunaviy fikrlar')+
    tile('c1k-listen','🎧','Hören','Avval tinglang, keyin javob va matnni oching')+
    tile('c1k-words','W','Wortschatz',l.words.length+' yangi so‘z · '+knownCount(i)+' yodlangan')+
    tile('c1k-ex','✍','Übungen','5 mashq · yashirin namunaviy javoblar')+
    btn('c1k-complete',s.lessons[i]?'✓ Dars bajarilgan':'Darsni bajarilgan deb belgilash',false)+
    '<p class="m">Darsni o‘qib, mashqlar va tinglashni bajargach belgilang.</p>');
  bind('c1k-read',()=>read(i));bind('c1k-listen',()=>listening(i));bind('c1k-words',()=>wordMenu(i));bind('c1k-ex',()=>exercises(i));bind('c1k-complete',()=>{save(x=>{x.lessons[i]=!x.lessons[i]});lessonMenu(i);});
}
function read(i){
  const l=lessons[i];
  setup(()=>lessonMenu(i),de(l.title),'<p class="m">'+e(l.uz)+'</p>'+btn('c1k-audio','🔊 MP3 orqali tinglash',false)+btn('c1k-device','📱 Qurilma ovozi')+'<article class="card">'+dp(l.text)+'</article>'+
    details('O‘zbekcha tarjima',p(l.translation))+details('Matnning batafsil tahlili',p(l.analysis))+
    '<h3>Redemittel · Namunaviy fikr</h3><div class="card">'+dp(l.opinion)+p(l.opinionUz)+btn('c1k-opinion','🔊 Fikrni tinglash')+btn('c1k-opinion-device','📱 Qurilma ovozi')+'</div>'+
    details('Fikr bildirish uchun iboralar',phrases.map(r=>dp(r[0])+p(r[1])).join(''))+btn('c1k-go-ex','Mashqlarga o‘tish',false));
  audioButton('c1k-audio',l.text);audioButton('c1k-device',l.text,true);audioButton('c1k-opinion',l.opinion);audioButton('c1k-opinion-device',l.opinion,true);bind('c1k-go-ex',()=>exercises(i));
}
function listening(i){
  const l=lessons[i];
  setup(()=>lessonMenu(i),'Hören · '+de(l.title),'<p class="m">Matnni ovoz orqali tinglang. Keyin savollarga javob bering. MP3 mavjud bo‘lsa internet orqali tinglanadi; qurilmaning nemischa ovozini ham tanlashingiz mumkin.</p>'+
    btn('c1k-play','🔊 MP3 orqali tinglash',false)+btn('c1k-device-h','📱 Qurilma ovozi')+btn('c1k-stop','■ To‘xtatish')+
    l.ex.slice(0,2).map((x,k)=>'<section class="card"><h3>Hörfrage '+(k+1)+'</h3>'+dp(x[0])+p(x[1])+'<textarea id="c1k-h-'+k+'" aria-label="Javob '+(k+1)+'" placeholder="Nemischa javob…"></textarea>'+btn('c1k-h-check-'+k,'Javobni tekshirish',false)+'<div id="c1k-h-feedback-'+k+'" class="c1k-feedback" aria-live="polite" hidden></div>'+details('Namunaviy javob',dp(x[2]))+'</section>').join('')+
    details('Tinglash matnini ko‘rish',dp(l.text))+details('Tarjima',p(l.translation)));
  audioButton('c1k-play',l.text);audioButton('c1k-device-h',l.text,true);bind('c1k-stop',stopPronunciation);
  l.ex.slice(0,2).forEach((x,k)=>{draft('c1k-h-'+k,'h'+i+'-'+k);bindExerciseCheck('c1k-h-check-'+k,'c1k-h-'+k,'c1k-h-feedback-'+k,i,k);});
}
function exerciseWords(i,k){
  const l=lessons[i],text=normalizeDe(l.ex[k][0]+' '+l.ex[k][2]);
  const ranked=l.words.map((word,index)=>{
    const key=normalizeDe(word[0]).replace(/^(der|die|das|sich) /,'');
    const parts=key.split(/\s+/).filter(x=>x.length>3);
    const score=parts.reduce((sum,t)=>sum+(text.includes(t)?5:text.includes(t.slice(0,Math.max(4,t.length-2)))?2:0),0);
    return {word,index,score};
  }).sort((a,b)=>b.score-a.score||a.index-b.index);
  const relevant=ranked.filter(x=>x.score>0);
  return relevant.length?relevant.slice(0,5).map(x=>x.word):l.words.slice(0,4);
}
function exercises(i){
  const l=lessons[i];
  const html='<p class="m">Avval nemischa javob yozing va tekshiring. Har savolning o‘z mezonlari, grammatik eslatmalar va namunaviy javobi mavjud. Mahalliy tekshiruv to‘liq AI baholash emas.</p>'+
    l.ex.map((x,k)=>{
      const words=exerciseWords(i,k);
      return '<section class="card c1k-ex"><h3>Übung '+(k+1)+'</h3>'+dp(x[0])+p(x[1])+
        '<textarea id="c1k-x-'+k+'" aria-label="Mashq '+(k+1)+' javobi" placeholder="Javobingizni nemischa yozing…"></textarea><p class="m c1k-draft-status">Javob yozilishi bilan shu qurilmada saqlanadi.</p>'+
        btn('c1k-x-check-'+k,'Javobni tekshirish',false)+'<div id="c1k-x-feedback-'+k+'" class="c1k-feedback" aria-live="polite" hidden></div>'+
        details('Mashq uchun foydali lug‘at',words.map((w,j)=>'<div class="card c1k-word"><div><b class="c1k-term">'+de(w[0])+'</b><span class="c1k-meaning">'+e(w[1])+'</span><span class="m c1k-pron">['+e(w[2])+']</span>'+(w[3]?'<p class="c1k-example" lang="de" translate="no">'+e(w[3])+'</p>':'')+'</div><button type="button" class="btn alt c1k-speaker" id="c1k-x-w-'+k+'-'+j+'" aria-label="Talaffuz">🔊</button></div>').join(''))+
        details('Namunaviy javobni ko‘rish',dp(x[2])+btn('c1k-x-a-'+k,'🔊 Javobni tinglash'))+'</section>';
    }).join('')+btn('c1k-more','Lug‘atga o‘tish',false);
  setup(()=>lessonMenu(i),de(l.title)+' · Mashqlar',html);
  l.ex.forEach((x,k)=>{draft('c1k-x-'+k,'x'+i+'-'+k);audioButton('c1k-x-a-'+k,x[2]);bindExerciseCheck('c1k-x-check-'+k,'c1k-x-'+k,'c1k-x-feedback-'+k,i,k);exerciseWords(i,k).forEach((w,j)=>audioButton('c1k-x-w-'+k+'-'+j,w[0]));});
  bind('c1k-more',()=>wordMenu(i));
}
function listFor(i){return i===null?allWords:lessons[i].words;}
function wordMenu(i){
  const words=listFor(i),back=i===null?courseHome:()=>lessonMenu(i);
  setup(back,'Wortschatz · '+(i===null?chapterLabel:de(lessons[i].title)),'<div class="card"><progress max="'+words.length+'" value="'+knownCount(i===null?undefined:i)+'"></progress><p>'+knownCount(i===null?undefined:i)+' / '+words.length+' ta yodlangan</p></div>'+
    btn('c1k-list','📖 So‘zlar ro‘yxati va talaffuz',false)+btn('c1k-flash','🃏 Kartochkalar')+btn('c1k-test','📝 Lug‘at testi · '+Math.min(30,words.length)+' savol'));
  bind('c1k-list',()=>wordList(i));bind('c1k-flash',()=>flash(i,0,false));bind('c1k-test',()=>quiz(vocabQuestions(shuffle(words).slice(0,30)),()=>wordMenu(i),'Lug‘at testi'));
}
function wordList(i){
  const words=listFor(i),known=progress().known;
  setup(()=>wordMenu(i),'So‘zlar ro‘yxati','<p class="m">Nemischa so‘z, o‘zbekcha ma’no, taxminiy o‘qilishi va kontekstli misol. 🔊 tugmasi talaffuzni ijro etadi.</p><input id="c1k-search" type="search" placeholder="Nemischa / o‘zbekcha qidirish" aria-label="So‘z qidirish">'+
    words.map((w,k)=>'<div class="card c1k-word" data-w="'+k+'"><div><b class="c1k-term">'+de(w[0])+'</b><span class="c1k-meaning">'+e(w[1])+'</span><span class="m c1k-pron">['+e(w[2])+']</span>'+(w[3]?'<p class="c1k-example" lang="de" translate="no">'+e(w[3])+'</p>':'')+(known[w[0]]?'<span class="c1k-known-mark">✓ Yodlangan</span>':'')+'</div><button type="button" class="btn alt c1k-speaker" id="c1k-w-'+k+'" aria-label="'+e(w[0])+' talaffuzi">🔊</button></div>').join(''));
  words.forEach((w,k)=>audioButton('c1k-w-'+k,w[0]));
  $q('#c1k-search').oninput=function(){const term=this.value.toLowerCase().trim();document.querySelectorAll('.c1k-word').forEach(el=>el.hidden=!words[+el.dataset.w].join(' ').toLowerCase().includes(term));};
}
function flash(i,pos,flipped){
  const words=listFor(i),state=progress(),remaining=words.filter(w=>!state.known[w[0]]);
  if(!remaining.length){
    setup(()=>wordMenu(i),'Kartochkalar','<div class="card"><h3>🎉 Barcha so‘zlarni belgiladingiz!</h3><p>Istasangiz yana takrorlang.</p></div>'+btn('c1k-reset','Kartochkalarni qayta boshlash'));
    bind('c1k-reset',()=>{if(confirm('Ushbu ro‘yxatdagi yodlangan belgilarni olib tashlaysizmi?')){save(s=>words.forEach(w=>delete s.known[w[0]]));flash(i,0,false);}});return;
  }
  pos=(pos+remaining.length)%remaining.length;const w=remaining[pos];
  setup(()=>wordMenu(i),'Kartochkalar','<p class="m">'+(words.length-remaining.length)+' / '+words.length+' yodlangan · Navbat '+(pos+1)+'/'+remaining.length+'</p>'+
    '<button class="card c1k-flash" type="button" id="c1k-flip"><span class="db-card-face" id="c1k-card-face"></span></button>'+
    DBCards.buttons('c1k-sound','c1k-sentence')+'<div class="c1k-actions">'+btn('c1k-previous','‹ Oldingi')+btn('c1k-next','Keyingi ›')+'</div>'+
    (flipped?'<div class="c1k-actions">'+btn('c1k-hard','Yana takrorlayman')+btn('c1k-known','✓ Yodladim',false)+'</div>':''));
  bind('c1k-flip',()=>flash(i,pos,!flipped));
  DBCards.attach({host:'c1k-card-face',wordButton:'c1k-sound',sentenceButton:'c1k-sentence',level:'C1',row:w,flipped:flipped,playWord:word=>listen(word,document.getElementById('c1k-sound')),play:(text)=>deviceSpeak(text,document.getElementById('c1k-sentence'))});
  bind('c1k-previous',()=>flash(i,pos-1,false));bind('c1k-next',()=>flash(i,pos+1,false));
  bind('c1k-hard',()=>flash(i,pos+1,false));bind('c1k-known',()=>{save(s=>{s.known[w[0]]=true});flash(i,pos,false);});
}
function grammarHome(){
  setup(courseHome,'Grammatik',grammar.map((g,i)=>tile('c1k-g-'+i,String(i+1),g.title,g.examples.length+' tarjimali misol · 12 ta savol'+(progress().grammar[i]?' ✓':''),false)).join(''));
  grammar.forEach((g,i)=>bind('c1k-g-'+i,()=>grammarPage(i,grammarHome)));
}
function grammarPage(i,back){
  const g=grammar[i];
  setup(back,e(g.title),'<div class="card">'+p(g.intro)+'</div>'+g.rules.map(r=>'<section class="card"><h3>'+e(r[0])+'</h3>'+p(r[1])+'</section>').join('')+
    '<h3>'+g.examples.length+' ta tarjimali misol</h3>'+g.examples.map((r,k)=>'<div class="card c1k-word"><div><b>'+de(r[0])+'</b><p>'+e(r[1])+'</p></div><button type="button" id="c1k-g-a-'+k+'" class="btn alt c1k-speaker" aria-label="Misolni tinglash">🔊</button></div>').join('')+
    btn('c1k-gtest','📝 Grammatika testi · 12 savol',false));
  g.examples.forEach((r,k)=>audioButton('c1k-g-a-'+k,r[0]));
  bind('c1k-gtest',()=>quiz(shuffle(g.questions.map(grammarQ)),()=>grammarPage(i,back),g.title,(score,n)=>{if(score>=9)save(s=>{s.grammar[i]=true});},'Grammatika bajarilgan deb hisoblanishi uchun kamida 9 / 12 to‘g‘ri javob.'));
}
function essayHome(){
  const s=progress();
  setup(courseHome,'Schreiben & Sprechen','<p class="m">Mavzuni tanlang. 100–150 so‘zli insho yozing yoki 2–3 daqiqalik munozara nutqi tayyorlang.</p>'+
    essays.map((a,i)=>tile('c1k-e-'+i,String(i+1),a[1],a[0]+(s.essays[i]?' · ✓':' · Insho va nutq'))).join(''));
  essays.forEach((a,i)=>bind('c1k-e-'+i,()=>essayPage(i)));
}
function essayPage(i){
  const a=essays[i],s=progress();
  setup(essayHome,de(a[1]),'<div class="card">'+dp(a[2])+'<p>Reja: mavzuga kirish → tezis → dalil va misol → qarshi fikr → xulosa. Kamida 3 xil bog‘lovchidan foydalaning.</p><textarea id="c1k-essay" style="min-height:200px" placeholder="Inshongizni yozing…" aria-label="Insho"></textarea><p class="m" id="c1k-count"></p></div>'+btn('c1k-essay-check','Inshoni tahlil qilish',false)+'<section id="c1k-essay-feedback" class="c1k-feedback" role="status" aria-live="polite" hidden></section>'+
    details('Namunaviy insho',dp(a[3])+btn('c1k-essay-a','🔊 Namunani tinglash')+btn('c1k-essay-device','📱 Qurilma ovozi'))+
    details('Baholash mezonlari','<p>Mavzu to‘liq yoritilganmi? Dalillar aniqmi? Bog‘lovchilar va gap tartibi to‘g‘rimi? So‘zlar xilma-xilmi? Xulosa tezisga mosmi?</p>')+
    '<section class="card"><h3>Sprechen · Og‘zaki mashq</h3><p>2–3 daqiqa nemis tilida gapiring. Inshoni o‘qib bermang: tezis, ikki dalil, qarshi fikr va xulosani og‘zaki ayting.</p>'+details('Nutq uchun iboralar',phrases.map(r=>dp(r[0])+p(r[1])).join(''))+'</section>'+
    btn('c1k-essay-d',s.essays[i]?'✓ Bajarilgan':'Bajarilgan deb belgilash',false));
  draft('c1k-essay','essay'+i);const el=$q('#c1k-essay'),count=()=>{$q('#c1k-count').textContent=(el.value.trim()?el.value.trim().split(/\s+/).length:0)+' so‘z · Avtomatik saqlanadi.';};el.addEventListener('input',count);count();
  audioButton('c1k-essay-a',a[3]);audioButton('c1k-essay-device',a[3],true);bind('c1k-essay-check',()=>{const o=$q('#c1k-essay-feedback');o.innerHTML=essayFeedback(i,el.value);o.hidden=false;});bind('c1k-essay-d',()=>{save(x=>{x.essays[i]=!x.essays[i]});essayPage(i);});
}
function shuffle(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function grammarQ(r){return{q:r[0],a:r[1],opts:r.slice(1,5),hint:r[5],lang:'de'};}
function vocabQuestions(words){
  return words.map(w=>({q:w[0]+' — tarjimasini tanlang',a:w[1],opts:[w[1],...shuffle([...new Set(allWords.map(x=>x[1]).filter(x=>x!==w[1]))]).slice(0,3)],hint:'['+w[2]+']',lang:'uz',word:w[0]}));
}
function finalIntro(){
  setup(courseHome,chapterLabel+' · Abschlusstest','<div class="card"><h3>50 savol</h3><p>26 lug‘at va 24 grammatika savoli. Har bir javobdan so‘ng izoh ko‘rinadi. Kamida 35 to‘g‘ri javob bilan Kapitel testi bajarilgan hisoblanadi.</p><p class="m">Bu mustaqil mashq testi, rasmiy C1 imtihoni emas.</p></div>'+btn('c1k-start','Testni boshlash',false));
  bind('c1k-start',()=>{
    // Cover every lesson, then fill remaining vocabulary slots until there are 26.
    const base=lessons.flatMap(l=>shuffle(l.words).slice(0,2));const used=new Set(base.map(w=>w[0]));const extra=shuffle(allWords.filter(w=>!used.has(w[0]))).slice(0,Math.max(0,26-base.length));
    const qs=shuffle(vocabQuestions(base.concat(extra)).concat(grammar.flatMap(g=>g.questions.map(grammarQ))));
    quiz(qs,courseHome,'Abschlusstest',(score,n)=>save(s=>{s.final={correct:score,total:n};}),'70% (35/50) — bajarilgan.');
  });
}
function quiz(qs,back,title,complete,note){
  const run={i:0,score:0,missed:[]};
  function render(){
    if(run.i===qs.length){
      if(complete)complete(run.score,qs.length);
      setup(back,e(title),'<div class="card"><h3>Natija: '+run.score+' / '+qs.length+'</h3><progress max="'+qs.length+'" value="'+run.score+'"></progress><p>'+Math.round(run.score/qs.length*100)+'% to‘g‘ri javob</p>'+(note?p(note):'')+'</div>'+
        (run.missed.length?details('Xatolarni takrorlash',run.missed.map(q=>'<p>'+de(q.q)+' → <b>'+e(q.a)+'</b></p><p class="m">'+e(q.hint)+'</p>').join('')):'')+btn('c1k-finish','Orqaga',false));
      bind('c1k-finish',back);return;
    }
    const q=qs[run.i],opts=shuffle(q.opts);
    setup(back,e(title),'<p class="m">'+(run.i+1)+' / '+qs.length+' · '+run.score+' to‘g‘ri</p><progress max="'+qs.length+'" value="'+run.i+'"></progress><div class="card"><h3 lang="de" translate="no">'+e(q.q)+'</h3>'+(q.word?btn('c1k-qsound','🔊 So‘zni tinglash'):'')+'</div>'+
      opts.map((o,k)=>'<button type="button" id="c1k-opt-'+k+'" class="btn alt" '+(q.lang==='de'?'lang="de" translate="no"':'')+'>'+e(o)+'</button>').join('')+'<div id="c1k-feed" class="card" aria-live="polite" hidden></div>'+btn('c1k-qnext','Keyingi',false));
    if(q.word)audioButton('c1k-qsound',q.word);
    const next=$q('#c1k-qnext');next.hidden=true;
    let answered=false;
    opts.forEach((o,k)=>bind('c1k-opt-'+k,()=>{
      if(answered)return;answered=true;const good=o===q.a;if(good)run.score++;else run.missed.push(q);
      opts.forEach((v,j)=>{const b=$q('#c1k-opt-'+j);b.disabled=true;if(v===q.a)b.classList.add('c1k-correct');else if(k===j)b.classList.add('c1k-wrong');});
      const out=$q('#c1k-feed');out.hidden=false;out.innerHTML='<b>'+(good?'✓ To‘g‘ri':'To‘g‘ri javob: '+e(q.a))+'</b>'+p(q.hint);next.hidden=false;
    }));
    next.onclick=()=>{if(!answered)return;run.i++;render();};
  }
  render();
}
// Only the C1 home receives this entry. Existing C1 reading/listening and all other levels remain unchanged.
window['c1Kapitel'+chapter+'Home']=courseHome;
window['C1Kapitel'+chapter+'Content']=Object.freeze({lessons,grammar,essays});
window['C1Kapitel'+chapter+'Review']=Object.freeze({evaluateAnswer,essayFeedback,languageNotes});
}
window.c1KapitelStopAudio=()=>stoppers.forEach(stop=>stop());
createChapter(null);
for(let n=2;n<=10;n++){const data=window['C1Kapitel'+n+'Data'];if(data)createChapter(data);}
})();
