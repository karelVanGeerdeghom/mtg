(function($, MTG) {
	// Battlefield view

	MTG.createBattlefield = function() {
		let $battlefield = $('<div>', {
			id: 'battlefield'
		});

		$('#content').append($battlefield);

		for (let i = 0; i < MTG.rowCount; i++) {
			for (let j = 0; j < MTG.columnCount; j++) {
				let $slot = $('<div>', {
					id: MTG.getBattlefieldSlotId(i, j),
					class: 'slot'
				});

				$battlefield.append($slot);
			}
		}

		MTG.addManaCounters();
		MTG.addTreasureCounter();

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
					MTG.removeLibraryTopCard($card);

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

	MTG.createBattlefieldCard = function(cardId) {
		const $card = MTG.createCard(MTG.getCard(cardId), 'battlefield-' + cardId);
		$card.addClass('battlefield-card');
		$card.draggable({ revert: 'invalid' });
		MTG.addCardControl($card, 'counter-toggle');
		MTG.addCardControl($card, 'tap-toggle');
		MTG.addCounter($card, true);
		return $card;
	};

	MTG.getBattlefieldSlotId = function(row, column) {
		return row + '_' + column;
	};
})(jQuery, window.MTG);
