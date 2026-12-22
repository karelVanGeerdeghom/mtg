(function($, MTG) {
	// Library view

	MTG.createLibrary = function() {
		let $library = $('<div>', {
			id: 'library'
		});

		MTG.addCounter($library, false, MTG.startingLifeTotal, 'top-counter');
		MTG.addCounter($library, false, 0, 'bottom-counter');

		$('#content').append($library);
	};

	MTG.createLibraryBrowser = function() {
		let $libraryCards = $('<div>', {
			id: 'library-cards'
		});
		$('#library-dialog').append($libraryCards);

		MTG.bindZoneSorting($libraryCards, 'library', MTG.refreshLibrary);

		let $libraryList = $('<div>', {
			id: 'library-list'
		});
		$('#library-dialog').append($libraryList);

		let $ul = $('<ul>');
		$libraryList.append($ul);
	};

	// Library actions

	MTG.getStartingLibraryIds = function() {
		return MTG.deckIds.filter(id => !MTG.commandZoneIds.includes(id));
	};

	MTG.shuffle = function() {
		for (let i = MTG.zoneIds.library.length - 1; i > 0; i--) {
			let j = Math.floor(Math.random() * (i + 1));
			[MTG.zoneIds.library[i], MTG.zoneIds.library[j]] = [MTG.zoneIds.library[j], MTG.zoneIds.library[i]];
		}
	};

	MTG.drawCards = function(count) {
		MTG.zoneIds.hand = MTG.zoneIds.hand.concat(MTG.zoneIds.library.splice(0, count));
	};

	MTG.drawAndRefresh = function(count) {
		MTG.drawCards(count);
		MTG.refreshLibrary();
		MTG.refreshSortablePlayZone('hand');
	};

	MTG.discardHand = function() {
		MTG.zoneIds.graveyard = MTG.zoneIds.graveyard.concat(MTG.zoneIds.hand);
		MTG.zoneIds.hand = [];
	};

	MTG.graveyardToLibrary = function() {
		MTG.zoneIds.library = MTG.zoneIds.library.concat(MTG.zoneIds.graveyard);
		MTG.zoneIds.graveyard = [];
	};

	MTG.putIntoHand = function(cardId) {
		MTG.zoneIds.hand.push(cardId);
		MTG.zoneIds.library.splice(MTG.zoneIds.library.indexOf(cardId), 1);
	};

	// Library refresh

	MTG.refreshLibrary = function() {
		$('.library-card').remove();
		const $libraryCards = $('#library-cards');
		const $libraryList = $('#library-list');
		const $list = $libraryList.find('ul').empty();

		const libraryCards = [];
		for (let i = 0; i < MTG.zoneIds.library.length; i++) {
			let cardId = MTG.zoneIds.library[i];
			let card = MTG.getCard(cardId);
			let $card = MTG.createCard(card, 'library-' + i);

			$card.addClass('library-card');

			$libraryCards.append($card);

			libraryCards.push(card);
		}

		libraryCards.sort(MTG.compareByName);

		for (const card of libraryCards.filter(card => !MTG.isBasicLand(card))) {
			let $li = $('<li>', {
				class: 'list-card',
				text: card.name.split(' // ').shift(),
				attr: {
					oracle_id: card.oracle_id
				}
			});

			$list.append($li);
		}

		$libraryList.css('height', Math.ceil(MTG.zoneIds.library.length / (MTG.columnCount - MTG.libraryListColumnCount)) * MTG.cardHeight);

		MTG.refreshLibraryTop();
	};

	MTG.refreshLibraryTop = function() {
		$('.library-top-card').remove();
		$('.library-eye').toggleClass('active', MTG.libraryTopVisible);

		const topId = MTG.zoneIds.library[0];
		const showTop = MTG.libraryTopVisible && topId !== undefined;
		$('.library-selector p').toggle(!showTop);
		if (!showTop) {
			return;
		}

		const $card = MTG.createCard(MTG.getCard(topId), 'library-top-' + topId);
		$card.addClass('library-top-card').draggable({ revert: 'invalid', zIndex: 50 });
		$('.library-selector').prepend($card);
	};
})(jQuery, window.MTG);
