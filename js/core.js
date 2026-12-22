(function() {
	const MTG = {
		// Layout
		columnCount: 18,
		rowCount: 5,
		libraryListColumnCount: 6,
		cardWidth: 75,
		cardHeight: 105,

		// Settings
		openingHandSize: 7,
		startingLifeTotal: 40,

		// Views
		modes: Object.freeze({
			ORACLE: 'oracle',
			DECK: 'deck',
			META: 'meta',
			STATS: 'stats',
			COMPARE: 'compare',
			PLAY: 'play',
		}),

		// Basic lands
		basicLands: [
			{ id: 'b34bb2dc-c1af-4d77-b0b3-a0fb342a5fc6', name: 'forest' },
			{ id: 'b2c6aa39-2d2a-459c-a555-fb48ba993373', name: 'island' },
			{ id: 'a3fb7228-e76b-4e96-a40e-20b5fed75685', name: 'mountain' },
			{ id: 'bc71ebf6-2056-41f7-be35-b2e5c34afa99', name: 'plains' },
			{ id: '56719f6a-1a6c-4c0a-8d21-18f7d7350b68', name: 'swamp' },
			{ id: '05d24b0c-904a-46b6-b42a-96a4d91a0dd4', name: 'wastes' },
		],

		// View state
		oracleShowDeck: false,
		libraryTopVisible: false,

		// Deck state
		cardIds: {},
		commandZoneIds: [],
		deckIds: [],
		tokenIds: [],

		meta: {
			strategy: [],
			ramp: [],
			advantage: [],
			interaction: [],
			land: []
		},

		// Card data
		oracleCardsById: new Map(),
		cardData: [],
		cardDataById: new Map(),
		compareIds: [],

		// View state
		charts: [],
		mode: null,
		saveFile: null,

		// Play state
		zoneIds: {
			library: [],
			hand: [],
			graveyard: [],
			exile: [],
		},

		activePlayZone: 'graveyard',

		turn: 1
	};

	MTG.init = function() {
		MTG.oracleCardsById.clear();
		for (const card of masterData) {
			const id = card.oracle_id;
			if (!MTG.oracleCardsById.has(id)) {
				MTG.oracleCardsById.set(id, []);
			}
			MTG.oracleCardsById.get(id).push(card);
		}

		MTG.rebuildCardData();
	};

	window.MTG = MTG;
})();
