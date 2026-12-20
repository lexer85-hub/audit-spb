"""Rebuild the one-page organisation card from the fields published on the homepage."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
FONTS = Path('/System/Library/Fonts/Supplemental')
PAGE = (ROOT / 'index.html').read_text(encoding='utf-8')
CARD = ET.fromstring(re.search(r'<section class="requisites".*?</section>', PAGE, re.S)[0])
OUTPUT = ROOT / 'downloads/stak-requisites.pdf'
W, H = A4
LEFT, RIGHT = 40, W - 40
VALUE = 214
INK, MUTED, GOLD, BRONZE = '#1b2028', '#505761', '#be945d', '#7e5a2e'


def label(x, y, text, size, color=INK, font='Arial', url=None):
    width = pdfmetrics.stringWidth(text, font, size)
    if x + width > RIGHT + .1:
        raise ValueError(f'Text outside right margin: {text}')
    pdf.setFillColor(HexColor(color))
    pdf.setFont(font, size)
    pdf.drawString(x, H - y, text)
    if url:
        pdf.linkURL(url, (x, H - y - 3, x + width, H - y + size), relative=0)


def rule(y, color='#d9dde1', thickness=.5, begin=LEFT, end=RIGHT):
    pdf.setStrokeColor(HexColor(color))
    pdf.setLineWidth(thickness)
    pdf.line(begin, H - y, end, H - y)


def group(title, fields, top):
    rule(top - 5, GOLD, 1.75, LEFT, LEFT + 24)
    label(LEFT + 33, top, title, 15, INK, 'ArialBold')
    y = top + 14
    for row in fields:
        key, value = (item.text.replace('\xa0', ' ') for item in row)
        if pdfmetrics.stringWidth(key, 'Arial', 10.5) > VALUE - LEFT - 8:
            raise ValueError(f'Long field name: {key}')
        rule(y)
        y += 21
        label(LEFT, y, key, 10.5, MUTED)
        for line in simpleSplit(value, 'ArialBold', 11.5, RIGHT - VALUE):
            label(VALUE, y, line, 11.5, INK, 'ArialBold')
            y += 15
    return y


pdfmetrics.registerFont(TTFont('Arial', str(FONTS / 'Arial.ttf')))
pdfmetrics.registerFont(TTFont('ArialBold', str(FONTS / 'Arial Bold.ttf')))
OUTPUT.parent.mkdir(exist_ok=True)
pdf = Canvas(str(OUTPUT), pagesize=A4, pageCompression=True)
heading = CARD.findtext('.//h2')
company = CARD.findtext('.//dl/div[2]/dd')
pdf.setTitle(f'{heading} — {company}')
pdf.setAuthor(company)
pdf.setCreator('СтАК • audit-spb.ru')
pdf.setSubject('Регистрационные и банковские реквизиты')
pdf.setFillColor(HexColor('#1a1a1a'))
pdf.rect(0, H - 83, W, 83, fill=1, stroke=0)
pdf.drawImage(ImageReader(str(ROOT / 'images/optimized/logo-320.webp')),
              LEFT, H - 57, width=36, height=31.275, mask='auto')
label(LEFT + 45, 50, 'СтАК', 26, '#ffffff')
label(RIGHT - 68, 46, 'audit-spb.ru', 12, '#e4c59d', url='https://audit-spb.ru/')
rule(83, GOLD, 2, 0, W)
label(LEFT, 135, heading, 25, INK, 'ArialBold')

groups = CARD.findall('.//div[@class="requisites-group"]')
if len(groups) != 2 or any(len(g.find('dl')) != 6 for g in groups):
    raise ValueError('Check the organisation card layout before publishing')
y = 179
for section in groups:
    y = group(section.findtext('h3'), section.find('dl'), y) + 35
if y > H - 65:
    raise ValueError('The card no longer fits on one A4 page')

rule(H - 78, GOLD, 1)
for kind, x in [('phone', LEFT), ('mail', VALUE)]:
    link = ET.fromstring(re.search(fr'<a class="contact-{kind}".*?</a>', PAGE)[0])
    text = link.text
    if kind == 'phone':
        text = re.search(r'<span id="contact-number">([^<]+)</span>', PAGE)[1]
        if 'tel:' + re.sub(r'[^+0-9]', '', text) != link.get('href'):
            raise ValueError('Contact number and call link do not match')
    label(x, H - 47, text, 12, BRONZE, 'ArialBold', link.get('href'))
pdf.showPage()
pdf.save()
print(OUTPUT)
