(function($, MTG) {
	// UI bindings

	MTG.setupUI = function() {
		MTG.bindDeckBuilderControls();
		MTG.bindPlayControls();
		MTG.bindCardInteractions();
	};

	MTG.bindDeckBuilderControls = function() {
		MTG.bindCommandZoneControl();
		MTG.bindFileControls();
		MTG.bindViewControls();
		MTG.bindImportControls();
	};

	MTG.bindCommandZoneControl = function() {
		$('#set-command-zone').on('select2:select select2:unselect', (e) => {
			MTG.invalidateSaveDownload();
			const id = e.params.data.id;
			const index = MTG.commandZoneIds.indexOf(id);
			if (e.type === 'select2:unselect' && index !== -1) {
				MTG.commandZoneIds.splice(index, 1);
			} else if (e.type === 'select2:select' && index === -1) {
				MTG.commandZoneIds.push(id);
				MTG.deckIds = MTG.deckIds.filter(cardId => cardId !== id);
				for (const type of Object.keys(MTG.meta)) {
					MTG.meta[type] = MTG.meta[type].filter(cardId => cardId !== id);
				}
			}

			MTG.setDeckCount();
			$('#file-create').attr('disabled', MTG.commandZoneIds.length === 0);
			MTG.refreshAfterCommandZoneChange();
		});
	};

	MTG.bindFileInput = function(selector, load, afterLoad) {
		$(selector).on('change', async function() {
			const file = $(this).prop('files')[0];
			if (!file) {
				return;
			}
			this.value = '';

			try {
				load(await file.text());
			} catch (error) {
				MTG.showFileError(error);
				return;
			}
			afterLoad();
		});
	};

	MTG.bindFileControls = function() {
		MTG.bindFileInput('#data-file', json => MTG.loadDataFile(json), () => {
			MTG.rebuildCardData();
			MTG.switchView(MTG.modes.ORACLE, MTG.createCardTree);
			MTG.setCardCounts();
		});

		MTG.bindFileInput('#compare-file', json => MTG.loadCompareFile(json), () => {
			if (MTG.mode === MTG.modes.COMPARE) {
				MTG.switchView(MTG.modes.COMPARE, MTG.createCardCompare);
			}
		});

		$('#save').on('click', () => {
			$('#save-dialog').dialog('open');
		});

		$('#file-create').on('click', () => {
			MTG.saveDataFile();
		});

		$('#file-link').on('click', function() {
			$(this).hide()
		});
	};

	MTG.bindViewControls = function() {
		$('#hud').on('click', () => {
			$('#data-menu, #compare-menu, #build-menu, #preview').toggle();
		});

		$('#compare').on('click', () => {
			MTG.switchView(MTG.modes.COMPARE, MTG.createCardCompare);
		});

		$('#oracle').on('click', () => {
			MTG.switchView(MTG.modes.ORACLE, MTG.createCardTree);
			MTG.setCardCounts();
		});

		$('#deck').on('click', () => {
			MTG.switchView(MTG.modes.DECK, MTG.createCardTree);
		});

		$('#meta').on('click', () => {
			MTG.switchView(MTG.modes.META, MTG.createCardMeta);
		});

		$('#stats').on('click', () => {
			MTG.switchView(MTG.modes.STATS, MTG.createDeckStats);
		});

		$('#view').on('click', function() {
			if (this.disabled) {
				return;
			}

			switch (MTG.mode) {
				case MTG.modes.ORACLE:
					MTG.oracleShowDeck = !MTG.oracleShowDeck;
					$(this).toggleClass('active', MTG.oracleShowDeck);
					MTG.clearView();
					MTG.createCardTree();
					MTG.setCardCounts();

					break;
				case MTG.modes.DECK:
					$('#view-json-text').val(MTG.getDeckListLines(MTG.getDeckData()).join('\n'));
					$('#view-json-dialog').dialog('open');

					break;
				case MTG.modes.META:
					$('#view-json-text').val(JSON.stringify(MTG.getMetaJsonData(), null, 2));
					$('#view-json-dialog').dialog('open');

					break;
			}
		});
	};

	MTG.bindImportControls = function() {
		$('#import').on('click', () => {
			$('#import-status').text('');
			$('#import-dialog').dialog('open');
		});

		$('#import-text').on('input', () => {
			$('#import-status').text('');
		});

		$('#import-data').on('click', () => {
			const unmatched = MTG.importCardNames($('#import-text').val());
			MTG.rebuildCardData();
			MTG.refreshOracleView();
			if (unmatched.length > 0) {
				$('#import-text').val(unmatched.join('\n'));
				$('#import-status').text('Some card names were not found. They remain below for correction.');
			} else {
				$('#import-text').val('');
				$('#import-status').text('');
				$('#import-dialog').dialog('close');
			}
		});
	};

	MTG.bindPlayControls = function() {
		$('#play').on('click', () => {
			MTG.switchView(MTG.modes.PLAY, MTG.createCardPlay);
			MTG.setPlayZoneWidths();

			MTG.resetPlaySession();
		});

		$('#reset').on('click', () => {
			MTG.resetPlaySession();
		});

		$('#shuffle').on('click', () => {
			MTG.shuffle();
			MTG.refreshLibrary();
		});

		$('#draw-1').on('click', () => {
			MTG.drawAndRefresh(1);
		});

		$('#draw-7').on('click', () => {
			MTG.drawAndRefresh(7);
		});

		$('#discard').on('click', () => {
			MTG.discardHand();
			MTG.refreshSortablePlayZone('graveyard');
			MTG.refreshSortablePlayZone('hand');
		});

		$('#gy-to-lib').on('click', () => {
			MTG.graveyardToLibrary();
			MTG.refreshSortablePlayZone('graveyard');
			MTG.refreshLibrary();
		});

		$('#turn').on('click', () => {
			MTG.turn++;
			MTG.updateTurnLabel();
			$('.tapped').removeClass('tapped');
			$('.mana-counter').find('.counter').each(function() {
				$(this).data('counter').reset();
			});
		});

		$(document).on('click', '.library-eye', function() {
			MTG.libraryTopVisible = !MTG.libraryTopVisible;
			MTG.refreshLibraryTop();
		});

		$(document).on('click', '.zone-selector', function(event) {
			if ($(event.target).closest('.card, .library-eye').length) {
				return;
			}
			const zone = $(this).data('zone');
			if (zone === 'library') {
				$('#library-dialog').dialog('open');
			} else {
				MTG.showPlayZone(zone);
			}
		});
	};

	// Card interactions

	MTG.bindCardInteractions = function() {
		MTG.bindCardClicks();
		MTG.bindCardHover();
		MTG.bindCounterControls();
	};

	MTG.bindCardClicks = function() {
		$(document).on('click', '.card:not(.battlefield-card)', function() {
			const $card = $(this);
			const card = $card.data('card');
			if (card.images.back.small === 'back.jpeg' || card.images.back.small === 'assets/back.jpeg') {
				return;
			}
			const nextSide = $card.data('side') === 'front' ? 'back' : 'front';

			$card.data('side', nextSide).css({
				backgroundImage: 'url(' + MTG.getSmallImage(card, nextSide) + ')'
			});
			MTG.showCardPreview(card, nextSide);
		});

		$(document).on('dblclick', '.card', function() {
			MTG.onCardDoubleClick($(this));
		});
	};

	MTG.onCardDoubleClick = function($card) {
		const card = $card.data('card');
		const cardType = MTG.getFrontFaceCardType(card);

		switch (MTG.mode) {
			case MTG.modes.ORACLE:
				MTG.moveToDeck(card.oracle_id, cardType);
				MTG.clearView();
				MTG.createCardTree();
				MTG.setCardCounts();

				break;
			case MTG.modes.DECK:
				MTG.removeFromDeck(card.oracle_id, cardType);
				MTG.clearView();
				MTG.createCardTree();

				break;
			case MTG.modes.META:
				if ($card.hasClass('deck-card')) {
					MTG.removeFromDeck(card.oracle_id, cardType);
				} else {
					MTG.removeMetaType(card.oracle_id);
				}
				MTG.clearView();
				MTG.createCardMeta();

				break;
			case MTG.modes.PLAY:
				if ($card.hasClass('library-card')) {
					MTG.putIntoHand(card.oracle_id);
					MTG.shuffle();
					MTG.refreshLibrary();
					MTG.refreshSortablePlayZone('hand');
					$('#library-dialog').dialog('close');
				}

				break;
		}
	};

	MTG.bindCardHover = function() {
		$(document).on('mouseenter', '.card', function() {
			let card = $(this).data('card');
			let side = $(this).data('side');

			MTG.showCardPreview(card, side);

			$(this).children('.counter-toggle').show();
			$(this).children('.tap-toggle').show();
		});

		$(document).on('mouseleave', '.card', () => {
			MTG.resetPreview();
			$('.counter-toggle').hide();
			$('.tap-toggle').hide();
		});

		$(document).on('mousedown mouseup', '.list-card', function(event) {
			const $libraryCards = $('#library-cards div[oracle_id="' + $(this).attr('oracle_id') + '"]');

			$libraryCards.toggleClass('highlight', event.type === 'mousedown');
		});
	};

	MTG.bindCounterControls = function() {
		$(document).on('click', '.counter-toggle', function(event) {
			event.stopPropagation();

			$(this).parent().children('.counter').each(function() {
				$(this).toggle();
			});
		});

		const counterRepeat = new MTG.CounterRepeat();
		const counterButtons = '.counter-minus-button, .counter-plus-button';

		$(document).on('mousedown', counterButtons, (event) => {
			event.stopPropagation();
		});

		$(document).on('pointerdown', counterButtons, function(event) {
			counterRepeat.start(event, this);
		});

		$(document).on('pointerup pointercancel', (event) => {
			counterRepeat.end(event);
		});

		$(window).on('blur', () => {
			counterRepeat.cancel();
		});

		$(document).on('click', counterButtons, function(event) {
			event.stopPropagation();
			counterRepeat.click(event, this);
		});

		$(document).on('click', '.counter-count', function(event) {
			event.stopPropagation();

			$(this).parent().data('counter').reset();
		});

		$(document).on('click', '.tap-toggle', function(event) {
			event.stopPropagation();

			$(this).parent().toggleClass('tapped');
		});
	};
})(jQuery, window.MTG);
