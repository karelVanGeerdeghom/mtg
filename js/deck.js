(function($, MTG) {
	// Card tree

	MTG.createCardTree = function() {
		let cardData = [];
		switch (MTG.mode) {
			case MTG.modes.ORACLE:
				cardData = MTG.getOracleData();
				if (!MTG.oracleShowDeck) {
					const deckCardIds = new Set(MTG.deckIds.concat(MTG.commandZoneIds));
					cardData = cardData.filter(card => !deckCardIds.has(card.oracle_id) || MTG.isBasicLand(card));
				}

				break;
			case MTG.modes.DECK:
				cardData = [...new Set(MTG.commandZoneIds.concat(MTG.deckIds))]
					.map(id => MTG.getCard(id))
					.concat(MTG.getTokenData());

				break;
		}

		MTG.renderCardTree(MTG.getCardTreeData(cardData));

		if (MTG.mode === MTG.modes.DECK) {
			MTG.setCardCounts(false);
		}
	};

	MTG.getCardTreeManaCost = function(card, cardType = MTG.getCardTypeIncludingLandFaces(card)) {
		if (MTG.isLandType(cardType)) {
			return '0';
		}
		return Object.hasOwn(card, 'cmc') ? String(parseInt(card.cmc)) : null;
	};

	MTG.getCardTreeData = function(cardData) {
		let cardTreeData = {};
		for (const card of cardData) {
			const cardType = MTG.getCardTypeIncludingLandFaces(card);
			const cardManaCost = MTG.getCardTreeManaCost(card, cardType);

			if (cardType !== null && cardManaCost !== null) {
				if (!Object.hasOwn(cardTreeData, cardType)) {
					cardTreeData[cardType] = {};
				}

				if (!Object.hasOwn(cardTreeData[cardType], cardManaCost)) {
					cardTreeData[cardType][cardManaCost] = [];
				}

				cardTreeData[cardType][cardManaCost].push(card);
			}
		}

		for (let cardType in cardTreeData) {
			let cardTypeData = cardTreeData[cardType];

			for (let cardManaCost in cardTypeData) {
				let cardManaCostData = cardTypeData[cardManaCost];

				cardManaCostData.sort(MTG.compareByName);
			}
		}

		return cardTreeData;
	};

	MTG.renderCardTree = function(cardTreeData) {
		const cardTypes = [...MTG.cardTypeOrder, 'Token'];

		for (const cardType of cardTypes) {
			if (Object.hasOwn(cardTreeData, cardType)) {
				let cardTypeData = cardTreeData[cardType];

				let $cardType = $('<div>', {
					class: 'card-section'
				});

				for (let cardManaCost in cardTypeData) {
					let cardManaCostData = cardTypeData[cardManaCost];
					let $cardManaCost = $('<div>', {
						class: 'card-group'
					});

					for (const card of cardManaCostData) {
						let $card = MTG.createCard(card, 'card-' + card.oracle_id);

						$cardManaCost.append($card);
					}

					$cardType.append($cardManaCost);
				}

				$('#content').append($cardType);
			}
		}
	};

	// Card comparison

	MTG.createCardCompare = function() {
		const basicLandIds = new Set(MTG.deckIds.concat(MTG.compareIds).filter(id => {
			const card = MTG.findOracleCard(id);
			return card && MTG.isBasicLand(card);
		}));
		const deckIds = MTG.deckIds.filter(id => !basicLandIds.has(id));
		const compareIds = MTG.compareIds.filter(id => !basicLandIds.has(id));
		const deckOnly = MTG.getExclusiveCardIds(deckIds, compareIds);
		const compareOnly = MTG.getExclusiveCardIds(compareIds, deckIds);

		for (const id of basicLandIds) {
			const deckCount = MTG.deckIds.filter(cardId => cardId === id).length;
			const compareCount = MTG.compareIds.filter(cardId => cardId === id).length;
			for (let i = 0; i < Math.abs(deckCount - compareCount); i++) {
				(deckCount > compareCount ? deckOnly : compareOnly).push(id);
			}
		}

		MTG.appendComparisonSection(deckOnly);
		MTG.appendComparisonSection(compareOnly);
	};

	MTG.getExclusiveCardIds = function(cardIds, otherIds) {
		const otherCounts = MTG.countOccurrences(otherIds);

		return cardIds.filter(cardId => {
			const count = otherCounts.get(cardId) ?? 0;
			if (count === 0) {
				return true;
			}
			otherCounts.set(cardId, count - 1);
			return false;
		});
	};

	MTG.appendComparisonSection = function(cardIds) {
		const $section = $('<div>', { class: 'card-section' });
		const $group = $('<div>', { class: 'card-group' });

		for (const [index, cardId] of cardIds.entries()) {
			const card = MTG.getCard(cardId) || MTG.findOracleCard(cardId);
			if (card) {
				$group.append(MTG.createCard(card, 'compare-' + index + '-' + card.oracle_id));
			} else {
				$group.append($('<div>', {
					class: 'card-missing',
					text: 'Missing card data',
					attr: { title: cardId }
				}));
			}
		}

		$section.append($group);
		$('#content').append($section);
	};

	// Deck data

	MTG.getDeckListLines = function(deckData) {
		const counts = new Map();
		const names = new Map();
		for (const card of deckData) {
			counts.set(card.oracle_id, (counts.get(card.oracle_id) ?? 0) + 1);
			names.set(card.oracle_id, card.name);
		}

		return [...counts.keys()]
			.map(id => ({ name: names.get(id), count: counts.get(id) }))
			.sort((a, b) => MTG.compareText(a.name, b.name))
			.map(({ name, count }) => count > 1 ? `${name} x${count}` : name);
	};

	MTG.getCommandZoneOptions = function() {
		const commandZoneOptions = MTG.cardData.map((card) => {
			return {
				id: card.oracle_id,
				text: card.name,
			};
		});

		commandZoneOptions.sort((a, b) => MTG.compareText(a.text, b.text));

		return commandZoneOptions;
	};

	MTG.getDeckCopyCounts = function() {
		return Object.fromEntries(MTG.countOccurrences(MTG.deckIds));
	};

	// Deck mutations and counters

	MTG.moveToDeck = function(id, cardType) {
		if (MTG.commandZoneIds.includes(id)) {
			return;
		}
		if (cardType === 'Token') {
			if (MTG.tokenIds.indexOf(id) === -1) {
				MTG.tokenIds.push(id);
			}
		} else {
			MTG.deckIds.push(id);
		}

		MTG.setDeckCount();

		MTG.resetPreviewImage();
	};

	MTG.removeFromDeck = function(id, cardType) {
		if (cardType === 'Token') {
			const index = MTG.tokenIds.indexOf(id);
			if (index !== -1) {
				MTG.tokenIds.splice(index, 1);
			}
		} else {
			const index = MTG.deckIds.indexOf(id);
			if (index !== -1) {
				MTG.deckIds.splice(index, 1);
				if (!MTG.deckIds.includes(id)) {
					MTG.removeMetaType(id);
				}
			}
		}

		MTG.setDeckCount();

		MTG.resetPreviewImage();
	};

	MTG.setDeckCount = function() {
		const deckCount = MTG.commandZoneIds.length + MTG.deckIds.length;

		$('#deck').text('Deck ' + deckCount);
	};

	MTG.setCardCounts = function(highlight = true) {
		$('#content .card > .card-copy-count').remove();
		$('#content .card').removeClass('card-in-deck card-commander');
		for (const [deckId, cardCount] of Object.entries(MTG.getDeckCopyCounts())) {
			const $card = $('#card-' + deckId).toggleClass('card-in-deck', highlight);
			if (cardCount > 1) {
				$card.append($('<p>', {
					class: 'card-copy-count',
					text: cardCount
				}));
			}
		}
		for (const commanderId of MTG.commandZoneIds) {
			$('#card-' + commanderId).toggleClass('card-commander', highlight);
		}
	};
})(jQuery, window.MTG);
