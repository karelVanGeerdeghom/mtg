(function($, MTG) {
	const sortablePlayZones = ['hand', 'graveyard', 'exile'];

	const zoneSelectors = [
		{ zone: 'graveyard', initial: 'G', title: 'Graveyard', accept: '.hand-card, .battlefield-card, .exile-card' },
		{ zone: 'exile', initial: 'E', title: 'Exile', accept: '.hand-card, .battlefield-card, .graveyard-card' },
		{ zone: 'tokens', initial: 'T', title: 'Tokens' }
	];

	const zoneViewIds = {
		graveyard: 'graveyard',
		exile: 'exile',
		tokens: 'token-box'
	};

	MTG.createCardPlay = function() {
		this.createLibraryBrowser();
		this.createSortablePlayZone('hand', '.graveyard-card, .exile-card, .battlefield-card');
		$('#content').append($('<div>', { id: 'zone-view' }));
		this.createSortablePlayZone('graveyard', '.hand-card, .battlefield-card', '#zone-view');
		this.createSortablePlayZone('exile', '.hand-card, .battlefield-card', '#zone-view');
		$('#zone-view').append($('<div>', { id: 'token-box' }));
		this.createZoneSelectors();
		$('#content').append($('<div>', { id: 'command-zone' }));
		this.createLibrary();
		this.createBattlefield();
		this.showPlayZone(this.activePlayZone);
	};

	MTG.createZoneSelectors = function() {
		const $selectors = $('<div>', { id: 'zone-selectors' });
		$('#content').append($selectors);

		for (const selector of zoneSelectors) {
			const $selector = $('<div>', {
				class: 'zone-selector',
				title: selector.title,
				data: { zone: selector.zone }
			}).append($('<p>', { text: selector.initial }));

			if (selector.accept) {
				$selector.droppable({
					accept: selector.accept,
					tolerance: 'pointer',
					hoverClass: 'zone-selector-hover',
					drop: (event, ui) => {
						this.moveCardToZone(ui.draggable, selector.zone);
					}
				});
			}

			$selectors.append($selector);
		}
	};

	MTG.showPlayZone = function(zone) {
		this.activePlayZone = zone;

		for (const [key, id] of Object.entries(zoneViewIds)) {
			$('#' + id).toggle(key === zone);
		}

		$('.zone-selector').each(function() {
			$(this).toggleClass('active', $(this).data('zone') === zone);
		});
	};

	MTG.createLibraryBrowser = function() {
		let $libraryCards = $('<div>', {
			id: 'library-cards'
		});
		$('#library-dialog').append($libraryCards);

		this.bindZoneSorting($libraryCards, 'library', this.refreshLibrary);

		let $libraryList = $('<div>', {
			id: 'library-list'
		});
		$('#library-dialog').append($libraryList);

		let $ul = $('<ul>');
		$libraryList.append($ul);
	};

	MTG.createSortablePlayZone = function(zone, acceptedCards, parentSelector = '#content') {
		const $zone = $('<div>', { id: zone });
		$(parentSelector).append($zone);

		$zone.droppable({
			accept: acceptedCards,
			drop: (event, ui) => {
				this.moveCardToZone(ui.draggable, zone);
			}
		});

		this.bindZoneSorting($zone, zone, () => this.refreshSortableZone(zone));
	};

	MTG.moveCardToZone = function($card, zone) {
		this.zoneIds[zone].push($card.data('card').oracle_id);
		this.removeFromSortablePlayZone($card);
		$card.remove();
		this.refreshSortableZone(zone);
	};

	MTG.bindZoneSorting = function($zone, zone, refresh) {
		$zone.sortable({
			// Prevent sortables from triggering droppables (e.g. adjacent zone selectors) when a card leaves the zone.
			dropBehaviour: true,
			stop: () => {
				this.zoneIds[zone] = this.getZoneCardIds($zone);
				refresh.call(this);
			}
		});
	};

	MTG.getZoneCardIds = function($zone) {
		const cardIds = [];
		$zone.children().each(function() {
			cardIds.push($(this).data('card').oracle_id);
		});
		return cardIds;
	};

	MTG.getZoneCardIndex = function($card) {
		return $card.data('zoneIndex');
	};

	MTG.createLibrary = function() {
		let $library = $('<div>', {
			id: 'library'
		});

		this.addCounter($library, false, 40, 'top-counter');
		this.addCounter($library, false, 0, 'bottom-counter');

		$('#content').append($library);
	};

	MTG.getBattlefieldSlotId = function(row, column) {
		return row + '_' + column;
	};

	MTG.createBattlefield = function() {
		let $battlefield = $('<div>', {
			id: 'battlefield'
		});

		$('#content').append($battlefield);

		for (let i = 0; i < this.rowCount; i++) {
			for (let j = 0; j < this.columnCount; j++) {
				let $slot = $('<div>', {
					id: this.getBattlefieldSlotId(i, j),
					class: 'slot'
				});

				$battlefield.append($slot);
			}
		}

		this.addManaCounters();
		this.addTreasureCounter();

		$battlefield.find('.slot').droppable({
			tolerance: 'pointer',
			accept: function($card) {
				return $card.is('.card:not(.library-card)') && $(this).children('.card').length === 0;
			},
			drop: (event, ui) => {
				let $card = ui.draggable;

				if (!$card.hasClass('battlefield-card')) {
					let cardId = $card.data('card').oracle_id;

					MTG.removeFromSortablePlayZone($card);

					if ($card.hasClass('token-card')) {
						MTG.refreshTokenBox();
					}

					if ($card.hasClass('command-zone-card')) {
						MTG.refreshCommandZone();
					}

					$card.remove();

					$card = MTG.createBattlefieldCard(cardId);
				}

				$card.css({
					top: 0,
					left: 0
				});

				$(event.target).append($card);
			}
		});

	};

	MTG.removeCardFromPlay = function($card) {
		this.removeFromSortablePlayZone($card);
		$card.remove();
		this.refreshTokenBox();
		this.refreshCommandZone();
	};

	MTG.removeFromSortablePlayZone = function($card) {
		const zone = $card.data('playZone');
		if (!sortablePlayZones.includes(zone)) {
			return;
		}
		this.zoneIds[zone].splice(this.getZoneCardIndex($card), 1);
		this.refreshSortableZone(zone);
	};

	MTG.createBattlefieldCard = function(cardId) {
		const $card = this.createCard(this.getCard(cardId), 'battlefield-' + cardId);
		$card.addClass('battlefield-card');
		$card.draggable({ revert: 'invalid' });
		this.addCardControl($card, 'counter-toggle');
		this.addCardControl($card, 'tap-toggle');
		this.addCounter($card, true);
		return $card;
	};

	MTG.resetPlaySession = function() {
		this.resetPlayState();
		this.clearPlayBoard();
		this.refreshTokenBox();
		this.refreshCommandZone();
		this.shuffle();
		this.drawCards(7);
		this.refreshLibrary();
		this.refreshSortableZone('hand');
		this.showPlayZone('graveyard');
	};

	MTG.getStartingLibraryIds = function() {
		return this.deckIds.filter(id => !this.commandZoneIds.includes(id));
	};

	MTG.resetPlayState = function() {
		this.zoneIds.library = this.getStartingLibraryIds();
		this.zoneIds.hand = [];
		this.zoneIds.graveyard = [];
		this.zoneIds.exile = [];
		this.turn = 1;
	};

	MTG.clearPlayBoard = function() {
		$('#library-cards').empty();
		$('#library-list ul').empty();
		$('#hand').empty();
		$('#graveyard').empty();
		$('#exile').empty();
		$('#token-box').empty();
		$('#command-zone').empty();
		$('.counter').each(function() {
			$(this).data('counter').reset();
		});
		$('#battlefield .slot').empty();
		this.updateTurnLabel();
	};

	MTG.updateTurnLabel = function() {
		$('#turn').text('Turn: ' + this.turn);
	};

	MTG.shuffle = function() {
		for (let i = this.zoneIds.library.length - 1; i > 0; i--) {
			let j = Math.floor(Math.random() * (i + 1));
			[this.zoneIds.library[i], this.zoneIds.library[j]] = [this.zoneIds.library[j], this.zoneIds.library[i]];
		}
	};

	MTG.drawCards = function(count) {
		this.zoneIds.hand = this.zoneIds.hand.concat(this.zoneIds.library.splice(0, count));
	};

	MTG.drawAndRefresh = function(count) {
		this.drawCards(count);
		this.refreshLibrary();
		this.refreshSortableZone('hand');
	};

	MTG.discard = function() {
		this.zoneIds.graveyard = this.zoneIds.graveyard.concat(this.zoneIds.hand);
		this.zoneIds.hand = [];
	};

	MTG.graveyardToLibrary = function() {
		this.zoneIds.library = this.zoneIds.library.concat(this.zoneIds.graveyard);
		this.zoneIds.graveyard = [];
	};

	MTG.putIntoHand = function(cardId) {
		this.zoneIds.hand.push(cardId);
		this.zoneIds.library.splice(this.zoneIds.library.indexOf(cardId), 1);
	};

	MTG.refreshLibrary = function() {
		$('.library-card').remove();
		const $libraryCards = $('#library-cards');
		const $libraryList = $('#library-list');
		const $list = $libraryList.find('ul').empty();

		const libraryCards = [];
		for (let i = 0; i < this.zoneIds.library.length; i++) {
			let cardId = this.zoneIds.library[i];
			let card = this.getCard(cardId);
			let $card = this.createCard(card, 'library-' + i);

			$card.addClass('library-card');

			$libraryCards.append($card);

			libraryCards.push(card);
		}

		libraryCards.sort((a, b) => {
			const nameA = a.name.toLowerCase();
			const nameB = b.name.toLowerCase();
			return nameA < nameB ? -1 : nameA > nameB ? 1 : 0;
		});

		for (const card of libraryCards) {
			let $li = $('<li>', {
				class: 'list-card',
				text: card.name.split(' // ').shift(),
				attr: {
					oracle_id: card.oracle_id
				}
			});

			$list.append($li);
		}

		$libraryList.css('height', Math.ceil(this.zoneIds.library.length / (this.columnCount - this.libraryListColumnCount)) * this.cardHeight);
	};

	MTG.refreshSortableZone = function(zone) {
		const cardIds = this.zoneIds[zone];
		const cardClass = zone + '-card';
		const zoneSelector = '#' + zone;
		$('.' + cardClass).remove();
		const $zone = $(zoneSelector);

		for (let i = 0; i < cardIds.length; i++) {
			let card = this.getCard(cardIds[i]);
			let $card = this.createCard(card, zone + '-' + i);

			$card.addClass(cardClass).data({ playZone: zone, zoneIndex: i });
			$card.draggable({
				revert: 'invalid',
				connectToSortable: zoneSelector
			});

			$zone.append($card);
		}
	};

	MTG.refreshTokenBox = function() {
		this.refreshDraggableZone('#token-box', 'token-card', 'token-', this.getTokenData());
	};

	MTG.refreshCommandZone = function() {
		const cards = this.commandZoneIds.map(id => this.getCard(id));
		this.refreshDraggableZone('#command-zone', 'command-zone-card', 'command-zone-card-', cards);
	};

	MTG.refreshDraggableZone = function(zoneSelector, cardClass, idPrefix, cards) {
		$('.' + cardClass).remove();
		const $zone = $(zoneSelector);

		for (const card of cards) {
			const $card = this.createCard(card, idPrefix + card.oracle_id);
			$card.addClass(cardClass);
			$card.draggable({
				revert: 'invalid'
			});

			$zone.append($card);
		}
	};
})(jQuery, window.MTG);
