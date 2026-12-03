(function($, MTG) {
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
				this.cardIds[card.oracle_id] = card.name;
			} else {
				unmatched.push(cardName);
			}
		}
		return unmatched;
	};

	MTG.showFileError = function(error) {
		console.error(error);
		alert('Could not load the file: ' + error.message);
	};

	MTG.refreshAfterCommandZoneChange = function() {
		this.resetPreview();
		switch (this.mode) {
			case 'oracle':
				this.switchView('oracle', this.createCardTree);
				this.setCardCounts();
				break;
			case 'deck':
				this.switchView('deck', this.createCardTree);
				break;
			case 'meta':
				this.switchView('meta', this.createCardMeta);
				break;
			case 'stats':
				this.switchView('stats', this.createCardStats);
				break;
			case 'compare':
				this.switchView('compare', this.createCardCompare);
				break;
		}
	};

	MTG.loadDataFile = function(json) {
		const data = JSON.parse(json);
		const deckIds = this.getDeckIdsFromSave(data);
		if (!data.cardIds || typeof data.cardIds !== 'object' || Array.isArray(data.cardIds) ||
			Object.values(data.cardIds).some(name => typeof name !== 'string')) {
			throw new Error('Invalid cardIds in deck file');
		}
		for (const key of ['tokenIds', 'commandZoneIds']) {
			this.validateCardIds(data[key], key);
		}
		this.validateUniqueCardIds(data.commandZoneIds, 'commandZoneIds');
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
			this.validateCardIds(data.meta[type], `meta.${type}`);
		}
		for (const [type, ids] of Object.entries(data.meta)) {
			this.validateCardIds(ids, `meta.${type}`);
			this.validateUniqueCardIds(ids, `meta.${type}`);
			meta[type] = ids.filter(id => {
				const card = this.findOracleCard(id);
				return !card || this.getCardTypeIncludingLandFaces(card) !== 'BasicLand';
			});
		}

		const basicLandIds = new Set(this.basicLands.map(land => land.id));
		const referencedIds = deckIds.concat(data.tokenIds, data.commandZoneIds, ...Object.values(meta));
		for (const id of referencedIds) {
			if ((!basicLandIds.has(id) && !Object.prototype.hasOwnProperty.call(data.cardIds, id)) ||
				!this.findOracleCard(id)) {
				throw new Error(`Missing card data for ${id}`);
			}
		}

		this.cardIds = data.cardIds;
		this.deckIds = deckIds.filter(id => !data.commandZoneIds.includes(id));
		this.tokenIds = data.tokenIds;
		this.commandZoneIds = data.commandZoneIds;
		for (const type of Object.keys(meta)) {
			meta[type] = meta[type].filter(id => !data.commandZoneIds.includes(id));
		}
		this.meta = meta;

		this.setCardData([]);

		this.setDeckCount();
	};

	MTG.getSaveData = function() {
		const build = {
			cardIds: {},
			deckIds: this.deckIds,
			tokenIds: this.tokenIds,
			commandZoneIds: this.commandZoneIds,
		};
		build.meta = this.meta;

		for (const card of this.cardData) {
			build.cardIds[card.oracle_id] = card.name;
		}
		return build;
	};

	MTG.invalidateSaveDownload = function() {
		$('#file-link').hide().removeAttr('href download');
		if (this.saveFile !== null) {
			window.URL.revokeObjectURL(this.saveFile);
			this.saveFile = null;
		}
	};

	MTG.saveDataFile = function() {
		const commandZoneCard = this.getCard(this.commandZoneIds[0]);
		const build = this.getSaveData();

		let blob = new Blob(
			[
				JSON.stringify(build, null, 2)
			],
			{
				type: 'application/json'
			}
		);

		this.invalidateSaveDownload();
		this.saveFile = window.URL.createObjectURL(blob);

		let $fileLink = $('#file-link');
		$fileLink.text(commandZoneCard.name + '.json');
		$fileLink.attr({
			download: commandZoneCard.name + '.json',
			href : this.saveFile
		});
		$fileLink.show();
	};

	MTG.loadCompareFile = function(json) {
		const data = JSON.parse(json);
		this.compareIds = this.getDeckIdsFromSave(data);
	};

	MTG.getDeckIdsFromSave = function(data) {
		if (!data || typeof data !== 'object' || Array.isArray(data)) {
			throw new Error('Invalid deck file');
		}
		this.validateCardIds(data.deckIds, 'deckIds');
		const deckIds = data.deckIds.slice();
		for (const { id, name } of this.basicLands) {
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

	MTG.findOracleCard = function(id) {
		const matches = this.oracleCardsById.get(id);
		return matches ? matches[0] : undefined;
	};

	MTG.rebuildCardData = function() {
		$('#data-menu button, #compare-menu button, #build-menu button:not(#view-json)').attr('disabled', true);

		this.setCardData(this.collectCardData());
		this.resetPreview();

		$('#data-menu button, #compare-menu button, #build-menu button:not(#view-json)').attr('disabled', false);
	};

	MTG.setCardData = function(cards) {
		this.cardData = [];
		this.cardDataById.clear();
		for (const card of cards) {
			this.addCardData(card);
		}
	};

	MTG.addCardData = function(card) {
		this.cardData.push(card);
		if (!this.cardDataById.has(card.oracle_id)) {
			this.cardDataById.set(card.oracle_id, card);
		}
	};

	MTG.collectCardData = function() {
		const landIds = this.basicLands.map(({ id }) => id);
		const cardIds = Object.keys(this.cardIds).filter(id => !landIds.includes(id));
		const ids = landIds.concat(cardIds);
		const cards = [];
		for (const id of ids) {
			const matches = this.oracleCardsById.get(id);
			if (matches) {
				for (const card of matches) {
					cards.push(card);
				}
			}
		}
		return cards;
	};

	MTG.clear = function() {
		for (const chart of this.charts) {
			chart.destroy();
		}
		this.charts.length = 0;
		$('#content, #library-dialog').empty();
	};
})(jQuery, window.MTG);
