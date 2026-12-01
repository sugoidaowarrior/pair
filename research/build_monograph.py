import os
from xml.sax.saxutils import escape

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, PageBreak, Paragraph, Spacer, Image,
    LongTable, Table, TableStyle, KeepTogether, NextPageTemplate,
    ListFlowable, ListItem, HRFlowable
)
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib.utils import ImageReader

from monograph_content_a import BLOCKS_A, DECLARATION, ABSTRACT, KEYWORDS
from monograph_content_b import BLOCKS_B

BASE = "/Users/oba-dainiphilip/pair/research"
OUT = "/Users/oba-dainiphilip/pair/PAIR_Research_Monograph.pdf"

FONT_DIR = "/System/Library/Fonts/Supplemental"
pdfmetrics.registerFont(TTFont("Georgia", os.path.join(FONT_DIR, "Georgia.ttf")))
pdfmetrics.registerFont(TTFont("Georgia-Bold", os.path.join(FONT_DIR, "Georgia Bold.ttf")))
pdfmetrics.registerFont(TTFont("Georgia-Italic", os.path.join(FONT_DIR, "Georgia Italic.ttf")))
pdfmetrics.registerFont(TTFont("Georgia-BoldItalic", os.path.join(FONT_DIR, "Georgia Bold Italic.ttf")))
pdfmetrics.registerFontFamily("Georgia", normal="Georgia", bold="Georgia-Bold", italic="Georgia-Italic", boldItalic="Georgia-BoldItalic")

INK = HexColor("#141414")
MUTED = HexColor("#5f5a52")
LINE = HexColor("#d9d3c7")
BLUE = HexColor("#1f4dff")
TINT = HexColor("#f4f1ea")
PAPER = HexColor("#ffffff")
DARK = HexColor("#111214")
GREEN = HexColor("#1f7a4d")

PAGE_W, PAGE_H = A4
FRAME_W = PAGE_W - 40 * mm
FRAME_H = PAGE_H - 38 * mm
FRAME_X = 20 * mm
FRAME_Y = 18 * mm

styles = {}
styles["P"] = ParagraphStyle("P", fontName="Georgia", fontSize=10.3, leading=15.6, textColor=INK, spaceAfter=6, alignment=TA_LEFT, allowWidows=0, allowOrphans=0)
styles["Lead"] = ParagraphStyle("Lead", parent=styles["P"], fontName="Georgia-Italic", fontSize=12.5, leading=18.5, textColor=MUTED, spaceAfter=10)
styles["H2"] = ParagraphStyle("H2", fontName="Georgia-Bold", fontSize=15, leading=19, textColor=INK, spaceBefore=13, spaceAfter=5, keepWithNext=1)
styles["H3"] = ParagraphStyle("H3", fontName="Georgia-Bold", fontSize=11.5, leading=15, textColor=INK, spaceBefore=9, spaceAfter=3, keepWithNext=1)
styles["ChapterNum"] = ParagraphStyle("ChapterNum", fontName="Georgia", fontSize=54, leading=56, textColor=LINE, spaceBefore=0, spaceAfter=2)
styles["ChapterTitle"] = ParagraphStyle("ChapterTitle", fontName="Georgia", fontSize=27, leading=30, textColor=INK, spaceAfter=8)
styles["FrontHead"] = ParagraphStyle("FrontHead", fontName="Georgia", fontSize=22, leading=26, textColor=INK, spaceAfter=12)
styles["Abstract"] = ParagraphStyle("Abstract", parent=styles["P"], fontSize=10.5, leading=16.2, spaceAfter=10)
styles["Keywords"] = ParagraphStyle("Keywords", parent=styles["P"], fontName="Georgia-Italic", fontSize=9.5, leading=14, textColor=MUTED)
styles["TableCaption"] = ParagraphStyle("TableCaption", fontName="Georgia-Bold", fontSize=8.3, leading=11, textColor=MUTED, spaceBefore=6, spaceAfter=4)
styles["Cell"] = ParagraphStyle("Cell", fontName="Helvetica", fontSize=7.7, leading=9.8, textColor=INK)
styles["CellHead"] = ParagraphStyle("CellHead", fontName="Helvetica-Bold", fontSize=7.7, leading=9.8, textColor=INK)
styles["Ref"] = ParagraphStyle("Ref", fontName="Georgia", fontSize=8.5, leading=11.6, textColor=INK, leftIndent=14, firstLineIndent=-14, spaceAfter=3)
styles["Quote"] = ParagraphStyle("Quote", fontName="Georgia-Italic", fontSize=10, leading=15, textColor=INK, spaceAfter=4)
styles["QuoteAttr"] = ParagraphStyle("QuoteAttr", fontName="Helvetica", fontSize=8, leading=11, textColor=MUTED)
styles["FigCaption"] = ParagraphStyle("FigCaption", fontName="Georgia-Italic", fontSize=8.3, leading=11.2, textColor=MUTED, spaceBefore=3, spaceAfter=10)
styles["Equation"] = ParagraphStyle("Equation", fontName="Georgia-Italic", fontSize=11.5, leading=16, textColor=INK, alignment=TA_CENTER, spaceAfter=3)
styles["EquationNote"] = ParagraphStyle("EquationNote", fontName="Helvetica", fontSize=8, leading=11, textColor=MUTED, alignment=TA_CENTER)
styles["Callout"] = ParagraphStyle("Callout", fontName="Georgia", fontSize=9.8, leading=14.5, textColor=INK)
styles["TOC0"] = ParagraphStyle("TOC0", fontName="Georgia-Bold", fontSize=10.5, leading=15, textColor=INK, spaceBefore=5)
styles["TOC1"] = ParagraphStyle("TOC1", fontName="Georgia", fontSize=9.5, leading=13, textColor=MUTED, leftIndent=13, spaceBefore=1)
styles["Bullet"] = ParagraphStyle("Bullet", parent=styles["P"], fontSize=10.2, leading=15.2, spaceAfter=4)
styles["CoverTitle"] = ParagraphStyle("CoverTitle", fontName="Georgia", fontSize=30, leading=33, textColor=INK)
styles["CoverSub"] = ParagraphStyle("CoverSub", fontName="Georgia", fontSize=10.5, leading=15, textColor=INK)

def cover(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(TINT)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    canvas.setFillColor(BLUE)
    canvas.rect(24 * mm, PAGE_H - 44 * mm, 9 * mm, 1.4 * mm, fill=1, stroke=0)
    canvas.setFillColor(INK)
    canvas.setFont("Courier", 8)
    canvas.drawString(24 * mm, PAGE_H - 34 * mm, "PAIR / RESEARCH MONOGRAPH")
    canvas.setFont("Georgia", 31)
    canvas.drawString(24 * mm, PAGE_H - 88 * mm, "Stock Paired Fundraising")
    canvas.drawString(24 * mm, PAGE_H - 112 * mm, "for Proof of Build")
    canvas.drawString(24 * mm, PAGE_H - 136 * mm, "Products on Base")
    canvas.setFont("Georgia", 10.5)
    canvas.drawString(24 * mm, PAGE_H - 166 * mm, "A Doctoral Style Research Monograph on Token Design, Agentic Vetting,")
    canvas.drawString(24 * mm, PAGE_H - 181 * mm, "Interface Systems, and the Limits of No KYC Finance")
    canvas.setStrokeColor(BLUE)
    canvas.setLineWidth(1)
    canvas.line(24 * mm, PAGE_H - 198 * mm, PAGE_W - 24 * mm, PAGE_H - 198 * mm)
    canvas.setFont("Georgia", 12)
    canvas.drawString(24 * mm, PAGE_H - 218 * mm, "Research by Obadaini Philip")
    canvas.setFont("Courier", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(24 * mm, PAGE_H - 233 * mm, "NOVEMBER 2026")
    canvas.drawString(24 * mm, 24 * mm, "INDEPENDENT RESEARCH / BASE SEPOLIA / NO FUNDS WERE RAISED")
    canvas.restoreState()

def body_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.5)
    canvas.line(FRAME_X, PAGE_H - 15 * mm, PAGE_W - FRAME_X, PAGE_H - 15 * mm)
    canvas.setFont("Courier", 7.2)
    canvas.setFillColor(MUTED)
    canvas.drawString(FRAME_X, PAGE_H - 12 * mm, "PAIR / RESEARCH MONOGRAPH")
    canvas.drawRightString(PAGE_W - FRAME_X, PAGE_H - 12 * mm, "OBADAINI PHILIP")
    canvas.line(FRAME_X, 14 * mm, PAGE_W - FRAME_X, 14 * mm)
    canvas.drawString(FRAME_X, 10 * mm, "INDEPENDENT RESEARCH")
    canvas.drawRightString(PAGE_W - FRAME_X, 10 * mm, "PAGE %d" % doc.page)
    canvas.restoreState()

class Doc(BaseDocTemplate):
    def afterFlowable(self, flowable):
        if hasattr(flowable, "toc_entry"):
            level, text = flowable.toc_entry
            self.notify("TOCEntry", (level, text, self.page))

def h1(num, title, toc_title):
    n = num.zfill(2) if num.isdigit() else ("REF" if num == "R" else num)
    p = Paragraph(title, styles["ChapterTitle"])
    p.toc_entry = (0, toc_title)
    return [
        Spacer(1, 4 * mm),
        Paragraph(n, styles["ChapterNum"]),
        p,
        HRFlowable(width="100%", thickness=1, color=LINE, spaceBefore=2, spaceAfter=8),
        Spacer(1, 2 * mm),
    ]

def h2(num, title):
    p = Paragraph("%s  %s" % (num, title), styles["H2"])
    p.toc_entry = (1, "%s %s" % (num, title))
    return [p]

def table_block(spec):
    cap = Paragraph(escape(spec["caption"]), styles["TableCaption"])
    widths = spec.get("widths")
    if widths:
        total = sum(widths)
        widths = [w * (FRAME_W / mm) / total * mm for w in widths]
    data = [[Paragraph(escape(str(c)), styles["CellHead"]) for c in spec["head"]]]
    for row in spec["rows"]:
        data.append([Paragraph(escape(str(c)), styles["Cell"]) for c in row])
    t = LongTable(data, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), TINT),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, 0), 0.8, LINE),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    return [cap, t, Spacer(1, 5 * mm)]

def figure_block(spec):
    path = spec["path"]
    ir = ImageReader(path)
    iw, ih = ir.getSize()
    w = 160 * mm
    h = w * ih / iw
    img = Image(path, width=w, height=h)
    cap = Paragraph(escape(spec["caption"]), styles["FigCaption"])
    return [KeepTogether([Spacer(1, 3 * mm), img, cap])]

def quote_block(text, attr):
    q = Paragraph(escape(text), styles["Quote"])
    a = Paragraph(escape(attr), styles["QuoteAttr"])
    t = Table([[q], [a]], colWidths=[FRAME_W - 6 * mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), TINT),
        ("LINEBEFORE", (0, 0), (0, -1), 3, BLUE),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return [Spacer(1, 2 * mm), t, Spacer(1, 5 * mm)]

def equation_block(eq, note):
    t = Table([[Paragraph(escape(eq), styles["Equation"])], [Paragraph(escape(note), styles["EquationNote"])]], colWidths=[FRAME_W])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), TINT),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return [Spacer(1, 2 * mm), t, Spacer(1, 5 * mm)]

def callout_block(text):
    p = Paragraph(escape(text), styles["Callout"])
    t = Table([[p]], colWidths=[FRAME_W])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), TINT),
        ("LINEBEFORE", (0, 0), (0, -1), 3, BLUE),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    return [Spacer(1, 2 * mm), t, Spacer(1, 5 * mm)]

def build():
    doc = Doc(
        OUT, pagesize=A4,
        leftMargin=FRAME_X, rightMargin=FRAME_X,
        topMargin=18 * mm, bottomMargin=18 * mm,
        title="PAIR: Stock Paired Fundraising for Proof of Build Products on Base",
        author="Obadaini Philip",
        subject="A doctoral style research monograph on token design, agentic vetting, interface systems, and the limits of no KYC finance",
        creator="PAIR research"
    )
    cover_frame = Frame(0, 0, PAGE_W, PAGE_H, id="cover", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    body_frame = Frame(FRAME_X, FRAME_Y, FRAME_W, FRAME_H, id="body", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[cover_frame], onPage=cover),
        PageTemplate(id="body", frames=[body_frame], onPage=body_page),
    ])

    story = [NextPageTemplate("body"), PageBreak()]
    story += [Paragraph("Declaration", styles["FrontHead"]), Paragraph(escape(DECLARATION), styles["P"]), PageBreak()]
    story += [Paragraph("Abstract", styles["FrontHead"]), Paragraph(escape(ABSTRACT), styles["Abstract"]), Paragraph(escape(KEYWORDS), styles["Keywords"]), PageBreak()]
    story += [Paragraph("Contents", styles["FrontHead"])]
    toc = TableOfContents()
    toc.levelStyles = [styles["TOC0"], styles["TOC1"]]
    toc.dotsMinLevel = 0
    story += [toc, PageBreak()]

    first_h1 = True
    for block in BLOCKS_A + BLOCKS_B:
        kind = block[0]
        if kind == "h1":
            if not first_h1:
                story.append(PageBreak())
            first_h1 = False
            story += h1(block[1], block[2], block[3])
        elif kind == "h2":
            story += h2(block[1], block[2])
        elif kind == "h3":
            story.append(Paragraph("%s  %s" % (block[1], block[2]), styles["H3"]))
        elif kind == "p":
            story.append(Paragraph(escape(block[1]), styles["P"]))
        elif kind == "lead":
            story.append(Paragraph(escape(block[1]), styles["Lead"]))
        elif kind == "bullets":
            items = [ListItem(Paragraph(escape(x), styles["Bullet"]), leftIndent=12) for x in block[1]]
            story.append(ListFlowable(items, bulletType="bullet", start="•", leftIndent=12, bulletFontName="Georgia", bulletFontSize=9, bulletColor=BLUE, spaceAfter=6))
        elif kind == "quote":
            story += quote_block(block[1], block[2])
        elif kind == "table":
            story += table_block(block[1])
        elif kind == "figure":
            story += figure_block(block[1])
        elif kind == "equation":
            story += equation_block(block[1], block[2])
        elif kind == "callout":
            story += callout_block(block[1])
        elif kind == "references":
            for ref in block[1]:
                story.append(Paragraph(escape(ref), styles["Ref"]))
            story.append(Spacer(1, 4 * mm))
        elif kind == "pagebreak":
            story.append(PageBreak())

    doc.multiBuild(story)
    print("built", OUT, "pages", doc.page)

if __name__ == "__main__":
    build()
