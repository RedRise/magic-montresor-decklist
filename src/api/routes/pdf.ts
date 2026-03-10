import { Hono } from 'hono';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getStorage } from '../context.js';
import { PdfBodySchema } from '../schemas.js';
import type { CardEntry, DeckFile } from '../../types/index.js';

const pdfRoutes = new Hono();

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const PAGE_MARGIN = 50;
const CARD_LINE_HEIGHT = 16;

function getDeckCards(deck: DeckFile, version: '40' | '60'): CardEntry[] {
  if (version === '40' && deck.reducedCards && deck.reducedCards.length > 0) {
    return deck.reducedCards;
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
      const totalCards = cards.reduce((sum, card) => sum + card.quantity, 0);
      const sortedCards = [...cards].sort((left, right) => left.name.localeCompare(right.name));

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

      const metaLine = `Format: ${deck.format} | Meta Share: ${((deck.metaShare ?? 0) * 100).toFixed(1)}% | Source: ${deck.sourceUrl ?? 'N/A'}`;
      currentPage.drawText(metaLine, {
        x: PAGE_MARGIN,
        y,
        size: 10,
        font,
        color: rgb(0.3, 0.3, 0.3)
      });
      y -= 15;

      const infoLine = `Category: ${deck.category ?? 'N/A'} | Cards: ${totalCards}`;
      currentPage.drawText(infoLine, {
        x: PAGE_MARGIN,
        y,
        size: 10,
        font,
        color: rgb(0.3, 0.3, 0.3)
      });
      y -= 25;

      currentPage.drawLine({
        start: { x: PAGE_MARGIN, y },
        end: { x: width - PAGE_MARGIN, y },
        thickness: 0.5,
        color: rgb(0.7, 0.7, 0.7)
      });
      y -= 15;

      for (const card of sortedCards) {
        if (y < PAGE_MARGIN + 20) {
          currentPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
          y = PAGE_HEIGHT - PAGE_MARGIN;
        }

        currentPage.drawText(`${card.quantity}x ${card.name}`, {
          x: PAGE_MARGIN,
          y,
          size: 11,
          font,
          color: rgb(0, 0, 0)
        });
        y -= CARD_LINE_HEIGHT;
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
