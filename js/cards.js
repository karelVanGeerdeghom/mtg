(function($, MTG) {
	// Constants

	// Display order of card types in the card tree and statistics (Token is handled separately).
	MTG.cardTypeOrder = [
		'Aura', 'Enchantment', 'EnchantmentCreature', 'Equipment', 'Artifact', 'ArtifactCreature',
		'Creature', 'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Land', 'BasicLand',
	];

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

	// Card data

	MTG.getOracleData = function() {
		return MTG.cardData.slice();
	};

	MTG.getDeckData = function() {
		return MTG.commandZoneIds.concat(MTG.deckIds).map(id => MTG.getCard(id));
	};

	MTG.getTokenData = function() {
		return MTG.cardData.filter(card => MTG.tokenIds.includes(card.oracle_id)).sort(MTG.compareByName);
	};

	MTG.getCard = function(cardId) {
		return MTG.cardDataById.get(cardId);
	};

	MTG.getCardName = function(cardId) {
		return MTG.getCard(cardId).name;
	};

	// Card types

	MTG.getFrontTypeLine = function(card) {
		return Object.hasOwn(card, 'type_line') ? card.type_line.split('//')[0] : null;
	};

	MTG.getFrontFaceCardType = function(card) {
		const cardTypeLine = MTG.getFrontTypeLine(card);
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

	MTG.getCardTypeIncludingLandFaces = function(card) {
		const frontTypeLine = MTG.getFrontTypeLine(card);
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

		return MTG.getFrontFaceCardType(card);
	};

	MTG.isLandType = function(cardType) {
		return cardType === 'Land' || cardType === 'BasicLand';
	};

	// Checks the type line, so snow-covered basics count too (unlike the IDs in MTG.basicLands).
	MTG.isBasicLand = function(card) {
		return MTG.getCardTypeIncludingLandFaces(card) === 'BasicLand';
	};

	MTG.compareText = function(a, b) {
		return a.localeCompare(b, undefined, { sensitivity: 'base' });
	};

	MTG.compareByName = function(a, b) {
		return MTG.compareText(a.name, b.name) || MTG.compareText(a.oracle_id ?? '', b.oracle_id ?? '');
	};

	MTG.isLegendary = function(card) {
		const cardTypeLine = MTG.getFrontTypeLine(card);
		return cardTypeLine !== null && cardTypeLine.indexOf('Legendary') > -1;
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

	// Card images

	MTG.getSmallImage = function(card, side) {
		const image = card.images[side].small;
		return image === 'back.jpeg' ? 'assets/back.jpeg' : image;
	};

	MTG.getNormalImage = function(card, side) {
		const image = card.images[side].normal;
		return image === 'back.jpeg' ? 'assets/back.jpeg' : image;
	};

	// Card elements

	MTG.createCard = function(card, id) {
		const side = MTG.getDefaultCardSide(card);

		return $('<div>', {
			id: id,
			class: 'card',
			css: {
				backgroundImage: 'url(' + MTG.getSmallImage(card, side) + ')'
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

	MTG.renderSortableCards = function(zoneSelector, cardClass, idPrefix, cardIds, extraData = {}) {
		$('.' + cardClass).remove();
		const $zone = $(zoneSelector);

		for (let i = 0; i < cardIds.length; i++) {
			const $card = MTG.createCard(MTG.getCard(cardIds[i]), idPrefix + i);

			$card.addClass(cardClass).data({ ...extraData, zoneIndex: i });
			$card.draggable({
				revert: 'invalid',
				connectToSortable: zoneSelector
			});

			$zone.append($card);
		}
	};

	// Card preview

	MTG.showCardPreview = function(card, side) {
		const $preview = $('#preview');
		$preview.css({
			backgroundImage: 'url(' + MTG.getNormalImage(card, side) + ')'
		});
		$preview.toggleClass('commander', !card.commander);
		$preview.toggleClass('oathbreaker', !card.oathbreaker);
	};

	MTG.resetPreview = function() {
		MTG.resetPreviewImage();
	};

	MTG.resetPreviewImage = function() {
		const commander = MTG.getCard(MTG.commandZoneIds[0]);
		if (commander) {
			MTG.showCardPreview(commander, MTG.getDefaultCardSide(commander));
			return;
		}
		$('#preview').removeClass('commander oathbreaker').css({
			backgroundImage: 'url("assets/back.jpeg")'
		});
	};
})(jQuery, window.MTG);
