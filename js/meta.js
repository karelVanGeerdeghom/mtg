(function($, MTG) {
	MTG.createCardMeta = function() {
		this.createDeckMeta();
		this.createMeta();

		this.refreshDeckMeta();
		this.refreshMeta();
	};

	MTG.getMetaJsonData = function() {
		const meta = {
			strategy: [],
			ramp: [],
			advantage: [],
			interaction: []
		};

		for (let metaType in meta) {
			for (let cardId of this.meta[metaType]) {
				meta[metaType].push(this.getCardName(cardId));
			}
		}
		return meta;
	};

	MTG.createDeckMeta = function() {
		let $deckSection = $('<div>', {
			class: 'card-section'
		});
		let $deckGroup = $('<div>', {
			id: 'deck-meta',
			class: 'card-group'
		});
		$deckSection.append($deckGroup);
		$('#content').append($deckSection);

		$deckGroup.droppable({
			accept: Object.keys(this.meta).map(type => '.' + type + '-card').join(', '),
			drop: (event, ui) => {
				let $card = ui.draggable;
				let cardId = $card.data('card').oracle_id;

				for (let metaType in MTG.meta) {
					if ($card.hasClass(metaType + '-card')) {
						const index = MTG.getZoneCardIndex($card);
						MTG.meta[metaType].splice(index, 1);

						MTG.refreshDeckMeta();
						MTG.refreshMeta();
					}
				}
			}
		});
	};

	MTG.createMeta = function() {
		for (let metaType in this.meta) {
			let $metaTypeSection = $('<div>', {
				class: 'card-section'
			});
			let $metaTypeGroup = $('<div>', {
				id: metaType + '-meta',
				class: 'card-group'
			});
			$metaTypeSection.append($metaTypeGroup);
			$('#content').append($metaTypeSection);

			$metaTypeGroup.droppable({
				accept: this.getMetaAccept(metaType),
				drop: (event, ui) => {
					let $card = ui.draggable;
					let cardId = $card.data('card').oracle_id;
					$card.remove();

					MTG.removeMetaType(cardId);
					MTG.addMetaType(cardId, metaType);

					MTG.refreshDeckMeta();
					MTG.refreshMeta();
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

	MTG.refreshDeckMeta = function() {
		const $deckMeta = $('#deck-meta');
		const $section = $deckMeta.parent('.card-section');
		$section.hide();
		$('.deck-card').remove();

		for (let cardId of this.deckIds) {
			let card = this.getCard(cardId);
			if (this.getCardTypeIncludingLandFaces(card) !== 'BasicLand' && !this.hasMetaType(cardId)) {
				let $card = this.createCard(card, 'deck-' + cardId);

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
		for (let metaType in this.meta) {
			$('.' + metaType + '-card').remove();
			const containerSelector = '#' + metaType + '-meta';
			const $container = $(containerSelector);

			for (let i = 0; i < this.meta[metaType].length; i++) {
				let cardId = this.meta[metaType][i];
				let card = this.getCard(cardId);
				let $card = this.createCard(card, metaType + '-' + i);

				$card.addClass(metaType + '-card').data('zoneIndex', i);
				$card.draggable({
					revert: 'invalid',
					connectToSortable: containerSelector
				});

				$container.append($card);
			}
		}
	};

	MTG.getCardMetaType = function(card, cardType = this.getFrontFaceCardType(card)) {
		if (this.commandZoneIds.includes(card.oracle_id)) {
			return 'strategy';
		}
		if (cardType === 'BasicLand') {
			return 'land';
		}
		for (const type of ['strategy', 'ramp', 'advantage', 'interaction', 'land']) {
			if (this.meta[type].indexOf(card.oracle_id) > -1) {
				return type;
			}
		}

		if (cardType === 'Land' || cardType === 'BasicLand') {
			return 'land';
		}

		return 'none';
	};

	MTG.hasMetaType = function(cardId) {
		return ['strategy', 'ramp', 'advantage', 'interaction', 'land']
			.some(type => this.meta[type].indexOf(cardId) > -1);
	};

	MTG.addMetaType = function(cardId, metaType) {
		this.meta[metaType].push(cardId);
	};

	MTG.removeMetaType = function(cardId) {
		for (let metaType in this.meta) {
			const cards = this.meta[metaType];
			const index = cards.indexOf(cardId);
			if (index !== -1) {
				cards.splice(index, 1);
			}
		}
	};

	MTG.getMetaAccept = function(metaType) {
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
})(jQuery, window.MTG);
