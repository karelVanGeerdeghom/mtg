(function($, MTG) {
	class Counter {
		constructor(defaultCount = 0, counterClass = '') {
			this.defaultCount = defaultCount;
			this.value = defaultCount;
			this.$element = $('<div>', { class: 'counter ' + counterClass });
			this.$element.data('counter', this);
			this.$element.append($('<button>', { class: 'counter-minus-button', text: '-' }));
			this.$element.append($('<button>', { class: 'counter-plus-button', text: '+' }));
			this.$value = $('<p>', { text: defaultCount });
			this.$element.append($('<div>', { class: 'counter-count' }).append(this.$value));
		}

		set(value) {
			this.value = value;
			this.$value.text(value >= 0 ? value : '');
		}

		adjust(delta) {
			this.set(delta < 0 ? Math.max(0, this.value + delta) : this.value + delta);
		}

		reset() {
			this.set(this.defaultCount);
		}
	}

	class CounterRepeat {
		constructor() {
			this.timer = null;
			this.activePointer = null;
			this.repeatedButton = null;
		}

		start(event, button) {
			const pointer = event.originalEvent;
			if (this.activePointer !== null || !pointer.isPrimary || pointer.button !== 0) {
				return;
			}
			this.repeatedButton = null;
			this.activePointer = pointer.pointerId;
			const repeat = () => {
				if (!button.isConnected) {
					this.stop();
					return;
				}
				this.repeatedButton = button;
				this.adjust(button);
				this.timer = setTimeout(repeat, 50);
			};
			this.timer = setTimeout(repeat, 400);
		}

		stop() {
			clearTimeout(this.timer);
			this.timer = null;
			this.activePointer = null;
		}

		end(event) {
			if (event.originalEvent.pointerId === this.activePointer) {
				this.stop();
				if (event.type === 'pointercancel') {
					this.repeatedButton = null;
				}
			}
		}

		cancel() {
			this.stop();
			this.repeatedButton = null;
		}

		click(event, button) {
			if (this.repeatedButton === button && event.originalEvent?.detail !== 0) {
				this.repeatedButton = null;
				return;
			}
			this.repeatedButton = null;
			this.adjust(button);
		}

		adjust(button) {
			const $button = $(button);
			const delta = $button.hasClass('counter-minus-button') ? -1 : 1;
			$button.parent().data('counter').adjust(delta);
		}
	}

	MTG.Counter = Counter;
	MTG.CounterRepeat = CounterRepeat;

	MTG.addCounter = function($card, hidden, defaultCount = 0, counterClass = 'bottom-counter') {
			const counter = new MTG.Counter(defaultCount, counterClass);
		$card.append(counter.$element);

		if (hidden) {
			counter.$element.hide();
		}
	};

	MTG.addManaCounters = function() {
		let $manaCounters = [];
		for (const { id, name } of this.basicLands) {
			if (name === 'wastes') {
				const $slot = $('#' + this.getBattlefieldSlotId(0, this.columnCount - 2));
				$slot.append(this.createManaCounter(id, name)).removeClass('slot');
			} else if (this.deckIds.includes(id)) {
				$manaCounters.push(this.createManaCounter(id, name));
			}
		}

		if ($manaCounters.length <= this.rowCount) {
			for (let i = 0; i < $manaCounters.length; i++) {
				let $slot = $('#' + this.getBattlefieldSlotId(i, this.columnCount - 1));
				let $manaCounter = $manaCounters[i];
				$slot.append($manaCounter);
				$slot.removeClass('slot');
			}
		}
	};

	MTG.createManaCounter = function(landId, landType) {
		let manaCounter = this.getCard(landId);
		let $manaCounter = this.createCard(manaCounter, landType);
		$manaCounter.removeClass('card').addClass('mana-counter');
		this.addCounter($manaCounter, false, 0, 'top-counter');

		return $manaCounter;
	};

	MTG.addTreasureCounter = function() {
		const $treasure = $('<div>', {
			class: 'treasure-counter',
			'aria-label': 'Treasure'
		});
		this.addCounter($treasure, false);
		const $slot = $('#' + this.getBattlefieldSlotId(1, this.columnCount - 2));
		$slot.append($treasure).removeClass('slot');
	};
})(jQuery, window.MTG);
