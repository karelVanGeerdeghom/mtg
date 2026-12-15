(function(MTG) {
	MTG.countOccurrences = function(values) {
		const counts = new Map();
		for (const value of values) {
			counts.set(value, (counts.get(value) ?? 0) + 1);
		}
		return counts;
	};
})(window.MTG);
