(function($, MTG) {
	// Constants

	const barChartWidth = 1200;
	const pieChartWidth = 300;
	const chartHeight = 300;

	const devotionColorNames = {
		B: 'Black',
		U: 'Blue',
		G: 'Green',
		C: 'Grey',
		R: 'Red',
		W: 'White',
	};

	const raritySlices = [
		['common', 'Common', '#000000'],
		['uncommon', 'Uncommon', '#808080'],
		['rare', 'Rare', '#FFD700'],
		['mythic', 'Mythic', '#FF7A0E'],
	];

	const metaTypeSlices = [
		['strategy', 'Strat', '#FF0000'],
		['advantage', 'Adv', '#0000FF'],
		['interaction', 'Int', '#FFFFFF'],
		['ramp', 'Ramp', '#008000'],
		['land', 'Land', '#005000'],
		['none', 'none', '#002000'],
	];

	// Statistics helpers

	const zeroCounts = keys => Object.fromEntries(keys.map(key => [key, 0]));

	const countDevotion = (card, devotions) => {
		for (const [, manaSymbol] of card.mana_cost.matchAll(/\{([^}]+)\}/g)) {
			const symbolColors = new Set();
			for (const component of manaSymbol.split('/')) {
				const color = component.startsWith('H') ? component.slice(1) : component;
				if (Object.hasOwn(devotionColorNames, color)) {
					symbolColors.add(color);
				}
			}
			for (const color of symbolColors) {
				devotions[devotionColorNames[color]]++;
			}
		}
	};

	const countRarity = (card, rarities) => {
		const rarity = card.rarity === 'bonus' ? 'mythic' : card.rarity;
		if (Object.hasOwn(rarities, rarity)) {
			rarities[rarity]++;
		}
	};

	const addToManaCurve = (manaCurve, manaCost) => {
		manaCurve.counts[manaCost] = (manaCurve.counts[manaCost] ?? 0) + 1;
		manaCurve.highestCost = Math.max(manaCurve.highestCost, manaCost);
		manaCurve.totalCost += manaCost;
		manaCurve.spellCount++;
	};

	const fillManaCurveGaps = manaCurve => {
		for (let manaCost = 0; manaCost <= manaCurve.highestCost; manaCost++) {
			manaCurve.counts[manaCost] ??= 0;
		}
	};

	// Statistics

	MTG.getDeckStats = function(deckData) {
		const manaCurve = { counts: {}, totalCost: 0, spellCount: 0, highestCost: -1 };
		const cardTypes = zeroCounts([...MTG.cardTypeOrder, 'Legendary']);
		const devotions = zeroCounts(Object.values(devotionColorNames).sort());
		const rarities = zeroCounts(['common', 'uncommon', 'rare', 'mythic']);
		const metaTypes = zeroCounts(['strategy', 'advantage', 'interaction', 'ramp', 'land', 'none']);

		for (const card of deckData) {
			const cardType = MTG.getCardTypeIncludingLandFaces(card);

			if (Object.hasOwn(card, 'type_line')) {
				countRarity(card, rarities);
				metaTypes[MTG.getCardMetaType(card, cardType)]++;

				if (!MTG.isLandType(cardType) && cardType !== 'Token') {
					addToManaCurve(manaCurve, card.cmc);
				}

				if (MTG.isLegendary(card)) {
					cardTypes['Legendary']++;
				}

				if (cardType !== null) {
					cardTypes[cardType]++;
				}
			}

			if (!MTG.isLandType(cardType) && typeof card.mana_cost === 'string') {
				countDevotion(card, devotions);
			}
		}

		fillManaCurveGaps(manaCurve);

		const averageManaCost = manaCurve.spellCount === 0 ? null : manaCurve.totalCost / manaCurve.spellCount;
		return { manaCostCounts: manaCurve.counts, averageManaCost, cardTypes, devotions, rarities, metaTypes };
	};

	// Stats view

	MTG.createDeckStats = function() {
		let $charts = $('<div>', {
			class: 'charts',
		});
		$('#content').append($charts);

		const { manaCostCounts, averageManaCost, cardTypes, devotions, rarities, metaTypes } =
			MTG.getDeckStats(MTG.getDeckData());
		MTG.createManaCostChart($charts, manaCostCounts, averageManaCost);
		MTG.createCardTypeChart($charts, cardTypes);
		MTG.createDevotionChart($charts, devotions);
		MTG.createRarityChart($charts, rarities);
		MTG.createMetaTypeChart($charts, metaTypes);
	};

	// Specific charts

	MTG.createManaCostChart = function($charts, manaCostCounts, averageManaCost) {
		const average = averageManaCost?.toFixed(2) ?? 'N/A';
		$charts.append($('<h2>', {
			text: `Mana Curve \u00b7 Average mana cost: ${average}`
		}));
		MTG.createBarChart($charts, 'mana-cost-chart', manaCostCounts, 'Number of spells', false);
	};

	MTG.createCardTypeChart = function($charts, cardTypes) {
		MTG.createBarChart($charts, 'card-type-chart', cardTypes, 'Number of cards');
	};

	MTG.createDevotionChart = function($charts, devotions) {
		let devotionLabels = [];
		let devotionData = [];
		let devotionChartColors = [];
		for (let color in devotions) {
			let colorCount = devotions[color];

			if (colorCount > 0) {
				devotionLabels.push(color);
				devotionData.push(colorCount);
				devotionChartColors.push(color.toLowerCase());
			}
		}

		MTG.createPieChart($charts, 'devotion-chart', 'Devotion', devotionLabels, devotionData, devotionChartColors);
	};

	MTG.createRarityChart = function($charts, rarities) {
		MTG.createCategorizedPieChart($charts, 'rarity-chart', 'Rarity', rarities, raritySlices);
	};

	MTG.createMetaTypeChart = function($charts, metaTypes) {
		MTG.createCategorizedPieChart($charts, 'meta-type-chart', 'Meta category', metaTypes, metaTypeSlices);
	};

	// Generic chart builders

	MTG.createBarChart = function($charts, canvasId, counts, label, showLegend = true) {
		MTG.renderChart($charts, canvasId, 'bar-chart', barChartWidth, {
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

	MTG.createCategorizedPieChart = function($charts, canvasId, datasetLabel, counts, slices) {
		const labels = [];
		const values = [];
		const colors = [];
		for (const [key, sliceLabel, color] of slices) {
			labels.push(sliceLabel);
			values.push(counts[key]);
			colors.push(color);
		}
		MTG.createPieChart($charts, canvasId, datasetLabel, labels, values, colors);
	};

	MTG.createPieChart = function($charts, canvasId, label, labels, values, colors) {
		MTG.renderChart($charts, canvasId, 'pie-chart', pieChartWidth, {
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

	// Chart rendering

	MTG.renderChart = function($charts, canvasId, chartClass, width, config) {
		const canvas = MTG.createChartCanvas($charts, canvasId, chartClass, width);
		MTG.charts.push(new Chart(canvas, config));
	};

	MTG.createChartCanvas = function($charts, canvasId, chartClass, width) {
		const $chart = $('<div>', { class: 'chart ' + chartClass });
		$chart.append($('<canvas>', { id: canvasId, width: width, height: chartHeight }));
		$charts.append($chart);
		return document.getElementById(canvasId);
	};
})(jQuery, window.MTG);
