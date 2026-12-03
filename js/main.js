(function($, MTG) {
	$(document).ready(() => {
		MTG.setupDialogs();
		MTG.setupOracleSearch();
		MTG.setupUI();
		MTG.init();
	});
})(jQuery, window.MTG);
