(function($, MTG) {
	MTG.createCardTree = function() {
		let cardData = [];
		switch (this.mode) {
			case 'oracle':
				cardData = this.getOracleData();

				break;
			case 'deck':
				cardData = this.getDeckData().concat(this.getTokenData());

				break;
		}

		this.renderCardTree(this.getCardTreeData(cardData));
	};

	MTG.renderCardTree = function(cardTreeData) {
		let cardTypes = [
			'Aura',
			'Enchantment',
			'EnchantmentCreature',
			'Equipment',
			'Artifact',
			'ArtifactCreature',
			'Creature',
			'Planeswalker',
			'Battle',
			'Instant',
			'Sorcery',
			'Land',
			'BasicLand',
			'Token',
		];

		for (let i = 0; i < cardTypes.length; i++) {
			let cardType = cardTypes[i];

			if (cardTreeData.hasOwnProperty(cardType)) {
				let cardTypeData = cardTreeData[cardType];

				let $cardType = $('<div>', {
					class: 'card-section'
				});

				for (let cardCmc in cardTypeData) {
					let cardCmcData = cardTypeData[cardCmc];
					let $cardCmc = $('<div>', {
						class: 'card-group'
					});

					for (let i = 0; i < cardCmcData.length; i++) {
						let card = cardCmcData[i];
						let $card = this.createCard(card, 'card-' + card.oracle_id);

						$cardCmc.append($card);
					}

					$cardType.append($cardCmc);
				}

				$('#content').append($cardType);
			}
		}
	};

	MTG.createCardCompare = function() {
		const basicLandIds = new Set(this.deckIds.concat(this.compareIds).filter(id => {
			const card = this.findOracleCard(id);
			return card && this.getCardTypeIncludingLandFaces(card) === 'BasicLand';
		}));
		const deckIds = this.deckIds.filter(id => !basicLandIds.has(id));
		const compareIds = this.compareIds.filter(id => !basicLandIds.has(id));
		const deckOnly = this.getExclusiveCardIds(deckIds, compareIds);
		const compareOnly = this.getExclusiveCardIds(compareIds, deckIds);

		for (const id of basicLandIds) {
			const deckCount = this.deckIds.filter(cardId => cardId === id).length;
			const compareCount = this.compareIds.filter(cardId => cardId === id).length;
			for (let i = 0; i < Math.abs(deckCount - compareCount); i++) {
				(deckCount > compareCount ? deckOnly : compareOnly).push(id);
			}
		}

		this.appendComparisonSection(deckOnly);
		this.appendComparisonSection(compareOnly);
	};

	MTG.getExclusiveCardIds = function(cardIds, otherIds) {
		const otherCounts = new Map();
		for (const cardId of otherIds) {
			otherCounts.set(cardId, (otherCounts.get(cardId) ?? 0) + 1);
		}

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
			const card = this.getCard(cardId) || this.findOracleCard(cardId);
			if (card) {
				$group.append(this.createCard(card, 'compare-' + index + '-' + card.oracle_id));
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

	MTG.getDeckJsonData = function(deckData) {
		const landNames = [];
		const nonLandNames = [];
		const allNames = [];
		for (const card of deckData) {
			allNames.push(card.name);
			const type = this.getCardTypeIncludingLandFaces(card);
			(type === 'Land' || type === 'BasicLand' ? landNames : nonLandNames).push(card.name);
		}

		const byName = (a, b) => a.localeCompare(b, undefined, {sensitivity: 'base'});
		return [landNames.sort(byName), nonLandNames.sort(byName), allNames.sort(byName)];
	};

	MTG.getCommandZoneOptions = function() {
		const commandZoneOptions = this.cardData.map((card) => {
			return {
				id: card.oracle_id,
				text: card.name,
			};
		});

		commandZoneOptions.sort((a, b) => {
			if (a.text > b.text) {
				return 1;
			}

			if (a.text < b.text) {
				return -1;
			}

			return 0;
		});

		return commandZoneOptions;
	};

	MTG.getCardTypeIncludingLandFaces = function(card) {
		const frontTypeLine = this.getFrontTypeLine(card);
		if (frontTypeLine === null) {
		   return null;
		}

		const faces = card.layout === 'modal_dfc' ? card.type_line.split('//') : [frontTypeLine];
		for (const face of faces) {
		   const types = face.split('\u2014')[0];
		   if (/\bLand\b/.test(types)) {
			  return /\bBasic\b/.test(types) ? 'BasicLand' : 'Land';
		   }
		}

		return this.getFrontFaceCardType(card);
	};

	MTG.getCardTreeCmc = function(card, cardType = this.getCardTypeIncludingLandFaces(card)) {
		if (cardType === 'Land' || cardType === 'BasicLand') {
			return '0';
		}
		return card.hasOwnProperty('cmc') ? String(parseInt(card.cmc)) : null;
	};

	MTG.getCardTreeData = function(cardData) {
		let cardTreeData = {};
		for (let i = 0; i < cardData.length; i++) {
			let card = cardData[i];

			const cardType = this.getCardTypeIncludingLandFaces(card);
			const cardCmc = this.getCardTreeCmc(card, cardType);

			if (cardType !== null && cardCmc !== null) {
				if (!cardTreeData.hasOwnProperty(cardType)) {
					cardTreeData[cardType] = {};
				}

				if (!cardTreeData[cardType].hasOwnProperty(cardCmc)) {
					cardTreeData[cardType][cardCmc] = [];
				}

				cardTreeData[cardType][cardCmc].push(card);
			}
		}

		for (let cardType in cardTreeData) {
			let cardTypeData = cardTreeData[cardType];

			for (let cardCmc in cardTypeData) {
				let cardCmcData = cardTypeData[cardCmc];

				cardCmcData.sort((a, b) => {
					if (a.name.toLowerCase() < b.name.toLowerCase()) {
						return -1;
					}
					if (a.name.toLowerCase() > b.name.toLowerCase()) {
						return 1;
					}

					return 0;
				});
			}
		}

		return cardTreeData;
	};

	MTG.setDeckCount = function() {
		const deckCount = this.commandZoneIds.length + this.deckIds.length;

		$('#deck').text('Deck ' + deckCount);
	};

	MTG.getDeckCopyCounts = function() {
		let cardCounts = {};

		for (let i = 0; i < this.deckIds.length; i++) {
			let deckId = this.deckIds[i];

			cardCounts[deckId] = cardCounts.hasOwnProperty(deckId) ? cardCounts[deckId] + 1 : 1;
		}

		return cardCounts;
	};

	MTG.setCardCounts = function() {
		$('#content .card > .card-copy-count').remove();
		for (const [deckId, cardCount] of Object.entries(this.getDeckCopyCounts())) {
			$('#card-' + deckId).append($('<p>', {
				class: 'card-copy-count',
				text: cardCount
			}));
		}
	};

	MTG.moveToDeck = function(id, cardType) {
		if (this.commandZoneIds.includes(id)) {
			return;
		}
		if (cardType === 'Token') {
			if (this.tokenIds.indexOf(id) === -1) {
				this.tokenIds.push(id);
			}
		} else {
			this.deckIds.push(id);
		}

		this.setDeckCount();

		this.resetPreviewImage();
	};

	MTG.removeFromDeck = function(id, cardType) {
		if (cardType === 'Token') {
			const index = this.tokenIds.indexOf(id);
			if (index !== -1) {
				this.tokenIds.splice(index, 1);
			}
		} else {
			const index = this.deckIds.indexOf(id);
			if (index !== -1) {
				this.deckIds.splice(index, 1);
				if (!this.deckIds.includes(id)) {
					this.removeMetaType(id);
				}
			}
		}

		this.setDeckCount();

		this.resetPreviewImage();
	};
})(jQuery, window.MTG);
