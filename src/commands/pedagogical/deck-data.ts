import type { CardEntry, DeckFile } from '../../types/index.js';

const PEDAGOGICAL_SCRAPED_AT = '2026-03-09T00:00:00.000Z';

interface PedagogicalDeckDefinition {
  id: string;
  name: string;
  teaches: string[];
  cards: CardEntry[];
  category?: 'aggro' | 'control' | 'combo';
}

function inferCategory(teaches: string[]): 'aggro' | 'control' | 'combo' | undefined {
  if (teaches.includes('aggro')) return 'aggro';
  if (teaches.includes('control')) return 'control';
  if (teaches.includes('combo')) return 'combo';
  return undefined;
}

function buildDeck(definition: PedagogicalDeckDefinition): DeckFile {
  const cards = definition.cards.map((card) => ({ ...card }));
  const cardCount = cards.reduce((total, card) => total + card.quantity, 0);
  const category = definition.category ?? inferCategory(definition.teaches);

  return {
    id: definition.id,
    name: definition.name,
    format: 'casual',
    source: 'curated',
    scrapedAt: PEDAGOGICAL_SCRAPED_AT,
    cards,
    cardCount,
    pedagogical: true,
    teaches: [...definition.teaches],
    ...(category !== undefined ? { category } : {})
  };
}

const PEDAGOGICAL_DECK_DEFINITIONS: PedagogicalDeckDefinition[] = [
  {
    id: 'pedagogical-mono-red-burn',
    name: 'Mono-Red Burn',
    teaches: ['aggro', 'mana_curve', 'direct_damage'],
    cards: [
      { name: 'Mountain', quantity: 24 },
      { name: 'Lightning Bolt', quantity: 4 },
      { name: 'Lava Spike', quantity: 4 },
      { name: 'Rift Bolt', quantity: 4 },
      { name: 'Goblin Guide', quantity: 4 },
      { name: 'Monastery Swiftspear', quantity: 4 },
      { name: 'Eidolon of the Great Revel', quantity: 4 },
      { name: 'Searing Blaze', quantity: 4 },
      { name: 'Skullcrack', quantity: 4 },
      { name: 'Light Up the Stage', quantity: 4 }
    ]
  },
  {
    id: 'pedagogical-white-weenie',
    name: 'White Weenie',
    teaches: ['aggro', 'go_wide', 'combat_math'],
    cards: [
      { name: 'Plains', quantity: 26 },
      { name: 'Savannah Lions', quantity: 4 },
      { name: 'Thalia Guardian of Thraben', quantity: 4 },
      { name: 'Mother of Runes', quantity: 4 },
      { name: 'Leonin Arbiter', quantity: 4 },
      { name: 'Flickerwisp', quantity: 4 },
      { name: 'Blade Splicer', quantity: 4 },
      { name: 'Honor of the Pure', quantity: 4 },
      { name: 'Brave the Elements', quantity: 4 },
      { name: 'Elspeth Knight-Errant', quantity: 2 }
    ]
  },
  {
    id: 'pedagogical-mono-blue-control',
    name: 'Mono-Blue Control',
    teaches: ['control', 'counterspells', 'card_advantage'],
    cards: [
      { name: 'Island', quantity: 26 },
      { name: 'Counterspell', quantity: 4 },
      { name: 'Mana Leak', quantity: 4 },
      { name: 'Brainstorm', quantity: 4 },
      { name: 'Ponder', quantity: 4 },
      { name: 'Snapcaster Mage', quantity: 4 },
      { name: 'Jace the Mind Sculptor', quantity: 4 },
      { name: 'Cryptic Command', quantity: 4 },
      { name: 'Fact or Fiction', quantity: 4 },
      { name: 'Consecrated Sphinx', quantity: 2 }
    ]
  },
  {
    id: 'pedagogical-mono-black-midrange',
    name: 'Mono-Black Midrange',
    category: 'control',
    teaches: ['midrange', 'removal', 'hand_disruption'],
    cards: [
      { name: 'Swamp', quantity: 24 },
      { name: 'Dark Ritual', quantity: 4 },
      { name: 'Thoughtseize', quantity: 4 },
      { name: 'Inquisition of Kozilek', quantity: 4 },
      { name: 'Fatal Push', quantity: 4 },
      { name: 'Liliana of the Veil', quantity: 4 },
      { name: 'Phyrexian Arena', quantity: 4 },
      { name: 'Hypnotic Specter', quantity: 4 },
      { name: "Geralf's Messenger", quantity: 4 },
      { name: 'Gatekeeper of Malakir', quantity: 4 }
    ]
  },
  {
    id: 'pedagogical-mono-green-stompy',
    name: 'Mono-Green Stompy',
    teaches: ['aggro', 'mana_ramp', 'big_creatures'],
    cards: [
      { name: 'Forest', quantity: 26 },
      { name: 'Llanowar Elves', quantity: 4 },
      { name: 'Elvish Mystic', quantity: 4 },
      { name: 'Rancor', quantity: 4 },
      { name: 'Leatherback Baloth', quantity: 4 },
      { name: 'Dungrove Elder', quantity: 4 },
      { name: 'Thrun the Last Troll', quantity: 4 },
      { name: 'Garruk Wildspeaker', quantity: 4 },
      { name: 'Aspect of Hydra', quantity: 4 },
      { name: 'Craterhoof Behemoth', quantity: 2 }
    ]
  },
  {
    id: 'pedagogical-uw-control',
    name: 'UW Control',
    teaches: ['control', 'two_color_mana', 'reactive_play'],
    cards: [
      { name: 'Azorius Chancery', quantity: 4 },
      { name: 'Glacial Fortress', quantity: 4 },
      { name: 'Plains', quantity: 8 },
      { name: 'Island', quantity: 8 },
      { name: 'Counterspell', quantity: 4 },
      { name: 'Swords to Plowshares', quantity: 4 },
      { name: 'Wrath of God', quantity: 4 },
      { name: 'Jace the Mind Sculptor', quantity: 4 },
      { name: 'Fact or Fiction', quantity: 4 },
      { name: 'Teferi Hero of Dominaria', quantity: 4 },
      { name: 'Absorb', quantity: 4 },
      { name: "Sphinx's Revelation", quantity: 4 },
      { name: 'Detention Sphere', quantity: 4 }
    ]
  },
  {
    id: 'pedagogical-goblins',
    name: 'Goblins',
    teaches: ['aggro', 'tribal_synergies', 'lord_effects'],
    cards: [
      { name: 'Mountain', quantity: 26 },
      { name: 'Goblin Lackey', quantity: 4 },
      { name: 'Goblin Warchief', quantity: 4 },
      { name: 'Goblin Ringleader', quantity: 4 },
      { name: 'Goblin Matron', quantity: 4 },
      { name: 'Goblin Piledriver', quantity: 4 },
      { name: 'Goblin Chieftain', quantity: 4 },
      { name: 'Mogg War Marshal', quantity: 4 },
      { name: 'Krenko Mob Boss', quantity: 4 },
      { name: 'Siege-Gang Commander', quantity: 2 }
    ]
  }
];

export const PEDAGOGICAL_DECKS = PEDAGOGICAL_DECK_DEFINITIONS.map(buildDeck);
