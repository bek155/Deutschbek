"""Build the original A1/A2 Akkusativ sample for Deutschbek v299."""
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
import sys

out=Path(sys.argv[1] if len(sys.argv)>1 else 'course/Akkusativ-v299.docx')
doc=Document()
sec=doc.sections[0]
sec.page_width=Inches(8.5);sec.page_height=Inches(11)
sec.top_margin=sec.bottom_margin=sec.left_margin=sec.right_margin=Inches(1)
for name in ['Normal','Title','Heading 1','Heading 2','Caption']:
 style=doc.styles[name];style.font.name='Times New Roman';style.font.color.rgb=RGBColor.from_string('000000')
 style.font.size=Pt(12 if name=='Normal' else 18 if name=='Title' else 15 if name=='Heading 1' else 12)
 style.paragraph_format.space_after=Pt(6);style.paragraph_format.line_spacing=1.1
 for f in style.element.xpath('.//w:rFonts'):
  for at in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:f.attrib.pop(qn('w:'+at),None)
  f.set(qn('w:ascii'),'Times New Roman');f.set(qn('w:hAnsi'),'Times New Roman')
for border in doc.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):border.set(qn('w:val'),'nil')
footer=sec.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.CENTER
footer.add_run('Deutschbek 299  |  Akkusativ  |  ').font.size=Pt(10)
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)

def heading(t, first=False):
 p=doc.add_paragraph(t,'Heading 1');p.paragraph_format.page_break_before=not first
 p.paragraph_format.keep_with_next=True
def para(t):doc.add_paragraph(t)
def table(headers, rows, widths, size=10.5):
 t=doc.add_table(rows=1, cols=len(headers));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
 for j,w in enumerate(widths):t.columns[j].width=Inches(w)
 t.style='Table Grid'
 for j,h in enumerate(headers):t.rows[0].cells[j].text=h
 trPr=t.rows[0]._tr.get_or_add_trPr();rep=OxmlElement('w:tblHeader');trPr.append(rep)
 for row in rows:
  c=t.add_row().cells
  for j,x in enumerate(row):c[j].text=str(x)
 for i,r in enumerate(t.rows):
  pr=r._tr.get_or_add_trPr();no=OxmlElement('w:cantSplit');pr.append(no)
  for j,c in enumerate(r.cells):
   c.width=Inches(widths[j]);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.TOP
   tcPr=c._tc.get_or_add_tcPr()
   shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E4E8ED' if i==0 else 'F6F7F8' if i%2==0 else 'FFFFFF');tcPr.append(shade)
   mar=OxmlElement('w:tcMar')
   for edge in ('top','left','bottom','right'):
    e=OxmlElement('w:'+edge);e.set(qn('w:w'),'70');e.set(qn('w:type'),'dxa');mar.append(e)
   tcPr.append(mar)
   for p in c.paragraphs:
    p.paragraph_format.space_after=Pt(2);p.paragraph_format.line_spacing=1.03
    for run in p.runs:run.font.name='Times New Roman';run.font.size=Pt(size);run.bold=i==0
 return t

doc.add_paragraph('MAVZU: Akkusativ – tushum kelishigi','Title')
heading('[DARS]',True)
for t in [
'Akkusativ nemis tilidagi to‘rtta kelishikdan biridir. U ko‘pincha ish-harakat bevosita qaratilgan shaxs yoki narsani bildiradi. Wen? (kimni?) va Was? (nimani?) savollarini beramiz.',
'Ich sehe den Mann. – Men erkakni ko‘ryapman. Ich kim? Nominativ; den Mann kimni? Akkusativ.',
'Der Mann liest das Buch. – Erkak kitobni o‘qiyapti. Der Mann ega, das Buch bevosita obyekt.',
'1. Aniq artikllar. Faqat maskulin jinsda der → den o‘zgaradi. Feminin die → die, neytral das → das, ko‘plik die → die.',
'der Hund → den Hund; die Katze → die Katze; das Kind → das Kind; die Bücher → die Bücher.',
'2. Noaniq artikllar. Maskulin ein → einen, feminin eine → eine, neytral ein → ein. Ko‘plikda odatda noaniq artikl yo‘q: Ich kaufe Bücher.',
'Ich kaufe einen Apfel. – Men bitta olma sotib olyapman. Sie braucht eine Tasche. – Unga sumka kerak. Er hat ein Auto. – Uning mashinasi bor.',
'3. Inkor va egalik artikllari. kein → keinen (maskulin), keine (feminin va ko‘plik), kein (neytral). Mein, dein, sein, ihr, unser, euer va Ihr ham shu qolipda turlanadi.',
'Ich habe keinen Stift. – Menda ruchka yo‘q. Ich suche meinen Schlüssel. – Men kalitimni qidiryapman. Sie besucht ihre Freundin. – U dugonasini ziyorat qilyapti.',
'4. Shaxs olmoshlari. ich → mich; du → dich; er → ihn; sie → sie; es → es; wir → uns; ihr → euch; sie → sie; Sie → Sie.',
'Er sieht mich. – U meni ko‘ryapti. Ich besuche ihn. – Men unikiga boraman. Sie ruft uns an. – U bizga qo‘ng‘iroq qilyapti.',
'5. Akkusativ bilan ishlatiladigan keng tarqalgan fe’llar: haben, sehen, kaufen, brauchen, suchen, finden, besuchen, lesen, essen, trinken, nehmen va hören.',
'Ich brauche den Stift. – Menga ruchka kerak. Wir trinken den Saft. – Biz sharbat ichyapmiz.',
'6. Doim Akkusativ talab qiluvchi predloglar: durch (orqali), für (uchun), gegen (qarshi), ohne (…siz), um (atrofida/soat). Ich kaufe ein Geschenk für den Lehrer. – Men o‘qituvchi uchun sovg‘a sotib olyapman.',
'7. Ikki kelishikli predloglar. an, auf, hinter, in, neben, über, unter, vor, zwischen joylashuvni bildirsa ko‘pincha Dativ, yo‘nalish yoki joylashtirishni bildirsa Akkusativ: Ich lege das Buch auf den Tisch (Wohin?); Das Buch liegt auf dem Tisch (Wo?). Harakatning o‘zi emas, yo‘nalish muhim.',
'Esda tuting: maskulin artikl va unga o‘xshash egalik/inkor shakllariga -en qo‘shiladi. Nemischa otlarni bosh harf bilan yozing.',
'Zarur gaplar: Ich habe einen Hund. – Mening itim bor. Ich sehe dich. – Men seni ko‘ryapman. Ohne meinen Schlüssel kann ich nicht gehen. – Kalitimsiz keta olmayman.'
]:para(t)
grammar=[
('Ich sehe ___ Mann.','den','der','dem','Izoh: Maskulin der → den.'),
('Sie kauft ___ Tasche.','eine','einen','ein','Izoh: Feminin eine o‘zgarmaydi.'),
('Er hat ___ Auto.','ein','einen','einem','Izoh: Neytral ein o‘zgarmaydi.'),
('Wir suchen ___ Schlüssel.','den','der','dem','Izoh: der Schlüssel maskulin.'),
('Ich habe ___ Stift. (inkor)','keinen','kein','keinem','Izoh: kein → keinen.'),
('Er besucht ___ Freundin. (sein)','seine','seinen','sein','Izoh: die Freundin feminin.'),
('Sie sieht ___. (ich)','mich','mir','ich','Izoh: ich → mich.'),
('Ich höre ___. (du)','dich','dir','du','Izoh: du → dich.'),
('Wir besuchen ___. (er)','ihn','ihm','er','Izoh: er → ihn.'),
('Der Lehrer sieht ___. (wir)','uns','wir','unser','Izoh: wir → uns.'),
('Ein Geschenk für ___ Freund.','den','dem','der','Izoh: für doim Akkusativ.'),
('Ohne ___ Schlüssel. (mein)','meinen','meinem','mein','Izoh: ohne + Akkusativ.'),
('Wir gehen durch ___ Park.','den','dem','der','Izoh: durch + Akkusativ.'),
('Ich lege das Buch auf ___ Tisch.','den','dem','der','Izoh: Yo‘nalish (Wohin?).'),
('Das Kind liest ___ Buch.','das','dem','den','Izoh: Neytral das o‘zgarmaydi.')
]
heading('[GRAMMATIK TEST]',True)
table(['Savol','To‘g‘ri javob','Xato 1','Xato 2','Izoh'],grammar,[2.0,1.05,.85,.85,1.75])
words=[
('der Mann','erkak','die Männer','Ich sehe den Mann.','Men erkakni ko‘ryapman.'),
('die Frau','ayol','die Frauen','Ich sehe die Frau.','Men ayolni ko‘ryapman.'),
('das Kind','bola','die Kinder','Ich sehe das Kind.','Men bolani ko‘ryapman.'),
('der Hund','it','die Hunde','Ich habe einen Hund.','Mening itim bor.'),
('die Katze','mushuk','die Katzen','Sie hat eine Katze.','Uning mushugi bor.'),
('das Buch','kitob','die Bücher','Ich lese das Buch.','Men kitobni o‘qiyapman.'),
('der Stift','ruchka','die Stifte','Ich brauche einen Stift.','Menga ruchka kerak.'),
('der Schlüssel','kalit','die Schlüssel','Ich suche den Schlüssel.','Men kalitni qidiryapman.'),
('der Apfel','olma','die Äpfel','Er isst einen Apfel.','U olma yeyapti.'),
('die Banane','banan','die Bananen','Sie kauft eine Banane.','U banan sotib olyapti.'),
('das Brot','non','die Brote','Wir kaufen das Brot.','Biz non sotib olyapmiz.'),
('die Tasche','sumka','die Taschen','Ich brauche eine Tasche.','Menga sumka kerak.'),
('der Tisch','stol','die Tische','Ich kaufe einen Tisch.','Men stol sotib olyapman.'),
('der Stuhl','stul','die Stühle','Ich nehme den Stuhl.','Men stulni olyapman.'),
('das Auto','mashina','die Autos','Er hat ein Auto.','Uning mashinasi bor.'),
('der Freund','do‘st','die Freunde','Ich besuche meinen Freund.','Men do‘stimnikiga boraman.'),
('die Freundin','dugona','die Freundinnen','Sie besucht ihre Freundin.','U dugonasinikiga boradi.'),
('der Lehrer','erkak o‘qituvchi','die Lehrer','Wir sehen den Lehrer.','Biz o‘qituvchini ko‘ryapmiz.'),
('die Lehrerin','ayol o‘qituvchi','die Lehrerinnen','Ich sehe die Lehrerin.','Men o‘qituvchini ko‘ryapman.'),
('das Geschenk','sovg‘a','die Geschenke','Ich kaufe ein Geschenk.','Men sovg‘a sotib olyapman.'),
('kaufen','sotib olmoq','kauft; hat gekauft','Ich kaufe einen Apfel.','Men olma sotib olyapman.'),
('sehen','ko‘rmoq','sieht; hat gesehen','Wir sehen den Hund.','Biz itni ko‘ryapmiz.'),
('brauchen','kerak bo‘lmoq','braucht; hat gebraucht','Ich brauche ein Buch.','Menga kitob kerak.'),
('suchen','qidirmoq','sucht; hat gesucht','Ich suche meine Tasche.','Men sumkamni qidiryapman.'),
('finden','topmoq','findet; hat gefunden','Er findet den Schlüssel.','U kalitni topyapti.'),
('besuchen','tashrif buyurmoq','besucht; hat besucht','Sie besucht den Freund.','U do‘stinikiga boradi.'),
('lesen','o‘qimoq','liest; hat gelesen','Ich lese einen Text.','Men matn o‘qiyapman.'),
('essen','yemoq','isst; hat gegessen','Wir essen das Brot.','Biz non yeyapmiz.'),
('trinken','ichmoq','trinkt; hat getrunken','Er trinkt den Saft.','U sharbat ichyapti.'),
('nehmen','olmoq','nimmt; hat genommen','Ich nehme den Stift.','Men ruchkani olyapman.')
]
heading("[SO'ZLAR]")
table(['Nemischa','Tarjima','Ko‘plik / shakli','Misol','Gap tarjimasi'],words,[1.13,1.10,1.13,1.57,1.57],10.5)
exercises=[
('Ich sehe ___ Mann. (der)','den'),('Er kauft ___ Apfel. (ein)','einen'),('Sie braucht ___ Tasche. (ein)','eine'),('Wir lesen ___ Buch. (das)','das'),('Ich habe ___ Stift. (kein)','keinen'),('Ich suche ___ Schlüssel. (mein)','meinen'),('Er besucht ___ Freundin. (sein)','seine'),('Der Hund sieht ___. (ich)','mich'),('Ich höre ___. (du)','dich'),('Sie besucht ___. (er)','ihn'),('Der Lehrer sieht ___. (wir)','uns'),('Ich kaufe ein Geschenk für ___ Lehrer. (der)','den'),('Wir gehen durch ___ Park. (der)','den'),('Ohne ___ Tasche. (mein)','meine'),('Ich lege das Buch auf ___ Tisch. (der)','den'),('Ich habe ___ Auto. (ein)','ein'),('Wir kaufen ___ Bücher. (die)','die'),('Ich nehme ___ Stuhl. (der)','den'),('Akkusativ shakli: der Freund','den Freund'),('Akkusativ shakli: ein Hund','einen Hund')
]
heading('[MASHQLAR]')
table(['Savol','To‘g‘ri javob'],exercises,[4.7,1.8],12)
final=[
('Ich sehe ___ Hund.','den','der','dem','das'),
('Sie braucht ___ Stift.','einen','ein','einem','eine'),
('Wir haben ___ Auto.','ein','einen','einem','eine'),
('Er kauft ___ Banane.','eine','einen','ein','einem'),
('Ich habe ___ Schlüssel. (kein)','keinen','kein','keine','keinem'),
('Ich sehe ___. (er)','ihn','ihm','er','sein'),
('Der Lehrer ruft ___. (du)','dich','dir','du','dein'),
('Für ___ Kind.','das','den','dem','der'),
('Durch ___ Tür.','die','der','den','dem'),
('Ich stelle den Stuhl neben ___ Tisch.','den','dem','der','das'),
('der Schlüssel – tarjima?','kalit','stol','ruchka','non'),
('der Apfel – tarjima?','olma','banan','sovg‘a','kitob'),
('die Tasche – tarjima?','sumka','mashina','stul','kalit'),
('das Geschenk – tarjima?','sovg‘a','kitob','stol','bola'),
('der Hund – tarjima?','it','mushuk','do‘st','erkak'),
('kaufen – tarjima?','sotib olmoq','qidirmoq','ichmoq','ko‘rmoq'),
('brauchen – tarjima?','kerak bo‘lmoq','topmoq','yemoq','olmoq'),
('finden – tarjima?','topmoq','qidirmoq','o‘qimoq','ko‘rmoq'),
('besuchen – tarjima?','tashrif buyurmoq','sotib olmoq','ichmoq','yemoq'),
('nehmen – tarjima?','olmoq','topmoq','o‘qimoq','bo‘lmoq'),
('Men olma sotib olyapman.','Ich kaufe einen Apfel.','Ich kaufe ein Apfel.','Ich kaufe einem Apfel.','Ich kaufe der Apfel.'),
('Men kitobni o‘qiyapman.','Ich lese das Buch.','Ich lese dem Buch.','Ich lese den Buch.','Ich liest das Buch.'),
('Menga ruchka kerak.','Ich brauche einen Stift.','Ich brauche ein Stift.','Ich brauche der Stift.','Ich braucht einen Stift.'),
('Men seni ko‘ryapman.','Ich sehe dich.','Ich sehe du.','Ich sehe dir.','Ich sieht dich.'),
('Menda it yo‘q.','Ich habe keinen Hund.','Ich habe kein Hund.','Ich habe keinem Hund.','Ich habe keine Hund.'),
('Men do‘stimnikiga boraman.','Ich besuche meinen Freund.','Ich besuche mein Freund.','Ich besuche meinem Freund.','Ich besucht meinen Freund.'),
('To‘g‘ri gapni tanlang.','Er findet den Schlüssel.','Er findet der Schlüssel.','Er findet dem Schlüssel.','Er finden den Schlüssel.'),
('To‘g‘ri gapni tanlang.','Wir kaufen eine Tasche.','Wir kauft eine Tasche.','Wir kaufen einen Tasche.','Wir kaufen einem Tasche.'),
('To‘g‘ri gapni tanlang.','Sie sieht das Kind.','Sie sieht dem Kind.','Sie sehen das Kind.','Sie sieht den Kind.'),
('To‘g‘ri gapni tanlang.','Ich lege das Buch auf den Tisch.','Ich lege das Buch auf dem Tisch.','Ich lege dem Buch auf den Tisch.','Ich legt das Buch auf den Tisch.')
]
heading('[YAKUNIY TEST]')
table(['Savol','To‘g‘ri javob','Xato 1','Xato 2','Xato 3'],final,[1.85,1.25,1.13,1.13,1.14],10.5)
doc.core_properties.title='Akkusativ – Deutschbek 299 yuklash namunasi'
doc.core_properties.author='Deutschbek'
doc.core_properties.subject='A1/A2 nemis tili grammatikasi'
out.parent.mkdir(parents=True,exist_ok=True);doc.save(out)
print(out,len(grammar),len(words),len(exercises),len(final))
