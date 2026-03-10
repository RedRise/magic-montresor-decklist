import { Hono } from 'hono';
import { PDFDocument, StandardFonts, rgb, PDFName, PDFArray } from 'pdf-lib';
import { getStorage, getCardLookup } from '../context.js';
import { PdfBodySchema } from '../schemas.js';
import type { CardEntry, DeckFile } from '../../types/index.js';
import { categorizeCard, SECTION_ORDER, SECTION_LABELS, type CardCategory } from '../../utils/card-categories.js';
import axios from 'axios';

const pdfRoutes = new Hono();

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 50;
const CARD_LINE_HEIGHT = 16;
const CARD_IMAGE_WIDTH = 90;
const CARD_IMAGE_HEIGHT = 126;
const CARD_GRID_GAP = 8;
const CARDS_PER_ROW = 5;

function groupCardsBySection(cards: CardEntry[]): { category: CardCategory; label: string; cards: CardEntry[] }[] {
  const cardLookup = getCardLookup();
  return SECTION_ORDER.map((cat) => {
    const sectionCards = cards
      .filter((c) => {
        const data = cardLookup.get(c.name);
        return categorizeCard(data?.typeLine ?? '') === cat;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    return { category: cat, label: SECTION_LABELS[cat], cards: sectionCards };
  }).filter((s) => s.cards.length > 0);
}

async function fetchCardImage(name: string): Promise<Uint8Array | null> {
  try {
    const url = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}&format=image&version=small`;
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 10000 });
    return new Uint8Array(response.data as ArrayBuffer);
  } catch {
    return null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getDeckCards(deck: DeckFile, version: '40' | '60'): CardEntry[] | null {
  if (version === '40') {
    if (deck.reducedCards && deck.reducedCards.length > 0) {
      return deck.reducedCards;
    }
    return null;
  }
  return deck.cards;
}

pdfRoutes.post('/api/pdf', async (c) => {
  const body = await c.req.json();
  const parsed = PdfBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation error', details: parsed.error.errors }, 400);
  }
  const { deckIds, version } = parsed.data;

  const storage = getStorage();
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    for (const deckId of deckIds) {
      let deck: DeckFile;

      try {
        deck = await storage.load(deckId);
      } catch {
        continue;
      }

      const cards = getDeckCards(deck, version);
      if (!cards) continue;
      const totalCards = cards.reduce((sum, card) => sum + card.quantity, 0);
      const sections = groupCardsBySection(cards);

      let currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      const { width, height } = currentPage.getSize();
      let y = height - PAGE_MARGIN;

      currentPage.drawText(deck.name, {
        x: PAGE_MARGIN,
        y,
        size: 20,
        font: boldFont,
        color: rgb(0, 0, 0)
      });
      y -= 30;

      const metaLine = `Format: ${deck.format} | Meta Share: ${((deck.metaShare ?? 0) * 100).toFixed(1)}% | Cards: ${totalCards}`;
      currentPage.drawText(metaLine, {
        x: PAGE_MARGIN,
        y,
        size: 10,
        font,
        color: rgb(0.3, 0.3, 0.3)
      });
      y -= 15;

      const infoLine = `Category: ${deck.category ?? 'N/A'}`;
      currentPage.drawText(infoLine, {
        x: PAGE_MARGIN,
        y,
        size: 10,
        font,
        color: rgb(0.3, 0.3, 0.3)
      });

      if (deck.sourceUrl) {
        const sourceLabel = 'Source';
        const sourceLabelWidth = font.widthOfTextAtSize(sourceLabel, 10);
        const sourceX = PAGE_MARGIN + font.widthOfTextAtSize(infoLine + ' | ', 10);
        currentPage.drawText(sourceLabel, {
          x: sourceX,
          y,
          size: 10,
          font,
          color: rgb(0.2, 0.3, 0.8)
        });
        const linkAnnotation = pdfDoc.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [sourceX, y - 2, sourceX + sourceLabelWidth, y + 10],
          Border: [0, 0, 0],
          A: {
            Type: 'Action',
            S: 'URI',
            URI: deck.sourceUrl,
          },
        });
        const annotsKey = PDFName.of('Annots');
        const existingAnnots = currentPage.node.lookup(annotsKey);
        if (existingAnnots instanceof PDFArray) {
          existingAnnots.push(pdfDoc.context.register(linkAnnotation));
        } else {
          currentPage.node.set(annotsKey, pdfDoc.context.obj([linkAnnotation]));
        }
      }
      y -= 25;

      currentPage.drawLine({
        start: { x: PAGE_MARGIN, y },
        end: { x: width - PAGE_MARGIN, y },
        thickness: 0.5,
        color: rgb(0.7, 0.7, 0.7)
      });
      y -= 15;

      for (const section of sections) {
        if (y < PAGE_MARGIN + CARD_IMAGE_HEIGHT + 30) {
          currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
          y = PAGE_HEIGHT - PAGE_MARGIN;
        }

        const sectionQty = section.cards.reduce((sum, c) => sum + c.quantity, 0);
        currentPage.drawText(`${section.label} (${sectionQty})`, {
          x: PAGE_MARGIN,
          y,
          size: 12,
          font: boldFont,
          color: rgb(0.2, 0.2, 0.2)
        });
        y -= 20;

        let col = 0;
        for (const card of section.cards) {
          if (y < PAGE_MARGIN + CARD_IMAGE_HEIGHT + 10) {
            currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
            y = PAGE_HEIGHT - PAGE_MARGIN;
            col = 0;
          }

          const x = PAGE_MARGIN + col * (CARD_IMAGE_WIDTH + CARD_GRID_GAP);

          const imageBytes = await fetchCardImage(card.name);
          if (imageBytes) {
            try {
              const image = await pdfDoc.embedJpg(imageBytes);
              currentPage.drawImage(image, {
                x,
                y: y - CARD_IMAGE_HEIGHT,
                width: CARD_IMAGE_WIDTH,
                height: CARD_IMAGE_HEIGHT,
              });
            } catch {
              currentPage.drawText(`${card.quantity}x ${card.name}`, {
                x,
                y: y - 12,
                size: 8,
                font,
                color: rgb(0, 0, 0),
              });
            }
          } else {
            currentPage.drawText(`${card.quantity}x ${card.name}`, {
              x,
              y: y - 12,
              size: 8,
              font,
              color: rgb(0, 0, 0),
            });
          }

          if (card.quantity > 1) {
            currentPage.drawText(`×${card.quantity}`, {
              x: x + CARD_IMAGE_WIDTH - 20,
              y: y - 12,
              size: 8,
              font: boldFont,
              color: rgb(1, 1, 1),
            });
          }

          col++;
          if (col >= CARDS_PER_ROW) {
            col = 0;
            y -= CARD_IMAGE_HEIGHT + CARD_GRID_GAP;
          }

          await sleep(75);
        }

        if (col > 0) {
          y -= CARD_IMAGE_HEIGHT + CARD_GRID_GAP;
        }
        y -= 10;
      }
    }

    if (pdfDoc.getPageCount() === 0) {
      const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      page.drawText('No decks found for the given IDs.', {
        x: PAGE_MARGIN,
        y: PAGE_HEIGHT - PAGE_MARGIN,
        size: 14,
        font,
        color: rgb(0, 0, 0)
      });
    }

    const pdfBytes = await pdfDoc.save();
    const pdfPayload = new Uint8Array(pdfBytes);

    return new Response(pdfPayload, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="decks-report.pdf"'
      }
    });
});

export { pdfRoutes };
