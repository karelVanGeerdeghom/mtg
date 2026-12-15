(function($, MTG) {
	// Constants

	const metaTypes = ['strategy', 'ramp', 'advantage', 'interaction', 'land'];

	// Meta data

	MTG.getCardMetaType = function(card, cardType = MTG.getFrontFaceCardType(card)) {
		if (MTG.commandZoneIds.includes(card.oracle_id)) {
			return 'strategy';
		}
		if (cardType === 'BasicLand') {
			return 'land';
		}
		for (const type of metaTypes) {
			if (MTG.meta[type].indexOf(card.oracle_id) > -1) {
				return type;
			}
		}

		if (MTG.isLandType(cardType)) {
			return 'land';
		}

		return 'none';
	};

	MTG.hasMetaType = function(cardId) {
		return metaTypes
			.some(type => MTG.meta[type].indexOf(cardId) > -1);
	};

	MTG.getMetaJsonData = function() {
		const meta = {
			strategy: [],
			ramp: [],
			advantage: [],
			interaction: []
		};

		for (let metaType in meta) {
			for (let cardId of MTG.meta[metaType]) {
				meta[metaType].push(MTG.getCardName(cardId));
			}
		}
		return meta;
	};

	MTG.getMetaDropAccept = function(metaType) {
		let classes = [
			'.deck-card'
		];
		for (let type in MTG.meta) {
			if (type !== metaType) {
				classes.push('.' + type + '-card');
			}
		}

		return classes.join(', ');
	};

	// Meta mutations

	MTG.addMetaType = function(cardId, metaType) {
		MTG.meta[metaType].push(cardId);
	};

	MTG.removeMetaType = function(cardId) {
		for (let metaType in MTG.meta) {
			const cards = MTG.meta[metaType];
			const index = cards.indexOf(cardId);
			if (index !== -1) {
				cards.splice(index, 1);
			}
		}
	};

	// Meta view

	MTG.createCardMeta = function() {
		MTG.createDeckMeta();
		MTG.createMeta();

		MTG.refreshMetaView();
	};

	MTG.createMetaGroup = function(id) {
		const $section = $('<div>', {
			class: 'card-section'
		});
		const $group = $('<div>', {
			id: id,
			class: 'card-group'
		});
		$section.append($group);
		$('#content').append($section);

		return $group;
	};

	MTG.createDeckMeta = function() {
		const $deckGroup = MTG.createMetaGroup('deck-meta');

		$deckGroup.droppable({
			accept: Object.keys(MTG.meta).map(type => '.' + type + '-card').join(', '),
			drop: (event, ui) => {
				let $card = ui.draggable;

				for (let metaType in MTG.meta) {
					if ($card.hasClass(metaType + '-card')) {
						const index = MTG.getZoneCardIndex($card);
						MTG.meta[metaType].splice(index, 1);

						MTG.refreshMetaView();
					}
				}
			}
		});
	};

	MTG.createMeta = function() {
		for (let metaType in MTG.meta) {
			const $metaTypeGroup = MTG.createMetaGroup(metaType + '-meta');

			$metaTypeGroup.droppable({
				accept: MTG.getMetaDropAccept(metaType),
				drop: (event, ui) => {
					let $card = ui.draggable;
					let cardId = $card.data('card').oracle_id;
					$card.remove();

					MTG.removeMetaType(cardId);
					MTG.addMetaType(cardId, metaType);

					MTG.refreshMetaView();
				}
			});

			$metaTypeGroup.sortable({
				stop: (event, ui) => {
					MTG.meta[metaType] = MTG.getZoneCardIds($metaTypeGroup);
					$metaTypeGroup.children().each(function(index) {
						$(this).data('zoneIndex', index);
					});
				}
			});
		}
	};

	// Meta refresh

	MTG.refreshMetaView = function() {
		MTG.refreshDeckMeta();
		MTG.refreshMeta();
	};

	MTG.refreshDeckMeta = function() {
		const $deckMeta = $('#deck-meta');
		const $section = $deckMeta.parent('.card-section');
		$section.hide();
		$('.deck-card').remove();

		for (let cardId of MTG.deckIds) {
			let card = MTG.getCard(cardId);
			if (MTG.getCardTypeIncludingLandFaces(card) !== 'BasicLand' && !MTG.hasMetaType(cardId)) {
				let $card = MTG.createCard(card, 'deck-' + cardId);

				$card.addClass('deck-card');
				$card.draggable({
					revert: 'invalid',
					connectToSortable: '#deck-meta'
				});

				$section.show();
				$deckMeta.append($card);
			}
		}
	};

	MTG.refreshMeta = function() {
		for (let metaType in MTG.meta) {
			MTG.renderSortableCards('#' + metaType + '-meta', metaType + '-card', metaType + '-', MTG.meta[metaType]);
		}
	};
})(jQuery, window.MTG);
