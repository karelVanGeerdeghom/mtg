(function($, MTG) {
	MTG.setPlayZoneWidths = function() {
		const zoneSelectorCount = $('#zone-selectors').children().length;
		$('#hand, #battlefield').css({
			width: this.columnCount * this.cardWidth
		});
		$('#library-cards').css({
			width: (this.columnCount - this.libraryListColumnCount) * this.cardWidth
		});
		$('#library-list').css({
			width: this.libraryListColumnCount * this.cardWidth
		});
		$('#zone-view').css({
			width: (this.columnCount - this.commandZoneIds.length - zoneSelectorCount - 1) * this.cardWidth
		});
		$('#zone-selectors').css({
			width: zoneSelectorCount * this.cardWidth
		});
		$('#command-zone').css({
			width: this.commandZoneIds.length * this.cardWidth
		});
		$('#library').css({
			width: this.cardWidth
		});
	};

	MTG.bindDialogOverlay = function(dialogSelector) {
		$('.ui-widget-overlay').on('click', () => {
			$(dialogSelector).dialog('close');
		});
	};

	const deckDialogDefaults = {
		autoOpen: false,
		modal: true,
		width: 420,
		height: 420,
		position: {
			my: 'center',
			at: 'center',
			of: 'body'
		}
	};

	MTG.setupDialogs = function() {
		this.setupImportDialog();
		this.setupSaveDialog();
		this.setupViewJsonDialog();
		this.setupLibraryDialog();
	};

	MTG.setupImportDialog = function() {
		$('#import-dialog').dialog({
			...deckDialogDefaults,
			title: 'Import',
			open: () => {
				MTG.bindDialogOverlay('#import-dialog');
			}
		});
	};

	MTG.setupSaveDialog = function() {
		$('#save-dialog').dialog({
			...deckDialogDefaults,
			title: 'Save',
			height: 'auto',
			open: () => {
				MTG.invalidateSaveDownload();
				const $commandZone = $('#set-command-zone');
				if ($commandZone.hasClass('select2-hidden-accessible')) {
					$commandZone.select2('destroy');
				}
				$commandZone.empty().select2({
					data: MTG.getCommandZoneOptions(),
				});

				$commandZone.val(MTG.commandZoneIds).trigger('change');

				$('#file-create').attr('disabled', MTG.commandZoneIds.length === 0);

				MTG.bindDialogOverlay('#save-dialog');
			},
			close: () => {
				MTG.invalidateSaveDownload();
			}
		});
	};

	MTG.setupViewJsonDialog = function() {
		$('#view-json-dialog').dialog({
			title: 'View JSON',
			autoOpen: false,
			modal: true,
			width: 420,
			buttons: {
				'Select all': () => {
					const output = document.getElementById('view-json-text');
					output.focus();
					output.select();
				},
				Close: function() {
					$(this).dialog('close');
				}
			}
		});
	};

	MTG.setupLibraryDialog = function() {
		$('#library-dialog').dialog({
			title: 'Library',
			autoOpen: false,
			modal: true,
			width: 'auto',
			height: 'auto',
			position: {
				my: 'left',
				at: 'left',
				of: 'body'
			},
		});
	};

	MTG.setupOracleSearch = function() {
		$('#oracle-search').autocomplete({
			minLength: 3,
			source: (request, response) => {
				const matches = MTG.searchOracleCards(request.term)
					.map(card => ({ label: card.name, value: card.oracle_id }));
				response(matches);
			},
			position: {
				my: 'right top',
				at: 'left top',
			},
			focus: (event, ui) => {
				let card = MTG.findOracleCard(ui.item.value);

				MTG.showCardPreview(card, MTG.getDefaultCardSide(card));
			},
			select: (event, ui) => {
				let card = MTG.findOracleCard(ui.item.value);

				if (!MTG.cardIds.hasOwnProperty(card.oracle_id)) {
					MTG.cardIds[card.oracle_id] = card.name;
					MTG.addCardData(card);
					MTG.refreshOracleView();

					$('#oracle-search').val('');
				}

				return false;
			},
			close: (event, ui) => {
				MTG.resetPreview();
			}
		});
	};

	MTG.searchOracleCards = function(query) {
		const normalizedQuery = query.toLowerCase();
		if (normalizedQuery.length < 3) {
			return [];
		}

		let candidates = null;
		for (let i = 0; i <= normalizedQuery.length - 3; i++) {
			const indexes = masterDataSearchIndex.get(normalizedQuery.slice(i, i + 3));
			if (!indexes) {
				return [];
			}
			if (candidates === null || indexes.length < candidates.length) {
				candidates = indexes;
			}
		}

		return candidates
			.map(index => masterData[index])
			.filter(card => card.name.toLowerCase().includes(normalizedQuery));
	};

	MTG.switchView = function(mode, render) {
		this.mode = mode;
		$('#view-json').prop('disabled', mode !== 'deck' && mode !== 'meta');
		this.clear();
		render.call(this);
		$('#game-menu button').prop('disabled', mode !== 'play');
	};

	MTG.refreshOracleView = function() {
		if (this.mode === null) {
			this.switchView('oracle', this.createCardTree);
			this.setCardCounts();
		} else if (this.mode === 'oracle') {
			this.clear();
			this.createCardTree();
			this.setCardCounts();
		}
	};

	MTG.setupUI = function() {
		this.bindDeckBuilderControls();
		this.bindPlayControls();
		this.bindCardInteractions();
	};

	MTG.bindDeckBuilderControls = function() {
		this.bindCommandZoneControl();
		this.bindFileControls();
		this.bindViewControls();
		this.bindImportControls();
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
		this.bindFileInput('#data-file', json => MTG.loadDataFile(json), () => {
			MTG.rebuildCardData();
			MTG.switchView('oracle', MTG.createCardTree);
			MTG.setCardCounts();
		});

		this.bindFileInput('#compare-file', json => MTG.loadCompareFile(json), () => {
			if (MTG.mode === 'compare') {
				MTG.switchView('compare', MTG.createCardCompare);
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
			MTG.switchView('compare', MTG.createCardCompare);
		});

		$('#oracle').on('click', () => {
			MTG.switchView('oracle', MTG.createCardTree);
			MTG.setCardCounts();
		});

		$('#deck').on('click', () => {
			MTG.switchView('deck', MTG.createCardTree);
		});

		$('#meta').on('click', () => {
			MTG.switchView('meta', MTG.createCardMeta);
		});

		$('#stats').on('click', () => {
			MTG.switchView('stats', MTG.createCardStats);
		});

		$('#view-json').on('click', function() {
			if (this.disabled) {
				return;
			}

			const data = MTG.mode === 'deck'
				? MTG.getDeckJsonData(MTG.getDeckData())
				: MTG.getMetaJsonData();
			$('#view-json-text').val(JSON.stringify(data, null, 2));
			$('#view-json-dialog').dialog('open');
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
			MTG.switchView('play', MTG.createCardPlay);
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
			MTG.discard();
			MTG.refreshSortableZone('graveyard');
			MTG.refreshSortableZone('hand');
		});

		$('#gy-to-lib').on('click', () => {
			MTG.graveyardToLibrary();
			MTG.refreshSortableZone('graveyard');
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

		$('#toggle').on('click', () => {
			$('#library-dialog').dialog('open');
		});

		$(document).on('click', '.zone-selector', function() {
			MTG.showPlayZone($(this).data('zone'));
		});
	};

	MTG.bindCardInteractions = function() {
		this.bindCardClicks();
		this.bindCardHover();
		this.bindCounterControls();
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

		switch (this.mode) {
			case 'oracle':
				this.moveToDeck(card.oracle_id, cardType);
				this.clear();
				this.createCardTree();
				this.setCardCounts();

				break;
			case 'deck':
				this.removeFromDeck(card.oracle_id, cardType);
				this.clear();
				this.createCardTree();

				break;
			case 'meta':
				if ($card.hasClass('deck-card')) {
					this.removeFromDeck(card.oracle_id, cardType);
				} else {
					this.removeMetaType(card.oracle_id);
				}
				this.clear();
				this.createCardMeta();

				break;
			case 'play':
				if ($card.hasClass('library-card')) {
					this.putIntoHand(card.oracle_id);
					this.shuffle();
					this.refreshLibrary();
					this.refreshSortableZone('hand');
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
