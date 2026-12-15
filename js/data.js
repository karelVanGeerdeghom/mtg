(function($, MTG) {
	// Card data

	MTG.findOracleCard = function(id) {
		const matches = MTG.oracleCardsById.get(id);
		return matches ? matches[0] : undefined;
	};

	MTG.collectCardData = function() {
		const landIds = MTG.basicLands.map(({ id }) => id);
		const cardIds = Object.keys(MTG.cardIds).filter(id => !landIds.includes(id));
		const ids = landIds.concat(cardIds);
		const cards = [];
		for (const id of ids) {
			const matches = MTG.oracleCardsById.get(id);
			if (matches) {
				for (const card of matches) {
					cards.push(card);
				}
			}
		}
		return cards;
	};

	MTG.addCardData = function(card) {
		MTG.cardData.push(card);
		if (!MTG.cardDataById.has(card.oracle_id)) {
			MTG.cardDataById.set(card.oracle_id, card);
		}
	};

	MTG.setCardData = function(cards) {
		MTG.cardData = [];
		MTG.cardDataById.clear();
		for (const card of cards) {
			MTG.addCardData(card);
		}
	};

	MTG.rebuildCardData = function() {
		$('#data-menu button, #compare-menu button, #build-menu button:not(#view-json)').attr('disabled', true);

		MTG.setCardData(MTG.collectCardData());
		MTG.resetPreview();

		$('#data-menu button, #compare-menu button, #build-menu button:not(#view-json)').attr('disabled', false);
	};

	// Import

	MTG.importCardNames = function(text) {
		const unmatched = [];
		for (const line of text.split('\n')) {
			const cardName = line.trim();
			if (!cardName) {
				continue;
			}
			const nameKey = cardName.toLowerCase();
			const cardIndex = masterDataNameIndex.get(nameKey);

			if (cardIndex !== undefined) {
				const card = masterData[cardIndex];
				MTG.cardIds[card.oracle_id] = card.name;
			} else {
				unmatched.push(cardName);
			}
		}
		return unmatched;
	};

	// Validation

	MTG.validateCardIds = function(ids, field) {
		if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || id.length === 0)) {
			throw new Error(`Invalid ${field} in deck file`);
		}
	};

	MTG.validateUniqueCardIds = function(ids, field) {
		if (new Set(ids).size !== ids.length) {
			throw new Error(`Duplicate card IDs in ${field}`);
		}
	};

	MTG.getDeckIdsFromSave = function(data) {
		if (!data || typeof data !== 'object' || Array.isArray(data)) {
			throw new Error('Invalid deck file');
		}
		MTG.validateCardIds(data.deckIds, 'deckIds');
		const deckIds = data.deckIds.slice();
		for (const { id, name } of MTG.basicLands) {
			const count = data[`${name}Count`];
			if (count === undefined) {
				continue;
			}
			if (!Number.isSafeInteger(count) || count < 0) {
				throw new Error(`Invalid ${name}Count in deck file`);
			}
			for (let i = 0; i < count; i++) {
				deckIds.push(id);
			}
		}
		return deckIds;
	};

	// Load

	MTG.loadDataFile = function(json) {
		const data = JSON.parse(json);
		const deckIds = MTG.getDeckIdsFromSave(data);
		if (!data.cardIds || typeof data.cardIds !== 'object' || Array.isArray(data.cardIds) ||
			Object.values(data.cardIds).some(name => typeof name !== 'string')) {
			throw new Error('Invalid cardIds in deck file');
		}
		for (const key of ['tokenIds', 'commandZoneIds']) {
			MTG.validateCardIds(data[key], key);
		}
		MTG.validateUniqueCardIds(data.commandZoneIds, 'commandZoneIds');
		if (!data.meta || typeof data.meta !== 'object' || Array.isArray(data.meta)) {
			throw new Error('Invalid meta in deck file');
		}
		const metaTypes = ['strategy', 'ramp', 'advantage', 'interaction', 'land'];
		for (const type of Object.keys(data.meta)) {
			if (!metaTypes.includes(type)) {
				throw new Error(`Unknown meta type: ${type}`);
			}
		}
		const meta = {};
		for (const type of metaTypes) {
			MTG.validateCardIds(data.meta[type], `meta.${type}`);
		}
		for (const [type, ids] of Object.entries(data.meta)) {
			MTG.validateCardIds(ids, `meta.${type}`);
			MTG.validateUniqueCardIds(ids, `meta.${type}`);
			meta[type] = ids.filter(id => {
				const card = MTG.findOracleCard(id);
				return !card || MTG.getCardTypeIncludingLandFaces(card) !== 'BasicLand';
			});
		}

		const basicLandIds = new Set(MTG.basicLands.map(land => land.id));
		const referencedIds = deckIds.concat(data.tokenIds, data.commandZoneIds, ...Object.values(meta));
		for (const id of referencedIds) {
			if ((!basicLandIds.has(id) && !Object.hasOwn(data.cardIds, id)) ||
				!MTG.findOracleCard(id)) {
				throw new Error(`Missing card data for ${id}`);
			}
		}

		MTG.cardIds = data.cardIds;
		MTG.deckIds = deckIds.filter(id => !data.commandZoneIds.includes(id));
		MTG.tokenIds = data.tokenIds;
		MTG.commandZoneIds = data.commandZoneIds;
		for (const type of Object.keys(meta)) {
			meta[type] = meta[type].filter(id => !data.commandZoneIds.includes(id));
		}
		MTG.meta = meta;

		MTG.setCardData([]);

		MTG.setDeckCount();
	};

	MTG.loadCompareFile = function(json) {
		const data = JSON.parse(json);
		MTG.compareIds = MTG.getDeckIdsFromSave(data);
	};

	// Save

	MTG.getSaveData = function() {
		const build = {
			cardIds: {},
			deckIds: MTG.deckIds,
			tokenIds: MTG.tokenIds,
			commandZoneIds: MTG.commandZoneIds,
		};
		build.meta = MTG.meta;

		for (const card of MTG.cardData) {
			build.cardIds[card.oracle_id] = card.name;
		}
		return build;
	};

	MTG.saveDataFile = function() {
		const commandZoneCard = MTG.getCard(MTG.commandZoneIds[0]);
		const build = MTG.getSaveData();

		let blob = new Blob(
			[
				JSON.stringify(build, null, 2)
			],
			{
				type: 'application/json'
			}
		);

		MTG.invalidateSaveDownload();
		MTG.saveFile = window.URL.createObjectURL(blob);

		let $fileLink = $('#file-link');
		$fileLink.text(commandZoneCard.name + '.json');
		$fileLink.attr({
			download: commandZoneCard.name + '.json',
			href : MTG.saveFile
		});
		$fileLink.show();
	};

	MTG.invalidateSaveDownload = function() {
		$('#file-link').hide().removeAttr('href download');
		if (MTG.saveFile !== null) {
			window.URL.revokeObjectURL(MTG.saveFile);
			MTG.saveFile = null;
		}
	};

	// View

	MTG.clearView = function() {
		for (const chart of MTG.charts) {
			chart.destroy();
		}
		MTG.charts.length = 0;
		$('#content, #library-dialog').empty();
	};

	MTG.refreshAfterCommandZoneChange = function() {
		MTG.resetPreview();
		switch (MTG.mode) {
			case MTG.modes.ORACLE:
				MTG.switchView(MTG.modes.ORACLE, MTG.createCardTree);
				MTG.setCardCounts();
				break;
			case MTG.modes.DECK:
				MTG.switchView(MTG.modes.DECK, MTG.createCardTree);
				break;
			case MTG.modes.META:
				MTG.switchView(MTG.modes.META, MTG.createCardMeta);
				break;
			case MTG.modes.STATS:
				MTG.switchView(MTG.modes.STATS, MTG.createDeckStats);
				break;
			case MTG.modes.COMPARE:
				MTG.switchView(MTG.modes.COMPARE, MTG.createCardCompare);
				break;
		}
	};

	MTG.showFileError = function(error) {
		console.error(error);
		alert('Could not load the file: ' + error.message);
	};
})(jQuery, window.MTG);
