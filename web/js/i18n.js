/* All Albanian interface text lives here. */
(function () {
  'use strict';
  const Lex = (window.Lex = window.Lex || {});

  Lex.t = {
    app: 'Lexojmë!',
    navLabel: 'Pamjet',
    tabClass: 'Klasa',
    tabBooks: 'Librat',
    project: 'Shfaq në klasë',
    settings: 'Cilësimet',
    close: 'Mbyll',
    cancel: 'Anulo',
    save: 'Ruaj',
    add: 'Shto',
    undo: 'Zhbëj',
    undone: 'Veprimi u zhbë.',

    // Class view
    className: (c) => `Klasa ${c}`,
    books: (n) => (n === 1 ? '1 libër' : `${n} libra`),
    noBooksYet: 'ende asnjë libër',
    totalRead: (n) => (n === 1 ? '1 libër i lexuar gjithsej' : `${n} libra të lexuar gjithsej`),
    pupils: (n) => `${n} nxënës`,
    markBook: 'Shëno një libër',
    addPupil: 'Shto nxënës',
    firstBookHint: 'Gati! Tani shtypni «Shëno një libër», zgjidhni librin dhe prekni nxënësit që e kanë lexuar.',

    // Quick marking
    markEyebrow: 'Shënim leximi',
    newBookTag: 'libër i ri',
    markInstruction: 'Prekni nxënësit që e kanë lexuar.',
    alreadyReadNote: (n) =>
      n === 1 ? '1 nxënës e ka lexuar tashmë dhe ka një yll.' : `${n} nxënës e kanë lexuar tashmë dhe kanë një yll.`,
    allReadNote: 'Të gjithë nxënësit e kanë lexuar këtë libër.',
    changeBook: 'Ndrysho librin',
    selected: (n) => (n === 1 ? 'i zgjedhur' : 'të zgjedhur'),
    selectAll: 'Zgjidh të gjithë',
    clearSelection: 'Hiq zgjedhjen',
    hasRead: 'e ka lexuar',
    markedToast: (title, n) => `U shënua «${title}» për ${n} nxënës.`,
    markRegion: 'Shënimi i leximit',

    // Book picker
    pickerTitle: 'Cilin libër lexuan?',
    continueWith: 'Vazhdo me',
    bookTitleLabel: 'Titulli i librit',
    bookTitlePlaceholder: 'Shkruani titullin…',
    recentBooks: 'Librat e fundit',
    results: 'Librat që përputhen',
    noBooksYetPicker: 'Ende nuk ka libra. Shkruani titullin e librit të parë.',
    addNewBook: (title) => `Shto librin e ri «${title}»`,
    addNewBookMeta: 'Krijohet tani në listën tuaj të librave.',
    addAuthor: '+ Shto edhe autorin (opsional)',
    authorLabel: 'Autori (opsional)',
    readersMeta: (n) =>
      n === 0 ? 'ende askush nuk e ka lexuar' : n === 1 ? 'e ka lexuar 1 nxënës' : `e kanë lexuar ${n} nxënës`,

    // Pupils
    addPupilsTitle: 'Shto nxënës',
    namesLabel: 'Emrat e nxënësve',
    namesHelp: 'Shkruani ose ngjitni emrat, një për rresht.',
    namesCount: (n) => (n === 0 ? '' : `${n} nxënës gati për t'u shtuar`),
    namesEmpty: 'Shkruani të paktën një emër.',
    pupilsAdded: (n) => (n === 1 ? 'U shtua 1 nxënës.' : `U shtuan ${n} nxënës.`),

    // First use
    welcomeTitle: 'Mirë se erdhët, mësuese!',
    welcomeLead: 'Këtu do të mbani shënim librat që lexon çdo nxënës, si tabela e leximit në mur, por gjithmonë me vete.',
    step1: 'Shtoni nxënësit',
    step2: 'Shënoni librin e parë',
    step2Text: 'Zgjidhni librin dhe prekni nxënësit që e kanë lexuar. Kaq.',
    classNameLabel: 'Emri i klasës',
    addPupilsBtn: 'Shto nxënësit',
    tryDemo: 'Doni ta provoni më parë?',
    tryDemoBtn: 'Shiko me të dhëna shembull',

    // Demo
    demoBanner: 'Po shikoni të dhëna shembull.',
    demoStart: 'Fillo me klasën time',
    demoLoaded: 'U ngarkuan të dhënat shembull.',
    demoCleared: 'Të dhënat shembull u hoqën. Tani mund të shtoni klasën tuaj.',

    // Settings
    goalLabel: 'Qëllimi i klasës (numri i librave)',
    goalHelp: 'Sa libra synon të lexojë klasa së bashku.',
    dataSection: 'Të dhënat',
    loadDemo: 'Ngarko të dhëna shembull',
    loadDemoHelp: 'Zëvendëson të dhënat e tanishme. Mund ta zhbëni menjëherë.',
    clearAll: 'Fshi të gjitha të dhënat',
    clearAllHelp: 'Fshin nxënësit, librat dhe shënimet. Mund ta zhbëni menjëherë.',
    allCleared: 'Të gjitha të dhënat u fshinë.',
    settingsSaved: 'Cilësimet u ruajtën.',
    // Server
    loading: 'Duke ngarkuar klasën…',
    loadFailed: 'Nuk u lidh dot me serverin. Kontrolloni lidhjen dhe provoni përsëri.',
    loadRetry: 'Provo përsëri',
    syncFailed: 'Ndryshimi i fundit nuk u ruajt. Po shihni të dhënat e ruajtura në server.',
    serverOffline: 'Serveri nuk përgjigjet: ndryshimet e fundit mund të mos jenë ruajtur.',
    // Login (SPEC.md Flow K, §3.6)
    loginIntro: 'Shkruani fjalëkalimin e mësueses për të vazhduar.',
    passwordLabel: 'Fjalëkalimi',
    loginButton: 'Hyr',
    loggingIn: 'Duke hyrë…',
    wrongPassword: 'Fjalëkalim i gabuar. Provoni përsëri.',
    tooManyAttempts: 'Shumë përpjekje. Provoni përsëri pas 15 minutash.',
    logout: 'Dil',

    // Child view (shelf)
    addBookTitle: 'Shto një libër që ka lexuar',
    classRecent: 'Librat e fundit të klasës',
    shelfTitle: 'Rafti i librave',
    emptyShelf: (first) => `Rafti është ende bosh. Shtoni librin e parë që lexoi ${first}.`,
    removePupil: 'Hiq nga klasa',
    removePupilHelp: 'Hiqen edhe librat e shënuar për këtë nxënës. Mund ta zhbëni menjëherë.',
    pupilRemoved: (name) => `${name} u hoq nga klasa.`,
    renameAria: 'Ndrysho emrin',
    renameLabel: 'Emri i nxënësit',
    renamed: 'Emri u ndryshua.',
    bookAdded: (title) => `«${title}» u shtua në raft.`,
    bookRemoved: (title) => `«${title}» u hoq nga rafti.`,
    alreadyOnShelf: 'Ky libër është tashmë në raft.',
    readOn: (d) => `Lexuar më ${d}`,
    seeBook: 'Shiko librin',
    removeFromShelf: 'Hiq nga rafti',
    pupilNotFound: 'Ky nxënës nuk është më në listën e klasës.',
    months: ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'],
    date(iso) {
      const [y, m, d] = String(iso).split('-').map(Number);
      if (!y || !m || !d) return '';
      return `${d} ${this.months[m - 1]}` + (y !== new Date().getFullYear() ? ` ${y}` : '');
    },

    // Books view
    booksTitle: 'Librat e klasës',
    searchLabel: 'Kërko ose shto libër',
    searchOrAdd: 'Kërko ose shto libër…',
    sortLabel: 'Renditja',
    sortAlpha: 'A–Zh',
    sortRecent: 'Më të fundit',
    sortMostBooks: 'Më shumë libra',
    readBy: (n) => `lexuar nga ${n} nxënës`,
    readByOf: (n, total) => (n === 1 ? `1 nga ${total} nxënës e ka lexuar` : `${n} nga ${total} nxënës e kanë lexuar`),
    noReadersYet: 'ende pa lexues',
    addBookOnly: (title) => `Shto «${title}» në listë`,
    bookCreated: (title) => `«${title}» u shtua në listën e librave.`,
    noBooksList: 'Ende nuk ka libra. Shkruani titullin e librit të parë më sipër.',

    // Book detail
    markReaders: 'Shëno lexuesit',
    readersTitle: (n) => `E kanë lexuar (${n})`,
    notYetTitle: (n) => `Nuk e kanë lexuar ende (${n})`,
    noReaders: 'Askush nuk e ka shënuar ende këtë libër.',
    everyoneRead: 'Të gjithë nxënësit e kanë lexuar këtë libër!',
    remove: 'Hiq',
    removeReaderAria: (name) => `Hiq ${name} nga lexuesit`,
    readerRemoved: (name, title) => `${name} u hoq nga lexuesit e «${title}».`,
    editBook: 'Ndrysho titullin ose autorin',
    titleLabel: 'Titulli',
    titleEmpty: 'Titulli nuk mund të jetë bosh.',
    titleExists: 'Ekziston tashmë një libër me këtë titull.',
    bookUpdated: 'Libri u ndryshua.',
    deleteBook: 'Fshi librin',
    deleteBookHelp: 'Hiqen edhe shënimet e leximit për këtë libër. Mund ta zhbëni menjëherë.',
    bookDeleted: (title, n) =>
      n === 0 ? `U fshi «${title}».` : n === 1 ? `U fshi «${title}» (u hoq 1 shënim).` : `U fshi «${title}» (u hoqën ${n} shënime).`,
    bookNotFound: 'Ky libër nuk është më në listë.',

    // Class mode (projector)
    projEyebrow: 'Tabela jonë e leximit',
    projHeadline: (c, n) => `Klasa ${c} ka lexuar ${n === 1 ? '1 libër' : n + ' libra'}!`,
    projStart: 'Le të fillojmë të lexojmë!',
    projGoal: (g) => `Qëllimi ynë: ${g} libra`,
    projPct: (p) => `${p}% e rrugës`,
    projLeft: (n) => (n === 1 ? 'Edhe 1 libër!' : `Edhe ${n} libra!`),
    projDone: 'E arritëm qëllimin! Bravo, klasa!',
    projMonth: (n) => (n === 1 ? 'Këtë muaj lexuam 1 libër' : `Këtë muaj lexuam ${n} libra`),
    projDistinct: (n) => (n === 1 ? '1 titull i lexuar' : `${n} tituj të ndryshëm`),
    projTogether: 'Librat që lexuam bashkë',
    fullscreen: 'Ekran i plotë',

    // Encouragement (teacher only)
    careTitle: "Për t'u kujdesur",
    careCount: (n) => `${n} nxënës`,
    careHelp: 'Pa libër të ri prej të paktën 15 ditësh. Këtë e shihni vetëm ju, jo në pamjen për klasën.',
    careDays: (d) => `pa libër të ri prej ${d} ditësh`,
    careNever: 'ende asnjë libër',

    // Backup
    haveBackup: 'Keni një kopje nga një pajisje tjetër?',
    backupSave: 'Ruaj një kopje',
    backupSaveHelp: 'Shkarkon një skedar me të gjitha të dhënat. Ruajeni diku të sigurt, p.sh. në email ose në USB.',
    backupLoad: 'Ngarko një kopje',
    backupLoadHelp: 'Zëvendëson të dhënat e tanishme me ato të kopjes. Mund ta zhbëni menjëherë.',
    backupSaved: 'Kopja u ruajt te shkarkimet.',
    backupLoaded: 'Kopja u ngarkua.',
    backupBad: 'Ky skedar nuk është kopje e aplikacionit Lexojmë!',

    // Girl / boy icons
    iconLabel: 'Ikona',
    girl: 'Vajzë',
    boy: 'Djalë',
    gendersTitle: 'Vajzë apo djalë?',
    gendersHelp: 'Zgjidhni ikonën për secilin nxënës. Mund ta ndryshoni kurdoherë.',
    gendersSaved: 'Ikonat u ruajtën.',
    gendersHint: (n) => (n === 1 ? '1 nxënës nuk ka ende ikonë vajze ose djali.' : `${n} nxënës nuk kanë ende ikonë vajze ose djali.`),
    gendersHintBtn: 'Zgjidh ikonat',
    gendersSettings: 'Ikonat e nxënësve (vajzë / djalë)',
    genderChanged: (g) => (g === 'f' ? 'Ikona u ndryshua: vajzë.' : 'Ikona u ndryshua: djalë.'),

    // Class library loans
    loansTitle: 'Ka marrë hua',
    whereTitle: 'Ku është libri?',
    lendBook: 'Jepi një libër hua',
    lendToPupil: 'Jepja hua një nxënësi',
    lendAnother: 'Jepja edhe dikujt',
    lendSheetBook: (name) => `Libër hua për ${name}`,
    lendSheetPupil: (title) => `Kush po e merr «${title}»?`,
    lendFilter: 'Kërko emrin…',
    lendFilterLabel: 'Kërko nxënësin',
    lendNoMatch: 'Asnjë nxënës me këtë emër.',
    lendNobody: 'Të gjithë nxënësit e kanë tashmë këtë libër.',
    alreadyLent: 'Këtë libër e ka tashmë hua.',
    onShelf: 'Në raft',
    withPupil: (name, d) => `Te ${name} · ${d <= 0 ? 'sot' : d === 1 ? '1 ditë' : d + ' ditë'}`,
    withPupils: (n) => `Te ${n} nxënës`,
    loanSince: (d) => (d <= 0 ? 'e mori sot' : d === 1 ? 'e mori dje' : `prej ${d} ditësh`),
    loanLate: 'po vonon',
    returnRead: 'E lexoi dhe e ktheu',
    returnPlain: 'E ktheu',
    returnOnly: 'E ktheu pa e lexuar',
    lentToast: (title, name) => `«${title}» iu dha hua: ${name}.`,
    returnToast: (title) => `«${title}» u kthye në raft.`,
    returnReadToast: (title) => `«${title}» u kthye në raft dhe u shënua si i lexuar.`,
    loanFilter: (n) => `Te nxënësit (${n})`,
    hasLoan: (titles) => `Ka marrë hua: ${titles}`,
    reportLoan: (title, d) => `Ka marrë hua nga biblioteka e klasës: «${title}» (që më ${d}). Ju lutemi ta kthejë kur ta mbarojë.`,

    // Parent report
    report: 'Raport për prindërit',
    reportAll: 'Raportet për të gjithë klasën',
    reportAllHelp: 'Një faqe për çdo nxënës, gati për mbledhjen me prindërit.',
    reportTitle: 'Raport leximi',
    reportPrint: 'Printo / Ruaj si PDF',
    reportHint: 'Tekstin në kutitë me vija mund ta ndryshoni para printimit.',
    reportDate(iso) {
      const [y, m, d] = String(iso).split('-').map(Number);
      return y && m && d ? `${d} ${this.months[m - 1]} ${y}` : '';
    },
    reportTotal: (n) => (n === 1 ? '1 libër i lexuar' : `${n} libra të lexuar`),
    reportRecent: (n) => (n === 1 ? '1 libër në 30 ditët e fundit' : `${n} libra në 30 ditët e fundit`),
    reportLast: (d) => `Libri i fundit: ${d}`,
    reportBooksH: 'Librat që ka lexuar',
    reportNone: 'Ende asnjë libër i shënuar.',
    reportColTitle: 'Libri',
    reportColAuthor: 'Autori',
    reportColDate: 'Data',
    reportWordsH: 'Disa fjalë për ju',
    reportMsgActive: (n) =>
      `${n} po lexon rregullisht dhe me dëshirë. Bisedoni me të për librat që lexon: çfarë i pëlqeu më shumë dhe cili ishte personazhi i preferuar. Kjo e bën leximin edhe më të bukur!`,
    reportMsgQuiet: (n) =>
      `${n} do të gëzohej shumë me pak kohë leximi në shtëpi. Vetëm 10–15 minuta në ditë, bashkë me ju, bëjnë diferencë të madhe. Një libër i shkurtër që i pëlqen është fillimi më i mirë.`,
    reportMsgNew: (n) =>
      `${n} sapo po fillon udhëtimin e leximit. Një libër i shkurtër me figura, i lexuar bashkë në shtëpi, është hapi i parë më i bukur.`,
    reportIdeasH: 'Ide për të lexuar në shtëpi',
    reportIdeasHelp: 'Libra që klasa ka lexuar së fundmi dhe që ende s’i ka lexuar:',
    reportNoteH: 'Shënim nga mësuesja',
    reportNoteAria: 'Shkruani një shënim për prindërit',
    reportTeacher: 'Mësuesja',
    reportParent: 'Prindi',
    reportEmpty: 'Nuk ka ende nxënës në klasë.',

    // Not built yet
    stubSoon: 'Kjo pamje vjen në hapin e ardhshëm të ndërtimit.',
    backToClass: 'Kthehu te klasa',
  };
})();
