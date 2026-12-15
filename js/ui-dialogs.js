(function($, MTG) {
	// Constants

	const dialogSize = 420;

	const modalDialogDefaults = {
		autoOpen: false,
		modal: true,
	};

	const deckDialogDefaults = {
		...modalDialogDefaults,
		width: dialogSize,
		height: dialogSize,
		position: {
			my: 'center',
			at: 'center',
			of: 'body'
		}
	};

	// Dialogs

	MTG.setupDialogs = function() {
		MTG.setupImportDialog();
		MTG.setupSaveDialog();
		MTG.setupViewJsonDialog();
		MTG.setupLibraryDialog();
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
			...modalDialogDefaults,
			title: 'View JSON',
			width: dialogSize,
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
			...modalDialogDefaults,
			title: 'Library',
			width: 'auto',
			height: 'auto',
			position: {
				my: 'left',
				at: 'left',
				of: 'body'
			},
		});
	};

	MTG.bindDialogOverlay = function(dialogSelector) {
		$('.ui-widget-overlay').on('click', () => {
			$(dialogSelector).dialog('close');
		});
	};
})(jQuery, window.MTG);
