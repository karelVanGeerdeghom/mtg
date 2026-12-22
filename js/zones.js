(function($, MTG) {
	// Constants

	const sortablePlayZones = ['hand', 'graveyard', 'exile'];

	const zoneSelectors = [
		{ zone: 'graveyard', initial: 'G', title: 'Graveyard', accept: '.hand-card, 		.battlefield-card, .exile-card, .library-top-card' },
		{ zone: 'exile', initial: 'E', title: 'Exile', accept: '.hand-card, .battlefield-card, .graveyard-card, .library-top-card' },
		{ zone: 'tokens', initial: 'T', title: 'Tokens', accept: $card => isPlayedCardOf($card, MTG.tokenIds), destroy: true },
		{ zone: 'library', initial: 'L', title: 'Library', accept: '.hand-card, .battlefield-card, .graveyard-card, .exile-card' }
	];

	const zoneViewIds = {
		graveyard: 'graveyard',
		exile: 'exile',
		tokens: 'token-box'
	};

	// Cards that are in play (not the source boxes) and whose id is in the given list
	function isPlayedCardOf($card, cardIds) {
		return $card.is('.card:not(.token-card, .command-zone-card, .library-card, .library-top-card)')
			&& cardIds.includes($card.data('card').oracle_id);
	}

	// Zone creation

	MTG.createSortablePlayZone = function(zone, acceptedCards, parentSelector = '#content') {
		const $zone = $('<div>', { id: zone });
		$(parentSelector).append($zone);

		$zone.droppable({
			accept: acceptedCards,
			drop: (event, ui) => {
				MTG.moveCardToZone(ui.draggable, zone);
			}
		});

		MTG.bindZoneSorting($zone, zone, () => MTG.refreshSortablePlayZone(zone));
	};

	MTG.createZoneSelectors = function() {
		const $selectors = $('<div>', { id: 'zone-selectors' });
		$('#content').append($selectors);

		for (const selector of zoneSelectors) {
			const $selector = $('<div>', {
				class: 'zone-selector',
				title: selector.title,
				data: { zone: selector.zone }
			});

			if (selector.initial) {
				$selector.append($('<p>', { text: selector.initial }));
			}

			if (selector.zone === 'library') {
				$selector.addClass('library-selector').append($('<button>', { class: 'library-eye', title: 'Show top card' }));
			}

			if (selector.accept) {
				$selector.droppable({
					accept: selector.accept,
					tolerance: 'pointer',
					hoverClass: 'zone-selector-hover',
					drop: (event, ui) => {
						if (selector.destroy) {
							MTG.removeCardFromPlay(ui.draggable);
						} else {
							MTG.moveCardToZone(ui.draggable, selector.zone);
						}
					}
				});
			}

			$selectors.append($selector);
		}
	};

	MTG.makeCommandZoneDroppable = function() {
		$('#command-zone').droppable({
			accept: $card => isPlayedCardOf($card, MTG.commandZoneIds),
			tolerance: 'pointer',
			drop: (event, ui) => MTG.removeCardFromPlay(ui.draggable)
		});
	};

	// Zone helpers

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

	MTG.bindZoneSorting = function($zone, zone, refresh) {
		$zone.sortable({
			// Prevent sortables from triggering droppables (e.g. adjacent zone selectors) when a card leaves the zone.
			dropBehaviour: true,
			stop: () => {
				MTG.zoneIds[zone] = MTG.getZoneCardIds($zone);
				refresh.call(MTG);
			}
		});
	};

	// Card movement

	MTG.moveCardToZone = function($card, zone) {
		MTG.zoneIds[zone].push($card.data('card').oracle_id);
		MTG.removeFromSortablePlayZone($card);
		MTG.removeLibraryTopCard($card);
		$card.remove();
		if (zone === 'library') {
			MTG.refreshLibrary();
		} else {
			MTG.refreshSortablePlayZone(zone);
		}
	};

	MTG.removeLibraryTopCard = function($card) {
		if ($card.hasClass('library-top-card')) {
			MTG.zoneIds.library.shift();
			MTG.refreshLibrary();
		}
	};

	MTG.removeFromSortablePlayZone = function($card) {
		const zone = $card.data('playZone');
		if (!sortablePlayZones.includes(zone)) {
			return;
		}
		MTG.zoneIds[zone].splice(MTG.getZoneCardIndex($card), 1);
		MTG.refreshSortablePlayZone(zone);
	};

	MTG.removeCardFromPlay = function($card) {
		MTG.removeFromSortablePlayZone($card);
		$card.remove();
		MTG.refreshTokenBox();
		MTG.refreshCommandZone();
	};

	// Zone refresh

	MTG.refreshSortablePlayZone = function(zone) {
		MTG.renderSortableCards('#' + zone, zone + '-card', zone + '-', MTG.zoneIds[zone], { playZone: zone });
	};

	MTG.refreshTokenBox = function() {
		MTG.refreshDraggablePlayZone('#token-box', 'token-card', 'token-', MTG.getTokenData());
	};

	MTG.refreshCommandZone = function() {
		const cards = MTG.commandZoneIds.map(id => MTG.getCard(id));
		MTG.refreshDraggablePlayZone('#command-zone', 'command-zone-card', 'command-zone-card-', cards);
	};

	MTG.refreshDraggablePlayZone = function(zoneSelector, cardClass, idPrefix, cards) {
		$('.' + cardClass).remove();
		const $zone = $(zoneSelector);

		for (const card of cards) {
			const $card = MTG.createCard(card, idPrefix + card.oracle_id);
			$card.addClass(cardClass);
			$card.draggable({
				revert: 'invalid'
			});

			$zone.append($card);
		}
	};

	MTG.showPlayZone = function(zone) {
		MTG.activePlayZone = zone;

		for (const [key, id] of Object.entries(zoneViewIds)) {
			$('#' + id).toggle(key === zone);
		}

		$('.zone-selector').each(function() {
			$(this).toggleClass('active', $(this).data('zone') === zone);
		});
	};
})(jQuery, window.MTG);
