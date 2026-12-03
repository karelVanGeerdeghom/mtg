(function($, MTG) {
	MTG.createCardStats = function() {
		let $charts = $('<div>', {
			class: 'charts',
		});
		$('#content').append($charts);

		const { manaCosts, averageManaCost, cardTypes, devotions, rarities, metaTypes } =
			this.getDeckStats(this.getDeckData());
		this.createManaCostChart($charts, manaCosts, averageManaCost);
		this.createCardTypeChart($charts, cardTypes);
		this.createDevotionChart($charts, devotions);
		this.createRarityChart($charts, rarities);
		this.createMetaTypeChart($charts, metaTypes);
	};

	const devotionColors = {
		B: 'Black',
		U: 'Blue',
		G: 'Green',
		C: 'Grey',
		R: 'Red',
		W: 'White',
	};

	const zeroCounts = keys => Object.fromEntries(keys.map(key => [key, 0]));

	const countDevotion = (card, devotions) => {
		for (const [, manaSymbol] of card.mana_cost.matchAll(/\{([^}]+)\}/g)) {
			const symbolColors = new Set();
			for (const component of manaSymbol.split('/')) {
				const color = component.startsWith('H') ? component.slice(1) : component;
				if (Object.prototype.hasOwnProperty.call(devotionColors, color)) {
					symbolColors.add(color);
				}
			}
			for (const color of symbolColors) {
				devotions[devotionColors[color]]++;
			}
		}
	};

	MTG.getDeckStats = function(deckData) {
		let manaCount = 0;
		let spellCount = 0;
		let highestManaValue = -1;
		const manaCosts = {};

		const cardTypes = zeroCounts([
			'Aura', 'Enchantment', 'EnchantmentCreature', 'Equipment', 'Artifact', 'ArtifactCreature',
			'Creature', 'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Land', 'BasicLand', 'Legendary',
		]);
		const devotions = zeroCounts(Object.values(devotionColors).sort());
		const rarities = zeroCounts(['common', 'uncommon', 'rare', 'mythic']);
		const metaTypes = zeroCounts(['strategy', 'advantage', 'interaction', 'ramp', 'land', 'none']);

		for (let i = 0; i < deckData.length; i++) {
			let card = deckData[i];
			if (card.hasOwnProperty('type_line')) {
				const cardType = this.getCardTypeIncludingLandFaces(card);
				const rarity = card.rarity === 'bonus' ? 'mythic' : card.rarity;
				if (Object.prototype.hasOwnProperty.call(rarities, rarity)) {
					rarities[rarity]++;
				}
				metaTypes[this.getCardMetaType(card, cardType)]++;

				if (cardType !== 'Land' && cardType !== 'BasicLand' && cardType !== 'Token') {
					manaCosts[card.cmc] = (manaCosts[card.cmc] ?? 0) + 1;
					highestManaValue = Math.max(highestManaValue, card.cmc);

					manaCount += card.cmc;
					spellCount++;
				}

				if (this.isLegendary(card)) {
					cardTypes['Legendary']++;
				}

				if (cardType !== null) {
					cardTypes[cardType]++;
				}
			}

			const cardType = this.getCardTypeIncludingLandFaces(card);
			if (cardType !== 'Land' && cardType !== 'BasicLand' && typeof card.mana_cost === 'string') {
				countDevotion(card, devotions);
			}
		}

		for (let manaValue = 0; manaValue <= highestManaValue; manaValue++) {
			manaCosts[manaValue] ??= 0;
		}

		const averageManaCost = spellCount === 0 ? null : manaCount / spellCount;
		return { manaCosts, averageManaCost, cardTypes, devotions, rarities, metaTypes };
	};

	MTG.createManaCostChart = function($charts, manaCosts, averageManaCost) {
		const average = averageManaCost?.toFixed(2) ?? 'N/A';
		$charts.append($('<h2>', {
			text: `Mana Curve \u00b7 Average mana value: ${average}`
		}));
		this.createBarChart($charts, 'mana-cost-chart', manaCosts, 'Number of spells', false);
	};

	MTG.createCardTypeChart = function($charts, cardTypes) {
		this.createBarChart($charts, 'card-type-chart', cardTypes, 'Number of cards');
	};

	MTG.createBarChart = function($charts, canvasId, counts, label, showLegend = true) {
		this.renderChart($charts, canvasId, 'bar-chart', 1200, {
			type: 'bar',
			options: {
				legend: { display: showLegend }
			},
			data: {
				labels: Object.keys(counts),
				datasets: [
					{
						label: label,
						data: Object.values(counts),
						backgroundColor: 'gray',
						borderColor: 'black',
					}
				]
			},
		});
	};

	MTG.createDevotionChart = function($charts, devotions) {
		let devotionLabels = [];
		let devotionData = [];
		let devotionColors = [];
		for (let color in devotions) {
			let colorCount = devotions[color];

			if (colorCount > 0) {
				devotionLabels.push(color);
				devotionData.push(colorCount);
				devotionColors.push(color.toLowerCase());
			}
		}

		this.createPieChart($charts, 'devotion-chart', 'Devotion', devotionLabels, devotionData, devotionColors);
	};

	MTG.createRarityChart = function($charts, rarities) {
		this.createCategorizedPieChart($charts, 'rarity-chart', 'Rarity', rarities, [
			['common', 'Common', '#000000'],
			['uncommon', 'Uncommon', '#808080'],
			['rare', 'Rare', '#FFD700'],
			['mythic', 'Mythic', '#FF7A0E'],
		]);
	};

	MTG.createMetaTypeChart = function($charts, metaTypes) {
		this.createCategorizedPieChart($charts, 'meta-type-chart', 'Meta category', metaTypes, [
			['strategy', 'Strat', '#FF0000'],
			['advantage', 'Adv', '#0000FF'],
			['interaction', 'Int', '#FFFFFF'],
			['ramp', 'Ramp', '#008000'],
			['land', 'Land', '#005000'],
			['none', 'none', '#002000'],
		]);
	};

	MTG.createCategorizedPieChart = function($charts, canvasId, label, counts, slices) {
		const labels = [];
		const values = [];
		const colors = [];
		for (const [key, sliceLabel, color] of slices) {
			labels.push(sliceLabel);
			values.push(counts[key]);
			colors.push(color);
		}
		this.createPieChart($charts, canvasId, label, labels, values, colors);
	};

	MTG.createPieChart = function($charts, canvasId, label, labels, values, colors) {
		this.renderChart($charts, canvasId, 'pie-chart', 300, {
			type: 'pie',
			borderColor: 'black',
			data: {
				labels: labels,
				datasets: [
					{
						label: label,
						data: values,
						backgroundColor: colors,
						borderColor: 'black',
					}
				]
			},
		});
	};

	MTG.renderChart = function($charts, canvasId, chartClass, width, config) {
		const canvas = this.createChartCanvas($charts, canvasId, chartClass, width);
		this.charts.push(new Chart(canvas, config));
	};

	MTG.createChartCanvas = function($charts, canvasId, chartClass, width) {
		const $chart = $('<div>', { class: 'chart ' + chartClass });
		$chart.append($('<canvas>', { id: canvasId, width: width, height: 300 }));
		$charts.append($chart);
		return document.getElementById(canvasId);
	};
})(jQuery, window.MTG);
