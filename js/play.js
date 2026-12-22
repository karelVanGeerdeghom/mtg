(function($, MTG) {
	// Play view

	MTG.createCardPlay = function() {
		MTG.createLibraryBrowser();
		MTG.createSortablePlayZone('hand', '.graveyard-card, .exile-card, .battlefield-card, .library-top-card');
		$('#content').append($('<div>', { id: 'zone-view' }));
		MTG.createSortablePlayZone('graveyard', '.hand-card, .battlefield-card, .library-top-card', '#zone-view');
		MTG.createSortablePlayZone('exile', '.hand-card, .battlefield-card, .library-top-card', '#zone-view');
		$('#zone-view').append($('<div>', { id: 'token-box' }));
		MTG.createZoneSelectors();
		$('#content').append($('<div>', { id: 'command-zone' }));
		MTG.makeCommandZoneDroppable();
		MTG.createLibrary();
		MTG.createBattlefield();
		MTG.showPlayZone(MTG.activePlayZone);
	};

	MTG.updateTurnLabel = function() {
		$('#turn').text('Turn: ' + MTG.turn);
	};

	// Play reset

	MTG.resetPlaySession = function() {
		MTG.resetPlayState();
		MTG.clearPlayBoard();
		MTG.refreshTokenBox();
		MTG.refreshCommandZone();
		MTG.shuffle();
		MTG.drawCards(MTG.openingHandSize);
		MTG.refreshLibrary();
		MTG.refreshSortablePlayZone('hand');
		MTG.showPlayZone('graveyard');
	};

	MTG.resetPlayState = function() {
		MTG.zoneIds.library = MTG.getStartingLibraryIds();
		MTG.zoneIds.hand = [];
		MTG.zoneIds.graveyard = [];
		MTG.zoneIds.exile = [];
		MTG.turn = 1;
		MTG.libraryTopVisible = false;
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
		MTG.updateTurnLabel();
	};
})(jQuery, window.MTG);
