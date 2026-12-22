(function($, MTG) {
	// Layout

	MTG.setPlayZoneWidths = function() {
		const zoneSelectorCount = $('#zone-selectors').children().length;
		$('#hand, #battlefield').css({
			width: MTG.columnCount * MTG.cardWidth
		});
		$('#library-cards').css({
			width: (MTG.columnCount - MTG.libraryListColumnCount) * MTG.cardWidth
		});
		$('#library-list').css({
			width: MTG.libraryListColumnCount * MTG.cardWidth
		});
		$('#zone-view').css({
			width: (MTG.columnCount - MTG.commandZoneIds.length - zoneSelectorCount - 1) * MTG.cardWidth
		});
		$('#zone-selectors').css({
			width: zoneSelectorCount * MTG.cardWidth
		});
		$('#command-zone').css({
			width: MTG.commandZoneIds.length * MTG.cardWidth
		});
		$('#library').css({
			width: MTG.cardWidth
		});
	};

	// Views

	MTG.switchView = function(mode, render) {
		if (MTG.mode !== mode) {
			MTG.oracleShowDeck = false;
			$('#view').removeClass('active');
		}
		MTG.mode = mode;
		$('#view').prop('disabled', ![MTG.modes.ORACLE, MTG.modes.DECK, MTG.modes.META].includes(mode));
		MTG.clearView();
		render.call(MTG);
		$('#game-menu button').prop('disabled', mode !== MTG.modes.PLAY);
	};

	MTG.refreshOracleView = function() {
		if (MTG.mode === null) {
			MTG.switchView(MTG.modes.ORACLE, MTG.createCardTree);
			MTG.setCardCounts();
		} else if (MTG.mode === MTG.modes.ORACLE) {
			MTG.clearView();
			MTG.createCardTree();
			MTG.setCardCounts();
		}
	};

	// Oracle search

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

				if (!Object.hasOwn(MTG.cardIds, card.oracle_id)) {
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
})(jQuery, window.MTG);
