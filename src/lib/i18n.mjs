// Trilingual (IT/EN/ES) copy for the whole UI. A hand-written dictionary
// rather than a library: few languages, no plurals beyond simple counts,
// no runtime-loaded bundles — a library would add weight (PLAN.md
// constraint P1) for a problem this small.
//
// Detection only, no manual override: the browser's own language list
// decides, same as any other site. No account, so there'd be nowhere to
// sync a manual choice to anyway beyond this one device, and the
// device's own setting already does that job.

export const LANGS = ['it', 'en', 'es'];

const dict = {
	it: {
		'common.copy': 'Copia',
		'common.copied': 'Copiato!',
		'common.open': 'Apri',
		'common.delete': 'Elimina',
		'common.deleting': 'Eliminazione…',
		'common.cancel': 'Annulla',
		'myPages.deleteAsk': 'Eliminarla? Non si può annullare.',
		'editor.ibanErrorFormat': 'Non sembra un IBAN: inizia con le due lettere del paese, come IT, poi numeri.',
		'editor.ibanErrorLength': 'Un IBAN che inizia con {{country}} ha {{expected}} caratteri, qui ce ne sono {{actual}}.',
		'editor.ibanErrorChecksum': "Una cifra non torna: ricontrollalo nell'app della banca, carattere per carattere.",
		'methods.iban.holderMissing':
			'Consigliato: la banca di chi paga confronta il nome che scrive con quello del conto. Scrivilo qui, così non sbaglia.',
		'editor.createErrorOffline': 'Sei offline. Quello che hai scritto è ancora qui: riprova quando torna la connessione.',
		'created.previewTitle': 'Anteprima',
		'common.deleteError': 'Non è stato possibile eliminare la pagina. Riprova.',

		'nav.yourPages': 'Le tue pagine',
		'nav.newPage': 'Nuova pagina',
		'nav.back': 'Indietro',
		'nav.themeLight': 'Tema chiaro',
		'nav.themeDark': 'Tema scuro',
		'nav.edit': 'Modifica',

		'editor.h1Prefix': 'Tutti i modi per pagarti, in ',
		'editor.h1LinkWord': 'un link',
		'editor.h1Suffix': '.',
		'editor.titleFieldLabel': 'Titolo della pagina (facoltativo)',
		'editor.titleFieldHint':
			'Dice a chi paga per cosa sta pagando e ti aiuta a distinguere le tue pagine.',
		'editor.hintToggle': 'Mostra il suggerimento',
		'editor.titleFieldPlaceholder': 'Cena di venerdì',
		'editor.methodsHeading': 'Come vuoi essere pagato',
		'editor.createButton': 'Crea la pagina',
		'editor.saveButton': 'Salva le modifiche',
		'editor.creating': 'Creazione…',
		'editor.saving': 'Salvataggio…',
		'editor.saved': 'Salvato!',
		'editor.createError': 'Qualcosa è andato storto creando la pagina. Riprova.',
		'editor.saveError': 'Qualcosa è andato storto salvando le modifiche. Riprova.',
		'editor.needOneMethod': 'Aggiungi almeno un metodo di pagamento.',
		'editor.pasteConfirmPrefix': 'Finisce con',
		'editor.addMethodLabel': 'Aggiungi',
		'editor.addMethodFull': 'Max {{max}}',
		'editor.addMethodFullLabel': 'Hai già {{max}} metodi aggiunti, il massimo',
		'editor.removeMethod': 'Rimuovi questo metodo',
		'editor.preferredLabel': 'Metodo preferito',
		'editor.preferredHint': 'Chi paga lo vede per primo.',
		'editor.preferredShort': 'Preferito',
		'editor.clearField': 'Svuota il campo',

		'methods.satispay.label': 'Satispay',
		'methods.satispay.fieldLabel': 'Numero di telefono',
		'methods.satispay.placeholder': '+39 340 118 4417',
		'methods.satispay.hint':
			'Nel profilo, sotto il tuo nome: è il numero di telefono con cui ti sei iscritto.',

		'methods.revolut.label': 'Revolut',
		'methods.revolut.fieldLabel': 'Il tuo @tag',
		'methods.revolut.placeholder': '@mariorossi',
		'methods.revolut.hint': 'Apri Revolut → tocca il tuo nome in alto → il tuo @tag è sotto la foto.',

		'methods.paypal.label': 'PayPal',
		'methods.paypal.fieldLabel': 'Il tuo link PayPal.Me',
		'methods.paypal.placeholder': 'paypal.me/mariorossi',
		'methods.paypal.hint':
			"PayPal.Me: apri il profilo → Impostazioni → Dati personali → PayPal.Me. Basta il nome utente, non serve incollare l'intero link. Non ce l'hai? Lo crei gratis su paypal.me, accedendo con il tuo account PayPal.",

		'methods.iban.label': 'IBAN',
		'methods.iban.fieldLabel': 'IBAN',
		'methods.iban.placeholder': 'IT60 X054 2811 1010 0000 0123 456',
		'methods.iban.hint':
			"27 caratteri, comincia con IT (o con la sigla del tuo paese). Lo trovi nell'app della banca alla voce coordinate.",
		'methods.iban.holderLabel': 'Intestatario del conto, esattamente come risulta in banca',
		'methods.iban.holderHint': 'Le banche europee controllano che nome e IBAN coincidano.',
		'methods.iban.holderPlaceholder': 'Mario Rossi',
		'methods.iban.holderTitle': 'Intestatario del conto',

		'methods.crypto.label': 'Altri metodi',
		'methods.crypto.hint':
			"Generico apposta: crypto, un altro servizio di pagamento, qualsiasi cosa. Metti un'etichetta e il valore — fino a 5.",
		'methods.crypto.labelFieldLabel': 'Etichetta',
		'methods.crypto.labelFieldPlaceholder': 'Es. Bitcoin, Wise, Klarna…',
		'methods.crypto.valueFieldLabel': 'Valore',
		'methods.crypto.valuePlaceholder': 'Indirizzo, link o altro',

		'contact.nameFieldLabel': 'Nome',
		'contact.nameFieldHint': "Il nome con cui ti troveranno in rubrica, per pagarti dall'app.",
		'contact.nameFieldPlaceholder': 'Mario Rossi',
		'contact.useSuggestion': 'Usa {{value}}',
		'contact.saveButton': 'Salva contatto',
		'contact.openAppLabel': 'Apri {{app}}',
		'contact.rowNote': 'Funziona tramite i contatti del telefono.',

		'created.badge': 'pronta',
		'created.fallbackTitle': 'Pagina senza titolo',
		'created.copyLink': 'Copia link',
		'created.linkCopied': 'Link copiato',
		'created.whatsapp': 'Invia su WhatsApp',
		'created.whatsappText': 'Ecco come pagarmi: {{link}}',
		'created.whatsappTextTitled': '{{title}}: ecco come pagarmi {{link}}',
		'created.qrHint': 'oppure fallo inquadrare',
		'created.viewPublic': 'Vedi la pagina pubblica',
		'created.createAnother': "Crea un'altra pagina",

		'myPages.title': 'Le tue pagine',
		'myPages.emptyText': 'Qui finiscono le pagine che crei da questo telefono.',
		'myPages.emptyCta': 'Fanne una',
		'myPages.untitledName': 'Pagina senza titolo',
		'myPages.notice':
			'Puoi modificare queste pagine solo da questo telefono. Se lo cambi o cancelli i dati del browser, i link che hai condiviso continuano a funzionare, ma le pagine non si potranno più modificare né eliminare.',

		'viewer.loading': 'Caricamento…',
		'viewer.errorLinkTitle': 'Link incompleto',
		'viewer.errorLinkBody':
			"Sembra che il link si sia tagliato quando è stato copiato. Chiedi a chi te l'ha mandato di rimandartelo intero.",
		'viewer.errorNotFoundTitle': 'Pagina non trovata',
		'viewer.errorNotFoundBody':
			"Chi l'ha creata potrebbe averla eliminata, oppure il link è incompleto. Chiedi a chi te l'ha mandato un link nuovo.",
		'viewer.errorNetworkTitle': 'Pagina non raggiungibile',
		'viewer.errorNetworkBody': 'Controlla la connessione e riprova. Il link è a posto.',
		'viewer.retry': 'Riprova',
		'copy.failed': 'Copia non riuscita. Tieni premuto sul testo qui sotto e scegli Copia.',
		'created.copyFailed': 'Copia non riuscita',
		'viewer.defaultTitle': 'Pagina di pagamento',
		'viewer.kicker': 'Scegli come pagare',
		'viewer.preferredBadge': 'Preferito',
		'viewer.footerPre': 'Pagina fatta con',
		'viewer.footerPost': '. Niente account, niente email.',
		'viewer.footerCta': 'Fanne una tua',
		'viewer.howItWorks': 'Come funziona',

		'howItWorks.title': 'Come funziona',
		'howItWorks.scene1Caption': 'Metti i metodi che usi già.',
		'howItWorks.scene2Caption': 'Li cifriamo sul tuo dispositivo prima di inviarli a noi — la chiave resta solo a te.',
		'howItWorks.scene3Caption': 'Condividi la chiave — il link — con chi vuoi farti pagare!',
		'howItWorks.scene3Tagline': 'No chiave, no party.',
		'howItWorks.privacyQuestion': 'Vuoi entrare più nel dettaglio?',
		'howItWorks.privacyLink': 'Leggi la nostra privacy',
		'howItWorks.cta': 'Crea la tua pagina',

		'privacy.title': 'Privacy',
		'privacy.intro':
			'In breve: non possiamo leggere le tue pagine, non ti chiediamo un account né un\'email, e non ti tracciamo. Qui sotto i dettagli, fornitore per fornitore.',
		'privacy.factNoAccount': 'Niente account',
		'privacy.factNoEmail': 'Niente email',
		'privacy.factEncrypted': 'Cifrato prima di partire',
		'privacy.factNoTracking': 'Niente tracciamento',
		'privacy.seeTitle': 'Cosa vediamo noi',
		'privacy.seeBody':
			'Niente di quello che scrivi. Cifriamo ogni pagina nel tuo browser prima ancora che parta (vedi "Come funziona"): quello che arriva ai nostri server è già un blocco illeggibile, e resta tale finché qualcuno non apre il link con la chiave giusta — chiave che non vediamo mai.',
		'privacy.dontTitle': 'Cosa non facciamo',
		'privacy.dontBody':
			'Nessun account, nessuna email richiesta, nessuno script di tracciamento o analytics, nessun cookie. Non sappiamo chi sei, e non proviamo a scoprirlo.',
		'privacy.providersTitle': 'Chi ospita il sito',
		'privacy.providersBody':
			'Il sito e le funzioni che lo fanno funzionare girano su Netlify, il database su Cloudflare D1 — entrambe aziende americane, scelte per velocità di sviluppo, non per principio; i dati del database sono però ospitati fisicamente in Europa. Come ogni servizio web ricevono le richieste che gli mandi, quindi cose come il tuo indirizzo IP e l\'orario — ma il contenuto delle tue pagine resta sempre un blocco cifrato, illeggibile anche per loro. L\'obiettivo è spostare tutto su un server europeo appena possibile.',
		'privacy.deviceTitle': 'Cosa resta sul tuo telefono',
		'privacy.deviceBody':
			'Il link per modificare una pagina viene salvato solo nel tuo browser, su questo dispositivo — non lo mandiamo da nessuna parte e non lo vediamo mai. Se cambi telefono o cancelli i dati del browser senza aver salvato il link altrove, quella pagina è persa per sempre: nessun recupero, è il prezzo di non avere un account.',
		'privacy.sourceLine': 'Non devi crederci sulla parola: ',
		'privacy.sourceLink': 'il codice è pubblico su GitHub',
		'privacy.statsLine': 'Pagine create finora: {{count}}, e non possiamo leggerne nessuna.',
		'privacy.back': 'Torna alla home',
	},
	en: {
		'common.copy': 'Copy',
		'common.copied': 'Copied!',
		'common.open': 'Open',
		'common.delete': 'Delete',
		'common.deleting': 'Deleting…',
		'common.cancel': 'Cancel',
		'myPages.deleteAsk': "Delete it? This can't be undone.",
		'editor.ibanErrorFormat': "That doesn't look like an IBAN: it starts with two country letters, like IT, then numbers.",
		'editor.ibanErrorLength': 'An IBAN starting with {{country}} has {{expected}} characters; this one has {{actual}}.',
		'editor.ibanErrorChecksum': 'One of the digits is off: check it against your banking app, character by character.',
		'methods.iban.holderMissing':
			"Recommended: the payer's bank checks the name they type against the account. Add it here so they get it right.",
		'editor.createErrorOffline': "You're offline. Everything you typed is still here: try again once you're back online.",
		'created.previewTitle': 'Preview',
		'common.deleteError': "Couldn't delete this page right now. Please try again.",

		'nav.yourPages': 'Your pages',
		'nav.newPage': 'New page',
		'nav.back': 'Back',
		'nav.themeLight': 'Light theme',
		'nav.themeDark': 'Dark theme',
		'nav.edit': 'Edit',

		'editor.h1Prefix': 'Every way to pay you, in ',
		'editor.h1LinkWord': 'one link',
		'editor.h1Suffix': '.',
		'editor.titleFieldLabel': 'Page title (optional)',
		'editor.titleFieldHint':
			'Tells the payer what they are paying for, and helps you tell your pages apart.',
		'editor.hintToggle': 'Show the hint',
		'editor.titleFieldPlaceholder': 'Friday dinner',
		'editor.methodsHeading': 'How you want to get paid',
		'editor.createButton': 'Create page',
		'editor.saveButton': 'Save changes',
		'editor.creating': 'Creating…',
		'editor.saving': 'Saving…',
		'editor.saved': 'Saved!',
		'editor.createError': 'Something went wrong creating the page. Please try again.',
		'editor.saveError': 'Something went wrong saving your changes. Please try again.',
		'editor.needOneMethod': 'Add at least one payment method first.',
		'editor.pasteConfirmPrefix': 'Ends with',
		'editor.addMethodLabel': 'Add',
		'editor.addMethodFull': 'Max {{max}}',
		'editor.addMethodFullLabel': 'You already added {{max}} methods, the maximum',
		'editor.removeMethod': 'Remove this method',
		'editor.preferredLabel': 'Preferred method',
		'editor.preferredHint': 'The payer sees it first.',
		'editor.preferredShort': 'Preferred',
		'editor.clearField': 'Clear field',

		'methods.satispay.label': 'Satispay',
		'methods.satispay.fieldLabel': 'Phone number',
		'methods.satispay.placeholder': '+39 340 118 4417',
		'methods.satispay.hint': "In your profile, under your name: it's the phone number you signed up with.",

		'methods.revolut.label': 'Revolut',
		'methods.revolut.fieldLabel': 'Your @tag',
		'methods.revolut.placeholder': '@mariorossi',
		'methods.revolut.hint': 'Open Revolut → tap your name at the top → your @tag is under your photo.',

		'methods.paypal.label': 'PayPal',
		'methods.paypal.fieldLabel': 'Your PayPal.Me link',
		'methods.paypal.placeholder': 'paypal.me/mariorossi',
		'methods.paypal.hint':
			"PayPal.Me: open your profile → Settings → Personal details → PayPal.Me. Just the username is enough, no need to paste the whole link. Don't have one? Create it for free at paypal.me by logging in with your PayPal account.",

		'methods.iban.label': 'IBAN',
		'methods.iban.fieldLabel': 'IBAN',
		'methods.iban.placeholder': 'IT60 X054 2811 1010 0000 0123 456',
		'methods.iban.hint': 'Starts with your country code (IT, DE, IE…). Find it in your bank app under account details. Spaces are fine.',
		'methods.iban.holderLabel': 'Account holder, exactly as it appears at your bank',
		'methods.iban.holderHint': 'European banks check that the name matches the IBAN.',
		'methods.iban.holderPlaceholder': 'Mario Rossi',
		'methods.iban.holderTitle': 'Account holder',

		'methods.crypto.label': 'Other methods',
		'methods.crypto.hint':
			'Deliberately generic: crypto, another payment service, anything. Add a label and the value — up to 5.',
		'methods.crypto.labelFieldLabel': 'Label',
		'methods.crypto.labelFieldPlaceholder': 'E.g. Bitcoin, Wise, Klarna…',
		'methods.crypto.valueFieldLabel': 'Value',
		'methods.crypto.valuePlaceholder': 'Address, link, or anything else',

		'contact.nameFieldLabel': 'Name',
		'contact.nameFieldHint': "The name they'll find you under in their contacts, to pay you from the app.",
		'contact.nameFieldPlaceholder': 'Mario Rossi',
		'contact.useSuggestion': 'Use {{value}}',
		'contact.saveButton': 'Save contact',
		'contact.openAppLabel': 'Open {{app}}',
		'contact.rowNote': 'Works through your phone contacts.',

		'created.badge': 'ready',
		'created.fallbackTitle': 'Untitled page',
		'created.copyLink': 'Copy link',
		'created.linkCopied': 'Link copied',
		'created.whatsapp': 'Send on WhatsApp',
		'created.whatsappText': "Here's how to pay me: {{link}}",
		'created.whatsappTextTitled': "{{title}}: here's how to pay me {{link}}",
		'created.qrHint': 'or have them scan it',
		'created.viewPublic': 'View the public page',
		'created.createAnother': 'Create another page',

		'myPages.title': 'Your pages',
		'myPages.emptyText': 'Pages you create from this phone end up here.',
		'myPages.emptyCta': 'Make one',
		'myPages.untitledName': 'Untitled page',
		'myPages.notice':
			'You can edit these pages only from this phone. If you switch phones or clear your browser data, the links you shared keep working, but the pages can no longer be edited or deleted.',

		'viewer.loading': 'Loading…',
		'viewer.errorLinkTitle': 'Incomplete link',
		'viewer.errorLinkBody':
			'The link looks like it got cut off when it was copied. Ask whoever sent it to send the whole thing again.',
		'viewer.errorNotFoundTitle': 'Page not found',
		'viewer.errorNotFoundBody':
			'Whoever made it may have deleted it, or the link is incomplete. Ask whoever sent it for a new link.',
		'viewer.errorNetworkTitle': "Can't reach this page",
		'viewer.errorNetworkBody': 'Check your connection and try again. The link itself is fine.',
		'viewer.retry': 'Try again',
		'copy.failed': "Couldn't copy. Press and hold the text below, then choose Copy.",
		'created.copyFailed': "Couldn't copy",
		'viewer.defaultTitle': 'Payment page',
		'viewer.kicker': 'Choose how to pay',
		'viewer.preferredBadge': 'Preferred',
		'viewer.footerPre': 'Page made with',
		'viewer.footerPost': '. No account, no email.',
		'viewer.footerCta': 'Make your own',
		'viewer.howItWorks': 'How it works',

		'howItWorks.title': 'How it works',
		'howItWorks.scene1Caption': 'Add the ones you already use.',
		'howItWorks.scene2Caption': 'We encrypt them on your device before they reach us — the key stays only with you.',
		'howItWorks.scene3Caption': 'Share the key — the link — with whoever you want to pay you!',
		'howItWorks.scene3Tagline': 'No key, no party.',
		'howItWorks.privacyQuestion': 'Want the details?',
		'howItWorks.privacyLink': 'Read our privacy page',
		'howItWorks.cta': 'Create your page',

		'privacy.title': 'Privacy',
		'privacy.intro':
			"In short: we can't read your pages, we never ask for an account or an email, and we don't track you. Here are the details, provider by provider.",
		'privacy.factNoAccount': 'No account',
		'privacy.factNoEmail': 'No email',
		'privacy.factEncrypted': 'Encrypted before it leaves',
		'privacy.factNoTracking': 'No tracking',
		'privacy.seeTitle': 'What we can see',
		'privacy.seeBody':
			'Nothing you write. We encrypt every page in your own browser before it even leaves it (see "How it works") — what reaches our servers is already an unreadable block, and stays that way until someone opens the link with the right key, a key we never see.',
		'privacy.dontTitle': "What we don't do",
		'privacy.dontBody':
			"No account, no email required, no tracking or analytics scripts, no cookies. We don't know who you are, and we don't try to find out.",
		'privacy.providersTitle': 'Who hosts the site',
		'privacy.providersBody':
			"The site and the functions that run it live on Netlify, the database on Cloudflare D1 — both US companies, chosen for how fast they let us build, not out of principle; the database's data itself is physically hosted in Europe, though. Like any web service they receive the requests you send them, so things like your IP address and the time — but the content of your pages always stays an encrypted block, unreadable to them too. The goal is to move everything to a European server as soon as it's practical.",
		'privacy.deviceTitle': 'What stays on your phone',
		'privacy.deviceBody':
			"The link to edit a page is saved only in your own browser, on this device — we never send it anywhere and never see it. If you switch phones or clear your browser data without saving that link elsewhere, that page is gone for good: no recovery, that's the cost of not having an account.",
		'privacy.sourceLine': "Don't take our word for it: ",
		'privacy.sourceLink': 'the code is public on GitHub',
		'privacy.statsLine': "Pages created so far: {{count}}, and we can't read a single one.",
		'privacy.back': 'Back to home',
	},
	es: {
		'common.copy': 'Copiar',
		'common.copied': '¡Copiado!',
		'common.open': 'Abrir',
		'common.delete': 'Eliminar',
		'common.deleting': 'Eliminando…',
		'common.cancel': 'Cancelar',
		'myPages.deleteAsk': '¿Eliminarla? No se puede deshacer.',
		'editor.ibanErrorFormat': 'No parece un IBAN: empieza con las dos letras del país, como ES, y luego números.',
		'editor.ibanErrorLength': 'Un IBAN que empieza por {{country}} tiene {{expected}} caracteres; este tiene {{actual}}.',
		'editor.ibanErrorChecksum': 'Un dígito no cuadra: compruébalo en la app de tu banco, carácter por carácter.',
		'methods.iban.holderMissing':
			'Recomendado: el banco de quien paga compara el nombre que escribe con el de la cuenta. Añádelo aquí para que no se equivoque.',
		'editor.createErrorOffline': 'Estás sin conexión. Lo que escribiste sigue aquí: vuelve a intentarlo cuando tengas conexión.',
		'created.previewTitle': 'Vista previa',
		'common.deleteError': 'No se pudo eliminar la página. Inténtalo de nuevo.',

		'nav.yourPages': 'Tus páginas',
		'nav.newPage': 'Nueva página',
		'nav.back': 'Atrás',
		'nav.themeLight': 'Tema claro',
		'nav.themeDark': 'Tema oscuro',
		'nav.edit': 'Editar',

		'editor.h1Prefix': 'Todas las formas de pagarte, en ',
		'editor.h1LinkWord': 'un enlace',
		'editor.h1Suffix': '.',
		'editor.titleFieldLabel': 'Título de la página (opcional)',
		'editor.titleFieldHint':
			'Le dice a quien paga qué está pagando y te ayuda a distinguir tus páginas.',
		'editor.hintToggle': 'Mostrar la sugerencia',
		'editor.titleFieldPlaceholder': 'Cena del viernes',
		'editor.methodsHeading': 'Cómo quieres que te paguen',
		'editor.createButton': 'Crear página',
		'editor.saveButton': 'Guardar cambios',
		'editor.creating': 'Creando…',
		'editor.saving': 'Guardando…',
		'editor.saved': '¡Guardado!',
		'editor.createError': 'Algo salió mal al crear la página. Inténtalo de nuevo.',
		'editor.saveError': 'Algo salió mal al guardar los cambios. Inténtalo de nuevo.',
		'editor.needOneMethod': 'Añade al menos un método de pago.',
		'editor.pasteConfirmPrefix': 'Termina en',
		'editor.addMethodLabel': 'Añadir',
		'editor.addMethodFull': 'Máx. {{max}}',
		'editor.addMethodFullLabel': 'Ya añadiste {{max}} métodos, el máximo',
		'editor.removeMethod': 'Quitar este método',
		'editor.preferredLabel': 'Método preferido',
		'editor.preferredHint': 'Quien paga lo ve primero.',
		'editor.preferredShort': 'Preferido',
		'editor.clearField': 'Vaciar el campo',

		'methods.satispay.label': 'Satispay',
		'methods.satispay.fieldLabel': 'Número de teléfono',
		'methods.satispay.placeholder': '+39 340 118 4417',
		'methods.satispay.hint':
			'En tu perfil, debajo de tu nombre: es el número de teléfono con el que te registraste.',

		'methods.revolut.label': 'Revolut',
		'methods.revolut.fieldLabel': 'Tu @tag',
		'methods.revolut.placeholder': '@mariorossi',
		'methods.revolut.hint': 'Abre Revolut → toca tu nombre arriba → tu @tag está debajo de tu foto.',

		'methods.paypal.label': 'PayPal',
		'methods.paypal.fieldLabel': 'Tu enlace de PayPal.Me',
		'methods.paypal.placeholder': 'paypal.me/mariorossi',
		'methods.paypal.hint':
			'PayPal.Me: abre tu perfil → Configuración → Datos personales → PayPal.Me. Basta con el nombre de usuario, no hace falta pegar el enlace completo. ¿No lo tienes? Créalo gratis en paypal.me entrando con tu cuenta de PayPal.',

		'methods.iban.label': 'IBAN',
		'methods.iban.fieldLabel': 'IBAN',
		'methods.iban.placeholder': 'ES91 2100 0418 4502 0005 1332',
		'methods.iban.hint':
			'24 caracteres, empieza con ES (o con el código de tu país). Lo encuentras en la app de tu banco, en datos de la cuenta.',
		'methods.iban.holderLabel': 'Titular de la cuenta, exactamente como figura en el banco',
		'methods.iban.holderHint': 'Los bancos europeos comprueban que el nombre coincida con el IBAN.',
		'methods.iban.holderPlaceholder': 'Mario Rossi',
		'methods.iban.holderTitle': 'Titular de la cuenta',

		'methods.crypto.label': 'Otros métodos',
		'methods.crypto.hint':
			'Genérico a propósito: cripto, otro servicio de pago, lo que sea. Añade una etiqueta y el valor — hasta 5.',
		'methods.crypto.labelFieldLabel': 'Etiqueta',
		'methods.crypto.labelFieldPlaceholder': 'Ej. Bitcoin, Wise, Klarna…',
		'methods.crypto.valueFieldLabel': 'Valor',
		'methods.crypto.valuePlaceholder': 'Dirección, enlace u otro',

		'contact.nameFieldLabel': 'Nombre',
		'contact.nameFieldHint': 'El nombre con el que te encontrarán en su agenda, para pagarte desde la app.',
		'contact.nameFieldPlaceholder': 'Mario Rossi',
		'contact.useSuggestion': 'Usar {{value}}',
		'contact.saveButton': 'Guardar contacto',
		'contact.openAppLabel': 'Abrir {{app}}',
		'contact.rowNote': 'Funciona a través de tus contactos.',

		'created.badge': 'lista',
		'created.fallbackTitle': 'Tu página',
		'created.copyLink': 'Copiar enlace',
		'created.linkCopied': 'Enlace copiado',
		'created.whatsapp': 'Enviar por WhatsApp',
		'created.whatsappText': 'Así puedes pagarme: {{link}}',
		'created.whatsappTextTitled': '{{title}}: así puedes pagarme {{link}}',
		'created.qrHint': 'o haz que lo escaneen',
		'created.viewPublic': 'Ver la página pública',
		'created.createAnother': 'Crear otra página',

		'myPages.title': 'Tus páginas',
		'myPages.emptyText': 'Aquí aparecen las páginas que crees desde este teléfono.',
		'myPages.emptyCta': 'Crea una',
		'myPages.untitledName': 'Página sin título',
		'myPages.notice':
			'Solo puedes editar estas páginas desde este teléfono. Si lo cambias o borras los datos del navegador, los enlaces que compartiste siguen funcionando, pero las páginas ya no se podrán editar ni eliminar.',

		'viewer.loading': 'Cargando…',
		'viewer.errorLinkTitle': 'Enlace incompleto',
		'viewer.errorLinkBody':
			'Parece que el enlace se cortó al copiarlo. Pídele a quien te lo envió que te lo mande entero.',
		'viewer.errorNotFoundTitle': 'Página no encontrada',
		'viewer.errorNotFoundBody':
			'Quien la creó puede haberla eliminado, o el enlace está incompleto. Pídele a quien te lo envió un enlace nuevo.',
		'viewer.errorNetworkTitle': 'No se puede abrir la página',
		'viewer.errorNetworkBody': 'Comprueba la conexión y vuelve a intentarlo. El enlace está bien.',
		'viewer.retry': 'Reintentar',
		'copy.failed': 'No se pudo copiar. Mantén pulsado el texto de abajo y elige Copiar.',
		'created.copyFailed': 'No se pudo copiar',
		'viewer.defaultTitle': 'Página de pago',
		'viewer.kicker': 'Elige cómo pagar',
		'viewer.preferredBadge': 'Preferido',
		'viewer.footerPre': 'Página hecha con',
		'viewer.footerPost': '. Sin cuenta, sin email.',
		'viewer.footerCta': 'Crea la tuya',
		'viewer.howItWorks': 'Cómo funciona',

		'howItWorks.title': 'Cómo funciona',
		'howItWorks.scene1Caption': 'Añade los métodos que ya usas.',
		'howItWorks.scene2Caption':
			'Los ciframos en tu dispositivo antes de enviárnoslos — la clave se queda solo contigo.',
		'howItWorks.scene3Caption': '¡Comparte la clave — el enlace — con quien quieras que te pague!',
		'howItWorks.scene3Tagline': 'Sin clave, no hay fiesta.',
		'howItWorks.privacyQuestion': '¿Quieres más detalles?',
		'howItWorks.privacyLink': 'Lee nuestra privacidad',
		'howItWorks.cta': 'Crea tu página',

		'privacy.title': 'Privacidad',
		'privacy.intro':
			'En resumen: no podemos leer tus páginas, no te pedimos cuenta ni email, y no te rastreamos. Aquí abajo los detalles, proveedor por proveedor.',
		'privacy.factNoAccount': 'Sin cuenta',
		'privacy.factNoEmail': 'Sin email',
		'privacy.factEncrypted': 'Cifrado antes de salir',
		'privacy.factNoTracking': 'Sin rastreo',
		'privacy.seeTitle': 'Qué vemos nosotros',
		'privacy.seeBody':
			'Nada de lo que escribes. Ciframos cada página en tu navegador antes de que salga de él (mira "Cómo funciona"): lo que llega a nuestros servidores ya es un bloque ilegible, y sigue así hasta que alguien abre el enlace con la clave correcta — una clave que nunca vemos.',
		'privacy.dontTitle': 'Qué no hacemos',
		'privacy.dontBody':
			'Ninguna cuenta, ningún email requerido, ningún script de rastreo o analítica, ninguna cookie. No sabemos quién eres, y no intentamos averiguarlo.',
		'privacy.providersTitle': 'Quién aloja el sitio',
		'privacy.providersBody':
			'El sitio y las funciones que lo hacen funcionar corren en Netlify, la base de datos en Cloudflare D1 — ambas empresas estadounidenses, elegidas por rapidez de desarrollo, no por principio; los datos de la base de datos están, sin embargo, alojados físicamente en Europa. Como cualquier servicio web, reciben las solicitudes que les envías, así que cosas como tu dirección IP y la hora — pero el contenido de tus páginas siempre queda como un bloque cifrado, ilegible también para ellos. El objetivo es mover todo a un servidor europeo en cuanto sea posible.',
		'privacy.deviceTitle': 'Qué queda en tu teléfono',
		'privacy.deviceBody':
			'El enlace para editar una página se guarda solo en tu navegador, en este dispositivo — no lo enviamos a ningún sitio y nunca lo vemos. Si cambias de teléfono o borras los datos del navegador sin haber guardado el enlace en otro sitio, esa página se pierde para siempre: sin recuperación posible, es el precio de no tener cuenta.',
		'privacy.sourceLine': 'No tienes que creer en nuestra palabra: ',
		'privacy.sourceLink': 'el código es público en GitHub',
		'privacy.statsLine': 'Páginas creadas hasta ahora: {{count}}, y no podemos leer ninguna.',
		'privacy.back': 'Volver al inicio',
	},
};

/** The browser's own language list decides; English if none of it matches. */
export function detectLang(nav = globalThis.navigator) {
	const candidates = nav?.languages?.length ? nav.languages : [nav?.language].filter(Boolean);
	for (const candidate of candidates) {
		if (typeof candidate !== 'string') continue;
		const lower = candidate.toLowerCase();
		if (lower.startsWith('it')) return 'it';
		if (lower.startsWith('en')) return 'en';
		if (lower.startsWith('es')) return 'es';
	}
	return 'en';
}

/** Looks up `key` for `lang`, substituting `{{name}}`-style placeholders. */
export function t(lang, key, vars) {
	const template = dict[lang]?.[key] ?? dict.it[key] ?? key;
	if (!vars) return template;
	return template.replace(/\{\{(\w+)\}\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}
