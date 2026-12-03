(function($, MTG) {
	const cardTypeRules = [
		['Token', 'Token'],
		['Land', 'Enchantment Land'],
		['Enchantment', 'Enchantment', 'Saga'],
		['EnchantmentCreature', 'Enchantment', 'Creature'],
		['Enchantment', 'Enchantment', 'Class'],
		['Aura', 'Enchantment', 'Aura'],
		['Enchantment', 'Enchantment'],
		['Land', 'Artifact Land'],
		['ArtifactCreature', 'Artifact', 'Creature'],
		['Equipment', 'Artifact', 'Equipment'],
		['Artifact', 'Artifact'],
		['Planeswalker', 'Planeswalker'],
		['Battle', 'Battle'],
		['Creature', 'Creature'],
		['Sorcery', 'Sorcery'],
		['Instant', 'Instant'],
		['BasicLand', 'Basic Land'],
		['Land', 'Land'],
	];

	MTG.getOracleData = function() {
		return this.cardData.slice();
	};

	MTG.getDeckData = function() {
		return this.commandZoneIds.concat(this.deckIds).map(id => this.getCard(id));
	};

	MTG.getTokenData = function() {
		const sortKey = card => card.name.toLowerCase() + '-' + card.oracle_id;
		return this.cardData.filter(card => this.tokenIds.includes(card.oracle_id)).sort((a, b) => {
			const keyA = sortKey(a);
			const keyB = sortKey(b);
			return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
		});
	};

	MTG.getDefaultCardSide = function(card) {
		if (card.layout === 'modal_dfc') {
			const types = card.type_line.split('//').map(face => face.split('\u2014')[0]);
			if (!/\bLand\b/.test(types[0]) && /\bLand\b/.test(types[1])) {
				return 'back';
			}
		}
		return 'front';
	};

	MTG.createCard = function(card, id) {
		const side = this.getDefaultCardSide(card);

		return $('<div>', {
			id: id,
			class: 'card',
			css: {
				backgroundImage: 'url(' + this.getSmallImage(card, side) + ')'
			},
			data: {
				card: card,
				side: side
			},
			attr: {
				oracle_id: card.oracle_id
			}
		});
	};

	MTG.addCardControl = function($card, buttonClass) {
		$card.append($('<button>', { class: buttonClass }));
	};

	MTG.findCardData = function(cardId) {
		return this.cardDataById.get(cardId);
	};

	MTG.getCard = function(cardId) {
		return this.findCardData(cardId);
	};

	MTG.getFrontTypeLine = function(card) {
		return card.hasOwnProperty('type_line') ? card.type_line.split('//')[0] : null;
	};

	MTG.getFrontFaceCardType = function(card) {
		const cardTypeLine = this.getFrontTypeLine(card);
		if (cardTypeLine === null) {
			return null;
		}
		for (const [type, ...terms] of cardTypeRules) {
			if (terms.every(term => cardTypeLine.includes(term))) {
				return type;
			}
		}
		return null;
	};

	MTG.getCardName = function(cardId) {
		return this.findCardData(cardId).name;
	};

	MTG.isLegendary = function(card) {
		const cardTypeLine = this.getFrontTypeLine(card);
		return cardTypeLine !== null && cardTypeLine.indexOf('Legendary') > -1;
	};

	MTG.getSmallImage = function(card, side) {
		const image = card.images[side].small;
		return image === 'back.jpeg' ? 'assets/back.jpeg' : image;
	};

	MTG.getNormalImage = function(card, side) {
		const image = card.images[side].normal;
		return image === 'back.jpeg' ? 'assets/back.jpeg' : image;
	};

	MTG.showCardPreview = function(card, side) {
		const $preview = $('#preview');
		$preview.css({
			backgroundImage: 'url(' + this.getNormalImage(card, side) + ')'
		});
		$preview.toggleClass('commander', !card.commander);
		$preview.toggleClass('oathbreaker', !card.oathbreaker);
	};

	MTG.resetPreview = function() {
		this.resetPreviewImage();
	};

	MTG.resetPreviewImage = function() {
		const commander = this.getCard(this.commandZoneIds[0]);
		if (commander) {
			this.showCardPreview(commander, this.getDefaultCardSide(commander));
			return;
		}
		$('#preview').removeClass('commander oathbreaker').css({
			backgroundImage: 'url("assets/back.jpeg")'
		});
	};
})(jQuery, window.MTG);
