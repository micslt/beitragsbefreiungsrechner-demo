/*
 * Beitragsbefreiungsrechner (Pensionskasse) für gastrosocial.ch
 * Eine Datei, keine Abhängigkeiten, kein Build. Enthält in dieser Reihenfolge:
 *   1. Mehrsprachigkeit (Spracherkennung de/fr/it)
 *   2. Texte Deutsch, Französisch, Italienisch
 *   3. Rechner (Berechnung, Oberfläche, PDF)
 * Der Rechner zeichnet sich in das Element mit id="beitragsrechner".
 * Einziger globaler Name: window.RechnerI18n.
 */

/* ==========================================================================
   1. Mehrsprachigkeit
============================================================================= */
/*
 * Gemeinsame Mehrsprachigkeit der Rechner (Deutsch, Französisch, Italienisch).
 *
 * Spracherkennung, in dieser Reihenfolge:
 *   1. lokale Wahl über setSprache() (nur für Tests)
 *   2. URL-Parameter ?lang=fr (z. B. bei Einbindung per iframe)
 *   3. <html lang="…"> der Seite (gastrosocial.ch setzt de, fr oder it)
 *   4. Pfadpräfix /de/, /fr/, /it/ (URL-Schema von gastrosocial.ch)
 *   5. Deutsch
 *
 * Der Sprachschalter von gastrosocial.ch lädt die Seite unter dem neuen
 * Pfadpräfix neu; der Rechner startet dann automatisch in der neuen Sprache.
 * Ändert sich <html lang> ohne Neuladen, meldet ein MutationObserver den
 * Wechsel an alle mit onChange() registrierten Rechner.
 *
 * Sprachfiles registrieren ihre Texte mit register(rechner, sprache, texte).
 * Fehlt ein Schlüssel in der aktiven Sprache, wird der deutsche Text verwendet.
 */
(function (root) {
  'use strict';

  var SPRACHEN = ['de', 'fr', 'it'];
  var LOCALES = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH' };
  var texte = {};        // texte[rechner][sprache] = { key: wert }
  var listener = [];
  var manuell = null;
  var hatDom = typeof document !== 'undefined' && typeof window !== 'undefined';

  function normalisiere(wert) {
    if (!wert) return null;
    var kurz = String(wert).toLowerCase().slice(0, 2);
    return SPRACHEN.indexOf(kurz) >= 0 ? kurz : null;
  }

  function ausQuery() {
    try {
      return normalisiere(new URLSearchParams(window.location.search).get('lang'));
    } catch (e) { return null; }
  }

  function ausPfad() {
    try {
      var m = window.location.pathname.match(/^\/(de|fr|it)(\/|$)/i);
      return m ? normalisiere(m[1]) : null;
    } catch (e) { return null; }
  }

  function ermittle() {
    if (manuell) return manuell;
    if (!hatDom) return 'de';
    return ausQuery()
      || normalisiere(document.documentElement.getAttribute('lang'))
      || ausPfad()
      || 'de';
  }

  var aktuell = ermittle();

  function pruefeWechsel() {
    var neu = ermittle();
    if (neu === aktuell) return;
    aktuell = neu;
    listener.slice().forEach(function (fn) {
      try { fn(aktuell); } catch (e) { if (root.console) root.console.error(e); }
    });
  }

  function register(rechner, sprache, eintraege) {
    if (!texte[rechner]) texte[rechner] = {};
    texte[rechner][sprache] = eintraege;
  }

  function roh(rechner, key) {
    var r = texte[rechner] || {};
    if (r[aktuell] && r[aktuell][key] !== undefined) return r[aktuell][key];
    if (r.de && r.de[key] !== undefined) return r.de[key];
    return undefined;
  }

  function fuelle(text, params) {
    if (!params || typeof text !== 'string') return text;
    return text.replace(/\{(\w+)\}/g, function (ganz, name) {
      return params[name] !== undefined && params[name] !== null ? String(params[name]) : ganz;
    });
  }

  // Liefert den Text zum Schlüssel; Platzhalter {name} werden aus params
  // ersetzt. Arrays und Objekte werden unverändert zurückgegeben.
  function t(rechner, key, params) {
    var wert = roh(rechner, key);
    if (wert === undefined) return key;
    return fuelle(wert, params);
  }

  // Singular/Plural: nutzt key + '_1' bei n === 1, sonst key + '_n'.
  function tn(rechner, key, n, params) {
    var p = Object.assign({ n: n }, params || {});
    return t(rechner, key + (Number(n) === 1 ? '_1' : '_n'), p);
  }

  function fuer(rechner) {
    return {
      t: function (key, params) { return t(rechner, key, params); },
      tn: function (key, n, params) { return tn(rechner, key, n, params); },
      hat: function (key) { return roh(rechner, key) !== undefined; }
    };
  }

  function setSprache(sprache) {
    var s = normalisiere(sprache);
    if (!s) return;
    manuell = s;
    pruefeWechsel();
  }

  if (hatDom && typeof MutationObserver !== 'undefined') {
    new MutationObserver(pruefeWechsel)
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  var api = {
    SPRACHEN: SPRACHEN,
    register: register,
    t: t,
    tn: tn,
    fuer: fuer,
    fuelle: fuelle,
    sprache: function () { return aktuell; },
    locale: function () { return LOCALES[aktuell] || 'de-CH'; },
    setSprache: setSprache,
    onChange: function (fn) { listener.push(fn); }
  };
  root.RechnerI18n = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================================
   2a. Texte Deutsch
============================================================================= */
/* Sprachfile Beitragsbefreiungsrechner: Deutsch (Referenzsprache).
   Platzhalter in geschweiften Klammern ({von}, {bis}, {n} …) nicht übersetzen.
   Die Keys müssen in allen Sprachfiles identisch sein (siehe tests/i18n.test.js). */
(function (root) {
  var T = {
    // Allgemein
    titel: 'Beitragsbefreiungsrechner (Pensionskasse)',
    steps: ['Start', 'Grundvoraussetzungen', 'Person', 'Arbeitsunfähigkeit', 'Ergebnis'],
    monate_kurz: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    ja: 'Ja',
    nein: 'Nein',
    zurueck: 'Zurück',
    weiter: 'Weiter',
    start: 'Start',
    neu_starten: 'Neu starten',

    // Datumsfelder
    datum_placeholder: 'TT.MM.JJJJ',
    kalender_oeffnen: 'Kalender öffnen',
    datum_eintippen: 'Datum eintippen',
    auf_datum_bereich: 'Bitte geben Sie ein Datum zwischen dem {von} und dem {bis} ein.',
    eintritt_bereich: 'Das Eintrittsdatum muss zwischen dem {von} und dem {bis} liegen.',
    eintritt_vor_geburt: 'Das Eintrittsdatum kann nicht vor dem Geburtsdatum liegen.',

    // Textbausteine gem. Tabellenblatt «Textbausteine» der Workflowbeschreibung
    intro:
      'Der Beitragsbefreiungsrechner der Pensionskasse (BVG) unterstützt Arbeitgeber dabei, ' +
      'einfach und schnell abzuklären, ob für eine versicherte Person aufgrund einer Krankheit ' +
      '(inkl. Schwangerschaft) oder eines Unfalls ein Anspruch auf Beitragsbefreiung bestehen ' +
      'könnte und ab welchem Zeitpunkt dieser allenfalls beginnt.',
    introHinweis:
      'Der Beitragsbefreiungsrechner bietet eine erste Orientierung auf Basis der von Ihnen ' +
      'eingegebenen Daten. Eine verbindliche Prüfung und Entscheidung erfolgt ausschliesslich ' +
      'durch die Fachpersonen der GastroSocial Pensionskasse.',
    f1_nein:
      'Ihr Betrieb ist nicht bei der GastroSocial Pensionskasse angeschlossen. Bitte wenden Sie ' +
      'sich an die Pensionskasse, bei der Ihr Unternehmen aktuell angeschlossen ist.',
    f2_nein:
      'Die betroffene Person war zum Zeitpunkt der Krankheit oder des Unfalls nicht über Ihren ' +
      'Betrieb bei der GastroSocial Pensionskasse versichert.',
    f3_nein:
      'Der Arbeitsausfall dauert voraussichtlich weniger als drei Monate. Eine Beitragsbefreiung ' +
      'ist erst möglich, wenn die Arbeitsunfähigkeit länger als drei Monate dauert. Falls die ' +
      'Arbeitsunfähigkeit doch länger dauert, kann der Anspruch zu einem späteren Zeitpunkt ' +
      'nochmals überprüft werden.',
    f4_ja:
      'Bei bezahltem oder unbezahltem Urlaub während der Arbeitsunfähigkeit ist eine individuelle ' +
      'Prüfung erforderlich. Massgebend ist unter anderem, ob im betreffenden Monat mehr Ferientage ' +
      'als Krankheitstage vorlagen. Trifft dies nicht zu, können Sie die Frage mit «Nein» beantworten.',
    f5_ja:
      'Da eine Invalidenrente bezogen wird, kann dieser Punkt im Beitragsbefreiungsrechner nicht ' +
      'geprüft werden. Es handelt sich um einen Spezialfall. Bitte wenden Sie sich direkt an unsere ' +
      'Fachspezialistinnen und Fachspezialisten.',
    abl02_fix:
      'Aufgrund Ihrer Angaben kann keine Beitragsbefreiung gewährt werden. Die unten aufgeführten ' +
      'Punkte zeigen, welche Voraussetzungen nicht erfüllt sind.',
    abl02_referenzalter:
      'Rentenalter erreicht: Da die versicherte Person das Referenzalter erreicht hat, besteht kein ' +
      'Anspruch auf eine Beitragsbefreiung. Ab dem Referenzalter endet die BVG-Versicherung.',
    abl02_alter18:
      'Person ausserhalb des BVG-Alters: Eine BVG-Versicherung ist nicht möglich, da die ' +
      'Versicherungspflicht frühestens am 1. Januar nach dem 17. Geburtstag beginnt.',
    abl02_grad:
      'Arbeitsunfähigkeitsgrad unter 50 %: Eine Beitragsbefreiung ist nicht möglich, weil der ' +
      'Arbeitsunfähigkeitsgrad weniger als 50 % beträgt. Steigt der Grad später auf 50 % oder mehr ' +
      'und betrifft dieselbe Ursache, kann der Anspruch nochmals geprüft werden.',
    abl02_luecke:
      'Lücken im Zeitraum: Die eingegebenen Zeiträume enthalten Unterbrüche. Die Beitragsbefreiung ' +
      'kann nur berechnet werden, wenn die gemeldeten Perioden der Arbeitsunfähigkeit lückenlos sind.',
    abl02_dauer:
      'Dauer unter drei Monaten: Die Arbeitsunfähigkeit hat weniger als drei Monate ununterbrochen ' +
      'bestanden. Ein Anspruch besteht erst ab drei aufeinanderfolgenden Monaten.',
    auf_max720:
      'Die Beitragsbefreiung ist auf maximal 720 Tage begrenzt. Bitte erfassen Sie einen Zeitraum ' +
      'von maximal 720 Tagen. Zeiträume nach Ablauf der 720 Tage müssen durch ILP separat geprüft werden.',
    auf_vor_eintritt: 'Der Beginn der Arbeitsunfähigkeit kann nicht vor dem Eintrittsdatum liegen.',
    auf_vor_geburt: 'Die Arbeitsunfähigkeit beginnt vor dem Geburtsdatum. Bitte prüfen Sie beide Daten.',
    auf_luecke:
      'Hinweis: Erfassen Sie den gesamten Zeitraum lückenlos. War die versicherte Person ' +
      'zwischenzeitlich vollständig arbeitsfähig, erfassen Sie diesen Zeitraum mit ' +
      '0 % Arbeitsunfähigkeit.',
    s2_lohnprogramm_hinweis:
      'Wenn Ihr Lohnprogramm für die Berechnung des BVG-Abzugs die Lohnarten für Krankheit oder ' +
      'Unfall auf 100 % hochrechnet, werden während den ersten drei Monaten die hochgerechneten ' +
      'Löhne abgerechnet.',
    s2_unterlagen_lead:
      'Damit wir Ihre Einstellungen im Lohnprogramm effizient prüfen können, senden Sie uns bitte ' +
      'die folgenden Unterlagen an <a class="bbr-mail" href="mailto:beitraegepk@gastrosocial.ch">beitraegepk@gastrosocial.ch</a>:',
    s2_unterlagen_items: [
      'Lohnblatt aus dem Lohnprogramm',
      'Arbeitsunfähigkeitszeugnisse oder Taggeldabrechnungen (KTG/UVG) ab dem {datum} (1. Tag der Arbeitsunfähigkeit)'
    ],
    s2_arbeitsvertrag_var:
      'Bitte senden Sie uns den Arbeitsvertrag der versicherten Person zu. Da die ' +
      'Arbeitsunfähigkeit im Eintrittsmonat gemeldet wurde, benötigen wir den Arbeitsvertrag zur ' +
      'Prüfung und Festlegung des massgebenden Lohnes für die Beitragsbefreiung.',
    s2_ergebnis_info_fix:
      'Während der Wartefrist bleibt der volle fixe Monatslohn beitragspflichtig. In Monaten mit ' +
      'Prämienbefreiung ist je nach Befreiungsgrad entweder 50 % oder 100 % des fixen Monatslohns ' +
      'beitragsfrei auszuweisen. Zusätzliche Lohnbestandteile wie zum Beispiel 13. Monatslohn, ' +
      'Bonuszahlungen, Provisionen, Zulagen oder weitere variable Lohnbestandteile müssen separat ' +
      'berücksichtigt und fachlich geprüft werden.',
    s2_ergebnis_info_variabel:
      'Während der Wartefrist bleibt der volle Durchschnittslohn beitragspflichtig. In Monaten mit ' +
      'Prämienbefreiung ist je nach Befreiungsgrad entweder 50 % oder 100 % des Durchschnittslohns ' +
      'beitragsfrei auszuweisen. Der Durchschnittslohn basiert auf den letzten 12 Monaten vor ' +
      'Beginn der Arbeitsunfähigkeit und bleibt während der gesamten Dauer unverändert. ' +
      'Zusätzliche Lohnbestandteile wie zum Beispiel 13. Monatslohn, Bonuszahlungen, Provisionen ' +
      'oder Zulagen dürfen nicht nochmals separat zum Durchschnittslohn addiert werden, da sie ' +
      'bereits über den Durchschnitt der letzten 12 Monate berücksichtigt sind.',
    s2_merkblatt_link:
      'Die Berechnung des Durchschnittslohns ist im Merkblatt ' +
      '<a href="https://gastrosocial.ch/assets/printedmatter/02_Merkbl%C3%A4tter/1003-dt_Arbeitsunfaehigkeit.pdf" ' +
      'target="_blank" rel="noopener">«Arbeitsunfähigkeit durch Krankheit oder Unfall»</a> ' +
      'detailliert erklärt.',
    auf_zwei_ereignisse:
      'Krankheit und Unfall gehören nicht zum gleichen Ereignis. Zwei unterschiedliche Ereignisse ' +
      'können mit diesem Rechner nicht gemeinsam berechnet werden. Bitte erfassen Sie die ' +
      'Ereignisse separat.',
    s2_ergebnis_pdf_optional:
      'Optional können Sie die Zusammenfassung im Rechner als PDF exportieren und diese ebenfalls ' +
      'als Anhang in der E-Mail mitsenden.',
    wartefrist_mehrfach:
      'Die Wartefrist wird nur für Zeiträume angerechnet, in denen der Arbeitsunfähigkeitsgrad ' +
      'mindestens 50 % beträgt. Zeiträume mit einem Arbeitsunfähigkeitsgrad unter 50 % zählen nicht ' +
      'zur Wartefrist und können deshalb zu einer Aufteilung der Wartefrist führen.',
    zukunft_zeitraum:
      'Die zukünftigen Zeiträume basieren auf den aktuell erfassten Angaben zur Arbeitsunfähigkeit. ' +
      'Änderungen des Arbeitsunfähigkeitsgrades können Auswirkungen auf die Beitragsbefreiung haben.',
    s2_unterlagen:
      'Für die korrekte Verbuchung und verbindliche Überprüfung durch unsere ' +
      'Fachspezialistinnen und Fachspezialisten der Altersgutschriften während der ' +
      'Arbeitsunfähigkeit benötigen wir weitere Unterlagen. ' +
      '<strong>Bitte legen Sie der nächsten Lohnmeldung sämtliche Arztzeugnisse oder ' +
      'Taggeldabrechnungen (KTG/UVG) ab dem {datum} (1. Tag der Arbeitsunfähigkeit) bei oder ' +
      'senden Sie diese per E-Mail an <a class="bbr-mail" href="mailto:ilp@gastrosocial.ch">ilp@gastrosocial.ch</a>.</strong>',

    // Schritt 2: Grundvoraussetzungen
    grund_titel: 'Grundvoraussetzungen',
    f1_frage: 'Ist Ihr Betrieb bei der GastroSocial Pensionskasse angeschlossen?',
    f2_frage: 'War die betroffene Person während der Krankheit (inkl. Schwangerschaft) oder des Unfalls über Ihr Unternehmen bei der GastroSocial Pensionskasse versichert?',
    f3_frage: 'Fällt oder fiel die betroffene Person wegen dieser Krankheit (inkl. Schwangerschaft) oder diesem Unfall voraussichtlich oder tatsächlich länger als drei Monate aus?',
    f4_frage: 'Hat die betroffene Person während der Arbeitsunfähigkeit bezahlten oder unbezahlten Urlaub bezogen?',
    f5_frage: 'Bezieht die betroffene Person eine Invalidenrente?',
    lohnprogramm_frage: 'Verwendet Ihr Betrieb ein Lohnprogramm für die Lohnmeldungen an die GastroSocial Pensionskasse?',
    grund_alle_text: 'Sind alle fünf Grundvoraussetzungen erfüllt? Dann können Sie die einzelnen Fragen überspringen.',
    grund_alle_button: 'Ja, alle Grundvoraussetzungen treffen zu',
    lohnprogramm_tip_titel: 'Was bedeutet das?',
    lohnprogramm_tip: [
      'Wählen Sie «Ja», wenn Sie die Löhne mit einem Lohnprogramm (z. B. Mirus, Abacus, ' +
        'Sage, Bexio oder einem anderen Lohnsystem) erfassen und via File an GastroSocial übermitteln.',
      'Wählen Sie «Nein», wenn Sie kein Lohnprogramm verwenden und die Löhne über das ' +
        'Connect-Kundenportal eingeben oder mit einer manuellen Lohnliste melden.'
    ],

    // Schritt 3: Person
    person_titel: 'Angaben zur betroffenen Person',
    geburtsdatum: 'Geburtsdatum',
    geschlecht: 'Geschlecht',
    weiblich: 'weiblich',
    maennlich: 'männlich',
    geburtsdatum_ungueltig: 'Ungültiges Geburtsdatum: Bitte geben Sie ein gültiges Datum im Format TT.MM.JJJJ (zwischen dem 01.01.1940 und heute) ein.',
    lohnart_frage: 'Fixer oder variabler Lohn?',
    lohnart_fix: 'Fixer Monatslohn',
    lohnart_variabel: 'Variabler Lohn (Durchschnittslohn)',
    eintritt12_frage: 'Ist die versicherte Person innerhalb der letzten 12 Monate eingetreten?',
    eintrittsdatum_label: 'Eintrittsdatum der versicherten Person',
    ahv_label: 'AHV-Nr. / Referenz',
    ahv_optional: '(optional, erscheint auf dem PDF)',
    datenschutz_html:
      'Die AHV-Nummer dient nur als Referenz auf dem PDF. Hinweise zur Bearbeitung Ihrer Daten finden Sie in der ' +
      '<a href="https://gastrosocial.ch/de/ueber-uns/governance#datenschutzerklaerung" target="_blank" rel="noopener">Datenschutzerklärung der GastroSocial</a>.',

    // Schritt 4: Arbeitsunfähigkeit
    auf_titel: 'Arbeitsunfähigkeit',
    auf_lead:
      'Erfassen Sie eine neue Zeile, wenn sich der Grad der Arbeitsunfähigkeit ändert. Verwenden ' +
      'Sie den auf dem Arztzeugnis bzw. der Taggeldabrechnung (KTG/UVG) aufgeführten Grad. Die ' +
      'Arbeitsunfähigkeit muss sich auf dieselbe Ursache beziehen.',
    art_krankheit: 'Krankheit',
    art_schwangerschaft: 'Schwangerschaft',
    art_unfall: 'Unfall',
    grund_label: 'Grund',
    grund_waehlen: 'Grund auswählen',
    von: 'Von',
    bis: 'Bis',
    baw: 'bis auf weiteres',
    bis_auf_weiteres: 'bis auf Weiteres',
    tage: 'Tage',
    offen: 'offen',
    auf_grad_label: 'Arbeitsunfähigkeit (in&nbsp;%)',
    zeile_loeschen: 'Zeile löschen',
    zeile_hinzufuegen: 'Zeile hinzufügen',
    zeile_unvollstaendig: 'Bitte füllen Sie zuerst die aktuelle Zeile vollständig aus.',
    anspruch_pruefen: 'Anspruch prüfen',
    ueberschneidung: 'Dieser Zeitraum überschneidet sich mit Zeile {n}. Bitte passen Sie die Daten an.',
    mehrere_gruende:
      'Sie haben mehrere Gründe für die Arbeitsunfähigkeit erfasst ({gruende}). ' +
      'Für die Berechnung der Beitragsbefreiung können je nach Sachverhalt unterschiedliche ' +
      'Regelungen gelten. Da es sich möglicherweise um einen Spezialfall handelt, empfehlen wir ' +
      'Ihnen, die Unterlagen zur verbindlichen Prüfung bei der GastroSocial Pensionskasse ' +
      '(<a class="bbr-mail" href="mailto:ilp@gastrosocial.ch">ilp@gastrosocial.ch</a>) einzureichen.',
    ereignis_frage: 'Gehören Krankheit und Unfall zum gleichen Ereignis?',
    schwangerschaft_hinweis:
      'Bei einer Schwangerschaft entspricht das «Bis»-Datum in der Regel dem Geburtstermin – ab der Geburt ' +
      'besteht wegen der Mutterschaft kein Anspruch auf Beitragsbefreiung mehr. Das «Bis»-Datum ' +
      'kann auch vor der Geburt liegen; das späteste mögliche Datum ist jedoch der Geburtstermin.',

    // Ergebnis: Hauptaussage
    verdict_keine_main: 'Keine Beitragsbefreiung',
    verdict_keine_sub:
      'Im berechneten Zeitraum erreicht der Arbeitsunfähigkeitsgrad in keinem Monat 50 %. ' +
      'Eine Beitragsbefreiung ist deshalb nicht möglich.',
    verdict_ab: 'Ab dem {von}',
    verdict_vom_bis: 'Vom {von} bis {bis}',
    verdict_dauer_offen: ', solange die Arbeitsunfähigkeit im erfassten Umfang andauert (höchstens 720 Tage ab Beginn der Arbeitsunfähigkeit)',
    verdict_unterbruch_main: 'Beitragsbefreiung mit Unterbrüchen',
    verdict_unterbruch_sub: 'Erstmalig beitragsbefreit ab dem {von}. Keine Befreiung besteht im Zeitraum {liste}. ',
    verdict_unterbruch_wechselnd: 'Zudem wechselt der beitragsbefreite Lohnanteil zwischen 50 % und 100 %.',
    verdict_unterbruch_satz: 'Der beitragsbefreite Lohnanteil beträgt jeweils {satz} %.',
    verdict_wechselnd_main: 'Beitragsbefreiung mit wechselndem Lohnanteil',
    anteil_wechselnd: 'zwischen 50 % und 100 %',
    anteil_fix: 'zu {satz} %',
    verdict_nachlauf_sub:
      '{zeitraum} ist der Lohn {anteil} beitragsbefreit. Ab dem {von} besteht ' +
      'keine Beitragsbefreiung mehr (0 %). Weshalb die Beitragsbefreiung erlischt, sehen Sie in ' +
      'den Details und in den Hinweisen.',
    verdict_wechselnd_sub:
      '{zeitraum} ist der Lohn ohne Unterbruch beitragsbefreit{dauer}. Der befreite Anteil ' +
      'wechselt je nach Grad der Arbeitsunfähigkeit zwischen 50 % und 100 %.',
    verdict_voll_main: 'Vollständige Beitragsbefreiung (100&nbsp;%)',
    verdict_voll_sub: '{zeitraum} ist der Lohn vollständig von den Beiträgen befreit{dauer}.',
    verdict_teil_main: 'Teilweise Beitragsbefreiung (50&nbsp;%)',
    verdict_teil_sub: '{zeitraum} ist die Hälfte des Lohns von den Beiträgen befreit{dauer}.',
    grund_nicht_erfuellt: 'Da die Grundvoraussetzungen nicht erfüllt sind, kann keine Überprüfung einer Beitragsbefreiung vorgenommen werden.',
    verdict_fachteam_main: 'Individuelle Prüfung durch Fachteam',
    verdict_fachteam_sub: 'Da es sich in Ihrem Fall um einen Spezialfall handelt, ist eine verbindliche Prüfung durch unser Fachteam erforderlich.',

    // Ergebnis: Blöcke
    aktionen_titel: 'Weitere Aktionen',
    aktion_pdf_titel: 'Zusammenfassung',
    aktion_pdf_text: 'Ihr berechnetes Ergebnis im Überblick.',
    aktion_merkblatt_titel: 'Merkblatt «Arbeitsunfähigkeit durch Krankheit oder Unfall»',
    aktion_merkblatt_text: 'Wichtige Informationen und Hinweise.',
    aktion_merkblatt_button: 'Merkblatt öffnen',
    merkblatt_url: 'https://gastrosocial.ch/assets/printedmatter/02_Merkbl%C3%A4tter/1003-dt_Arbeitsunfaehigkeit.pdf',
    aktion_miru_titel: 'Noch kein Lohnprogramm?',
    aktion_miru_text: 'Entdecken Sie miruSocial, das Lohnprogramm von GastroSocial.',
    aktion_miru_button: 'miruSocial entdecken',
    mirusocial_url: 'https://gastrosocial.ch/de/arbeitgeber/arbeitshilfen/lohnprogramm-mirusocial',
    pdf_herunterladen: 'PDF herunterladen',
    fragen_titel: 'Fragen zum Ergebnis?',
    fragen_text: 'Unsere Fachspezialistinnen und Fachspezialisten helfen Ihnen gerne weiter.',
    unterlagen_titel: 'Benötigte Unterlagen',
    hinweise_titel: 'Wichtige Hinweise',
    hinweis_lohnprogramm_titel: 'Hinweise zum Lohnprogramm',
    deklaration_titel: 'Deklaration des meldepflichtigen Lohns',

    // Ergebnis: Tabellen
    beginn_titel: 'Beginn der Beitragsbefreiung',
    wartefrist: 'Wartefrist',
    erstmalig_ab: 'Erstmalig beitragsbefreit ab',
    befreit_ab: 'Beitragsbefreit ab',
    lohnanteil_zeitraum_titel: 'Beitragsbefreiter Lohnanteil nach Zeitraum',
    rentenalter_hinweis:
      'Ab dem {datum} erlischt der Anspruch auf die Beitragsbefreiung aufgrund des ' +
      'Erreichens des ordentlichen Rentenalters. In dieser Konstellation empfehlen wir eine ' +
      'verbindliche Überprüfung durch das Fachteam unter ilp@gastrosocial.ch.',
    meldepflichtiger_lohn: 'Meldepflichtiger Lohn',
    lohnprogramm_label: 'Lohnprogramm',
    lohnart_label: 'Lohnart',
    monatsdetails_zeigen: 'Monatsdetails anzeigen',
    monatsdetails_ausblenden: 'Monatsdetails ausblenden',
    th_monat: 'Monat',
    th_beitragsbefreiung: 'Beitragsbefreiung',
    th_befreiung_kurz: 'Befreiung',
    th_lohndeklaration: 'Lohndeklaration',
    th_deklaration_kurz: 'Deklaration',
    monat_ab: 'ab {monat}',
    ab_datum: 'ab {datum}',
    befreiung_satz: '{satz}% Befreiung',
    referenzalter_erreicht: 'Referenzalter erreicht',
    individuell_abklaeren: 'Individuell abklären',
    abklaeren_kurz: 'Abklären',
    bis_beendigung: '(bis Beendigung der Arbeitsunfähigkeit)',

    // Lohndeklaration je Monat (fix = fixer Monatslohn, var = Durchschnittslohn)
    dekl_null: '0 CHF deklarieren',
    dekl_halb_fix: '1/2 Lohn deklarieren',
    dekl_halb_var: '1/2 Durchschnittslohn deklarieren',
    dekl_voll_fix: 'vollen Lohn deklarieren',
    dekl_voll_var: 'vollen Durchschnittslohn deklarieren',
    dekl_eingefroren_fix: 'vollen Lohn deklarieren (eingefrorener Durchschnittslohn)',
    dekl_eingefroren_var: 'vollen Durchschnittslohn deklarieren (eingefroren)',
    dekl_kurz_null: 'CHF 0',
    dekl_kurz_halb_fix: '1/2 Lohn',
    dekl_kurz_halb_var: '1/2 Durchschnittslohn',
    dekl_kurz_voll_fix: 'Voller Lohn',
    dekl_kurz_voll_var: 'Voller Durchschnittslohn',
    dekl_kurz_eingefroren_fix: 'Voller Lohn (eingefroren)',
    dekl_kurz_eingefroren_var: 'Voller Durchschnittslohn (eingefroren)',

    // Hinweis-Sektionen
    zuordnung_titel: 'Zuordnung Arbeitsunfähigkeitsgrad',
    th_grad: 'Grad der Arbeitsunfähigkeit',
    th_lohnanteil: 'Beitragsbefreiter Lohnanteil',
    wartefrist_aufteilung_titel: 'Aufteilung der Wartefrist',
    zukunft_titel: 'Zukünftige Zeiträume',
    ende_befreiung_titel: 'Ende der Beitragsbefreiung',
    ende_befreiung_text: 'Ab dem {von} liegt der Grad der Arbeitsunfähigkeit unter 50 %. Damit besteht kein Anspruch auf Beitragsbefreiung mehr und der beitragsbefreite Lohnanteil beträgt 0 % (siehe Zuordnung Arbeitsunfähigkeitsgrad).',
    max_dauer_titel: 'Maximale Dauer',
    max_dauer_text: 'Die Beitragsbefreiung ist auf höchstens 720 Tage ab dem Ereignisdatum ({ereignis}) begrenzt und endet daher spätestens am {ende}.',
    mutterschaft_titel: 'Mutterschaft',
    mutterschaft_text: 'Ab der Geburt ({datum}) besteht wegen der Mutterschaft kein Anspruch auf Beitragsbefreiung mehr.',
    mutterschaft_monatsregel: ' Da die Geburt zwischen dem 1. und 15. des Monats liegt, gilt der ganze Monat als nicht mehr beitragsbefreit; die Beiträge sind ab dem 1. dieses Monats wieder geschuldet.',
    ende_auf_titel: 'Ende der Arbeitsunfähigkeit',
    ende_auf_text: 'Die Arbeitsunfähigkeit endet zwischen dem 1. und 15. des Monats. Damit gilt der ganze Monat als arbeitsfähig und die Beiträge sind ab dem 1. dieses Monats wieder geschuldet.',

    // PDF
    pdf_h1: 'Ergebnis Beitragsbefreiungsrechner',
    pdf_dateiname: 'Ergebnis Beitragsbefreiungsrechner',
    pdf_untertitel_voll: 'Zusammenfassung – Beitragsbefreiung und meldepflichtiger Lohn',
    pdf_untertitel: 'Zusammenfassung – Beitragsbefreiung',
    pdf_erstellt: 'Erstellt am {datum}',
    pdf_seite: 'Seite',
    pdf_seite_von: 'von',
    pdf_footer: 'Unverbindliche Orientierung – massgebend ist die Prüfung durch die GastroSocial Pensionskasse.',
    pdf_angaben_titel: 'Erfasste Angaben',
    pdf_referenz: 'Referenz / AHV-Nr.',
    pdf_th_auf: 'AUF&nbsp;%',
    pdf_ergebnis_titel: 'Ergebnis der Beitragsbefreiung',
    pdf_lohnanteil_titel: 'Beitragsbefreiter Lohnanteil je Zeitraum',
    pdf_th_zeitraum: 'Zeitraum',
    pdf_th_lohnanteil: 'Befreiter Lohnanteil',
    pdf_lohn_titel: 'Meldepflichtiger Lohn je Zeitraum',
    pdf_keine_lohnberechnung: 'Es wurde keine Lohnberechnung durchgeführt.',
    popup_hinweis: 'Bitte erlauben Sie Pop-ups, um die Zusammenfassung zu erstellen.',

    // Umschalter (nur zum Testen)

    // Fehlermeldungen
    err_alle_fragen: 'Bitte beantworten Sie alle Fragen.',
    err_lohnprogramm: 'Bitte beantworten Sie die Frage zum Lohnprogramm.',
    err_geburtsdatum: 'Bitte Geburtsdatum angeben.',
    err_geschlecht: 'Bitte Geschlecht auswählen.',
    err_lohnart: 'Bitte die Lohnart auswählen.',
    err_eintritt12: 'Bitte angeben, ob die Person innerhalb der letzten 12 Monate eingetreten ist.',
    eintritt_ungueltig: 'Das Eintrittsdatum ist ungültig. Bitte ein gültiges Datum (TT.MM.JJJJ) eingeben.',
    err_eintrittsdatum: 'Bitte ein gültiges Eintrittsdatum angeben.',
    err_ereignis_frage: 'Bitte geben Sie an, ob Krankheit und Unfall zum gleichen Ereignis gehören.',
    zeile_prefix: 'Zeile {n}: ',
    val_grund: 'Bitte einen Grund auswählen.',
    val_von_ungueltig: 'Das «Von»-Datum ist ungültig. Bitte ein gültiges Datum (TT.MM.JJJJ) eingeben.',
    val_von_fehlt: 'Bitte ein «Von»-Datum angeben (unvollständige Periode).',
    val_bis_ungueltig: 'Das «Bis»-Datum ist ungültig. Bitte ein gültiges Datum (TT.MM.JJJJ) eingeben.',
    val_bis_fehlt: 'Bitte ein «Bis»-Datum angeben oder «bis auf weiteres» wählen.',
    val_bis_vor_von: 'Das «Bis»-Datum darf nicht vor dem «Von»-Datum liegen.',
    val_grad: 'Bitte einen AUF-Grad zwischen 0 und 100 % angeben.'
  };
  if (root.RechnerI18n) root.RechnerI18n.register('beitragsrechner', 'de', T);
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================================
   2b. Texte Französisch
============================================================================= */
/* Sprachfile Beitragsbefreiungsrechner: Französisch.
   Platzhalter in geschweiften Klammern ({von}, {bis}, {n} …) nicht übersetzen. */
(function (root) {
  var T = {
    // Allgemein
    titel: 'Calculateur de libération des cotisations (caisse de pension)',
    steps: ['Début', 'Conditions de base', 'Personne', 'Incapacité de travail', 'Résultat'],
    monate_kurz: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    ja: 'Oui',
    nein: 'Non',
    zurueck: 'Retour',
    weiter: 'Continuer',
    start: 'Commencer',
    neu_starten: 'Recommencer',

    // Datumsfelder
    datum_placeholder: 'JJ.MM.AAAA',
    kalender_oeffnen: 'Ouvrir le calendrier',
    datum_eintippen: 'Saisir la date',
    auf_datum_bereich: 'Veuillez saisir une date comprise entre le {von} et le {bis}.',
    eintritt_bereich: 'La date d’entrée doit être comprise entre le {von} et le {bis}.',
    eintritt_vor_geburt: 'La date d’entrée ne peut pas être antérieure à la date de naissance.',

    // Textbausteine
    intro:
      'Le calculateur de libération des cotisations de la caisse de pension (LPP) aide les employeurs ' +
      'à déterminer simplement et rapidement si une personne assurée pourrait avoir droit à une ' +
      'libération des cotisations en raison d’une maladie (y compris grossesse) ou d’un accident, ' +
      'et à partir de quel moment ce droit débuterait le cas échéant.',
    introHinweis:
      'Le calculateur de libération des cotisations fournit une première orientation sur la base des ' +
      'données que vous avez saisies. L’examen et la décision ayant force obligatoire relèvent ' +
      'exclusivement des spécialistes de la Caisse de pension GastroSocial.',
    f1_nein:
      'Votre établissement n’est pas affilié à la Caisse de pension GastroSocial. Veuillez vous ' +
      'adresser à la caisse de pension à laquelle votre entreprise est actuellement affiliée.',
    f2_nein:
      'Au moment de la maladie ou de l’accident, la personne concernée n’était pas assurée auprès ' +
      'de la Caisse de pension GastroSocial par l’intermédiaire de votre établissement.',
    f3_nein:
      'L’arrêt de travail durera vraisemblablement moins de trois mois. Une libération des cotisations ' +
      'n’est possible que si l’incapacité de travail dure plus de trois mois. Si l’incapacité de ' +
      'travail se prolonge malgré tout, le droit pourra être réexaminé ultérieurement.',
    f4_ja:
      'En cas de congé payé ou non payé pendant l’incapacité de travail, un examen individuel est ' +
      'nécessaire. Est notamment déterminant le fait que le mois concerné compte plus de jours de ' +
      'vacances que de jours de maladie. Si tel n’est pas le cas, vous pouvez répondre « Non » à la question.',
    f5_ja:
      'Comme une rente d’invalidité est perçue, ce point ne peut pas être examiné dans le calculateur ' +
      'de libération des cotisations. Il s’agit d’un cas particulier. Veuillez vous adresser ' +
      'directement à nos spécialistes.',
    abl02_fix:
      'Sur la base de vos indications, aucune libération des cotisations ne peut être accordée. Les ' +
      'points ci-dessous indiquent les conditions qui ne sont pas remplies.',
    abl02_referenzalter:
      'Âge de la retraite atteint : la personne assurée ayant atteint l’âge de référence, il n’existe ' +
      'aucun droit à une libération des cotisations. L’assurance LPP prend fin à l’âge de référence.',
    abl02_alter18:
      'Personne en dehors de l’âge LPP : une assurance LPP n’est pas possible, car l’obligation ' +
      'de s’assurer débute au plus tôt le 1er janvier qui suit le 17e anniversaire.',
    abl02_grad:
      'Degré d’incapacité de travail inférieur à 50 % : une libération des cotisations n’est pas ' +
      'possible, car le degré d’incapacité de travail est inférieur à 50 %. Si le degré passe ' +
      'ultérieurement à 50 % ou plus pour la même cause, le droit pourra être réexaminé.',
    abl02_luecke:
      'Lacunes dans la période : les périodes saisies comportent des interruptions. La libération des ' +
      'cotisations ne peut être calculée que si les périodes d’incapacité de travail annoncées sont ' +
      'sans interruption.',
    abl02_dauer:
      'Durée inférieure à trois mois : l’incapacité de travail a duré moins de trois mois sans ' +
      'interruption. Le droit n’existe qu’à partir de trois mois consécutifs.',
    auf_max720:
      'La libération des cotisations est limitée à 720 jours au maximum. Veuillez saisir une période ' +
      'de 720 jours au maximum. Les périodes postérieures aux 720 jours doivent être examinées ' +
      'séparément par l’ILP.',
    auf_vor_eintritt: 'Le début de l’incapacité de travail ne peut pas être antérieur à la date d’entrée.',
    auf_vor_geburt: 'L’incapacité de travail commence avant la date de naissance. Veuillez vérifier les deux dates.',
    auf_luecke:
      'Remarque : saisissez l’ensemble de la période sans interruption. Si la personne assurée a été ' +
      'entre-temps pleinement apte au travail, saisissez cette période avec une incapacité de ' +
      'travail de 0 %.',
    s2_lohnprogramm_hinweis:
      'Si, pour le calcul de la déduction LPP, votre logiciel de salaires extrapole à 100 % les genres ' +
      'de salaire pour maladie ou accident, les salaires extrapolés sont décomptés pendant les ' +
      'trois premiers mois.',
    s2_unterlagen_lead:
      'Afin que nous puissions vérifier efficacement vos paramètres dans le logiciel de salaires, ' +
      'veuillez nous envoyer les documents suivants à <a class="bbr-mail" href="mailto:beitraegepk@gastrosocial.ch">beitraegepk@gastrosocial.ch</a> :',
    s2_unterlagen_items: [
      'Fiche de salaire issue du logiciel de salaires',
      'Certificats d’incapacité de travail ou décomptes d’indemnités journalières (IJM/LAA) à partir du {datum} (1er jour de l’incapacité de travail)'
    ],
    s2_arbeitsvertrag_var:
      'Veuillez nous faire parvenir le contrat de travail de la personne assurée. L’incapacité de ' +
      'travail ayant été annoncée durant le mois d’entrée, nous avons besoin du contrat de travail ' +
      'pour examiner et fixer le salaire déterminant pour la libération des cotisations.',
    s2_ergebnis_info_fix:
      'Pendant le délai d’attente, l’intégralité du salaire mensuel fixe reste soumise à cotisations. ' +
      'Durant les mois avec libération des cotisations, 50 % ou 100 % du salaire mensuel fixe sont à ' +
      'déclarer comme exonérés de cotisations, selon le degré de libération. Les éléments de salaire ' +
      'supplémentaires, tels que le 13e salaire, les bonus, les commissions, les allocations ou ' +
      'd’autres éléments de salaire variables, doivent être pris en compte séparément et faire ' +
      'l’objet d’un examen spécialisé.',
    s2_ergebnis_info_variabel:
      'Pendant le délai d’attente, l’intégralité du salaire moyen reste soumise à cotisations. ' +
      'Durant les mois avec libération des cotisations, 50 % ou 100 % du salaire moyen sont à ' +
      'déclarer comme exonérés de cotisations, selon le degré de libération. Le salaire moyen se ' +
      'fonde sur les 12 derniers mois précédant le début de l’incapacité de travail et reste ' +
      'inchangé pendant toute la durée. Les éléments de salaire supplémentaires, tels que le ' +
      '13e salaire, les bonus, les commissions ou les allocations, ne doivent pas être ajoutés une ' +
      'nouvelle fois au salaire moyen, car ils sont déjà pris en compte dans la moyenne des ' +
      '12 derniers mois.',
    s2_merkblatt_link:
      'Le calcul du salaire moyen est expliqué en détail dans l’aide-mémoire ' +
      '<a href="https://gastrosocial.ch/assets/printedmatter/02_Merkbl%C3%A4tter/1003-fr_Arbeitsunfaehigkeit.pdf" ' +
      'target="_blank" rel="noopener">« Incapacité de travail pour cause de maladie ou d’accident »</a>.',
    auf_zwei_ereignisse:
      'La maladie et l’accident ne relèvent pas du même événement. Deux événements différents ne ' +
      'peuvent pas être calculés ensemble avec ce calculateur. Veuillez saisir les événements ' +
      'séparément.',
    s2_ergebnis_pdf_optional:
      'Vous pouvez également exporter le récapitulatif du calculateur au format PDF et le joindre ' +
      'à votre e-mail.',
    wartefrist_mehrfach:
      'Le délai d’attente n’est imputé que pour les périodes durant lesquelles le degré d’incapacité ' +
      'de travail est d’au moins 50 %. Les périodes avec un degré d’incapacité de travail inférieur ' +
      'à 50 % ne comptent pas dans le délai d’attente et peuvent donc entraîner un fractionnement ' +
      'de celui-ci.',
    zukunft_zeitraum:
      'Les périodes futures reposent sur les indications actuellement saisies concernant ' +
      'l’incapacité de travail. Toute modification du degré d’incapacité de travail peut avoir une ' +
      'incidence sur la libération des cotisations.',
    s2_unterlagen:
      'Pour la comptabilisation correcte des bonifications de vieillesse pendant l’incapacité de ' +
      'travail et pour un examen ayant force obligatoire par nos spécialistes, nous avons besoin ' +
      'de documents supplémentaires. ' +
      '<strong>Veuillez joindre à la prochaine déclaration de salaires tous les certificats médicaux ou ' +
      'décomptes d’indemnités journalières (IJM/LAA) à partir du {datum} (1er jour de l’incapacité ' +
      'de travail), ou les envoyer par e-mail à <a class="bbr-mail" href="mailto:ilp@gastrosocial.ch">ilp@gastrosocial.ch</a>.</strong>',

    // Schritt 2: Grundvoraussetzungen
    grund_titel: 'Conditions de base',
    f1_frage: 'Votre établissement est-il affilié à la Caisse de pension GastroSocial ?',
    f2_frage: 'Pendant la maladie (y compris grossesse) ou l’accident, la personne concernée était-elle assurée auprès de la Caisse de pension GastroSocial par l’intermédiaire de votre entreprise ?',
    f3_frage: 'La personne concernée est-elle ou a-t-elle été absente, vraisemblablement ou effectivement, pendant plus de trois mois en raison de cette maladie (y compris grossesse) ou de cet accident ?',
    f4_frage: 'La personne concernée a-t-elle pris un congé payé ou non payé pendant l’incapacité de travail ?',
    f5_frage: 'La personne concernée perçoit-elle une rente d’invalidité ?',
    lohnprogramm_frage: 'Votre établissement utilise-t-il un logiciel de salaires pour les déclarations de salaires à la Caisse de pension GastroSocial ?',
    grund_alle_text: 'Les cinq conditions de base sont-elles toutes remplies ? Vous pouvez alors passer les différentes questions.',
    grund_alle_button: 'Oui, toutes les conditions de base sont remplies',
    lohnprogramm_tip_titel: 'Qu’est-ce que cela signifie ?',
    lohnprogramm_tip: [
      'Choisissez « Oui » si vous saisissez les salaires au moyen d’un logiciel de salaires (p. ex. Mirus, Abacus, ' +
        'Sage, Bexio ou un autre système salarial) et les transmettez à GastroSocial par fichier.',
      'Choisissez « Non » si vous n’utilisez pas de logiciel de salaires et saisissez les salaires dans le ' +
        'portail clients Connect ou les annoncez au moyen d’une liste de salaires manuelle.'
    ],

    // Schritt 3: Person
    person_titel: 'Indications sur la personne concernée',
    geburtsdatum: 'Date de naissance',
    geschlecht: 'Sexe',
    weiblich: 'féminin',
    maennlich: 'masculin',
    geburtsdatum_ungueltig: 'Date de naissance non valable : veuillez saisir une date valable au format JJ.MM.AAAA (entre le 01.01.1940 et aujourd’hui).',
    lohnart_frage: 'Salaire fixe ou variable ?',
    lohnart_fix: 'Salaire mensuel fixe',
    lohnart_variabel: 'Salaire variable (salaire moyen)',
    eintritt12_frage: 'La personne assurée est-elle entrée en service au cours des 12 derniers mois ?',
    eintrittsdatum_label: 'Date d’entrée de la personne assurée',
    ahv_label: 'N° AVS / référence',
    ahv_optional: '(facultatif, figure sur le PDF)',
    datenschutz_html:
      'Le numéro AVS sert uniquement de référence sur le PDF. Vous trouverez des informations sur le traitement de vos données dans la ' +
      '<a href="https://gastrosocial.ch/fr/qui-sommes-nous/governance#datenschutzerklaerung" target="_blank" rel="noopener">déclaration de protection des données de GastroSocial</a>.',

    // Schritt 4: Arbeitsunfähigkeit
    auf_titel: 'Incapacité de travail',
    auf_lead:
      'Saisissez une nouvelle ligne lorsque le degré d’incapacité de travail change. Utilisez le ' +
      'degré indiqué sur le certificat médical ou sur le décompte d’indemnités journalières (IJM/LAA). ' +
      'L’incapacité de travail doit se rapporter à la même cause.',
    art_krankheit: 'Maladie',
    art_schwangerschaft: 'Grossesse',
    art_unfall: 'Accident',
    grund_label: 'Motif',
    grund_waehlen: 'Choisir le motif',
    von: 'Du',
    bis: 'Au',
    baw: 'jusqu’à nouvel avis',
    bis_auf_weiteres: 'jusqu’à nouvel avis',
    tage: 'Jours',
    offen: 'ouvert',
    auf_grad_label: 'Incapacité de travail (en&nbsp;%)',
    zeile_loeschen: 'Supprimer la ligne',
    zeile_hinzufuegen: 'Ajouter une ligne',
    zeile_unvollstaendig: 'Veuillez d’abord remplir entièrement la ligne actuelle.',
    anspruch_pruefen: 'Vérifier le droit',
    ueberschneidung: 'Cette période chevauche la ligne {n}. Veuillez adapter les dates.',
    mehrere_gruende:
      'Vous avez saisi plusieurs motifs d’incapacité de travail ({gruende}). ' +
      'Selon la situation, des règles différentes peuvent s’appliquer au calcul de la libération des ' +
      'cotisations. Comme il peut s’agir d’un cas particulier, nous vous recommandons de remettre ' +
      'les documents à la Caisse de pension GastroSocial (<a class="bbr-mail" href="mailto:ilp@gastrosocial.ch">ilp@gastrosocial.ch</a>) ' +
      'pour un examen ayant force obligatoire.',
    ereignis_frage: 'La maladie et l’accident relèvent-ils du même événement ?',
    schwangerschaft_hinweis:
      'En cas de grossesse, la date « Au » correspond en règle générale à la date de l’accouchement : dès la naissance, ' +
      'il n’existe plus de droit à la libération des cotisations en raison de la maternité. La date « Au » ' +
      'peut aussi être antérieure à la naissance ; la date la plus tardive possible est toutefois celle de l’accouchement.',

    // Ergebnis: Hauptaussage
    verdict_keine_main: 'Pas de libération des cotisations',
    verdict_keine_sub:
      'Durant la période calculée, le degré d’incapacité de travail n’atteint 50 % au cours d’aucun mois. ' +
      'Une libération des cotisations n’est donc pas possible.',
    verdict_ab: 'À partir du {von}',
    verdict_vom_bis: 'Du {von} au {bis}',
    verdict_dauer_offen: ', tant que l’incapacité de travail perdure dans la mesure saisie (au maximum 720 jours à compter du début de l’incapacité de travail)',
    verdict_unterbruch_main: 'Libération des cotisations avec interruptions',
    verdict_unterbruch_sub: 'Libération des cotisations pour la première fois à partir du {von}. Aucune libération durant la période {liste}. ',
    verdict_unterbruch_wechselnd: 'En outre, la part de salaire libérée des cotisations varie entre 50 % et 100 %.',
    verdict_unterbruch_satz: 'La part de salaire libérée des cotisations s’élève à chaque fois à {satz} %.',
    verdict_wechselnd_main: 'Libération des cotisations avec part de salaire variable',
    anteil_wechselnd: 'entre 50 % et 100 %',
    anteil_fix: 'à {satz} %',
    verdict_nachlauf_sub:
      '{zeitraum}, le salaire est libéré des cotisations {anteil}. À partir du {von}, il n’existe ' +
      'plus de libération des cotisations (0 %). Les détails et les remarques indiquent pourquoi ' +
      'la libération des cotisations s’éteint.',
    verdict_wechselnd_sub:
      '{zeitraum}, le salaire est libéré des cotisations sans interruption{dauer}. La part libérée ' +
      'varie entre 50 % et 100 % selon le degré d’incapacité de travail.',
    verdict_voll_main: 'Libération complète des cotisations (100&nbsp;%)',
    verdict_voll_sub: '{zeitraum}, le salaire est entièrement libéré des cotisations{dauer}.',
    verdict_teil_main: 'Libération partielle des cotisations (50&nbsp;%)',
    verdict_teil_sub: '{zeitraum}, la moitié du salaire est libérée des cotisations{dauer}.',
    grund_nicht_erfuellt: 'Les conditions de base n’étant pas remplies, l’examen d’une libération des cotisations ne peut pas être effectué.',
    verdict_fachteam_main: 'Examen individuel par notre équipe spécialisée',
    verdict_fachteam_sub: 'Votre situation étant un cas particulier, un examen ayant force obligatoire par notre équipe spécialisée est nécessaire.',

    // Ergebnis: Blöcke
    aktionen_titel: 'Autres actions',
    aktion_pdf_titel: 'Récapitulatif',
    aktion_pdf_text: 'Votre résultat calculé en un coup d’œil.',
    aktion_merkblatt_titel: 'Aide-mémoire « Incapacité de travail pour cause de maladie ou d’accident »',
    aktion_merkblatt_text: 'Informations et remarques importantes.',
    aktion_merkblatt_button: 'Ouvrir l’aide-mémoire',
    merkblatt_url: 'https://gastrosocial.ch/assets/printedmatter/02_Merkbl%C3%A4tter/1003-fr_Arbeitsunfaehigkeit.pdf',
    aktion_miru_titel: 'Pas encore de logiciel de salaires ?',
    aktion_miru_text: 'Découvrez miruSocial, le logiciel de salaires de GastroSocial.',
    aktion_miru_button: 'Découvrir miruSocial',
    mirusocial_url: 'https://gastrosocial.ch/fr/employeur/outils-de-travail/programme-des-salaires-mirusocial',
    pdf_herunterladen: 'Télécharger le PDF',
    fragen_titel: 'Des questions sur le résultat ?',
    fragen_text: 'Nos spécialistes se tiennent volontiers à votre disposition.',
    unterlagen_titel: 'Documents requis',
    hinweise_titel: 'Remarques importantes',
    hinweis_lohnprogramm_titel: 'Remarques concernant le logiciel de salaires',
    deklaration_titel: 'Déclaration du salaire à annoncer',

    // Ergebnis: Tabellen
    beginn_titel: 'Début de la libération des cotisations',
    wartefrist: 'Délai d’attente',
    erstmalig_ab: 'Libéré des cotisations pour la première fois dès le',
    befreit_ab: 'Libéré des cotisations dès le',
    lohnanteil_zeitraum_titel: 'Part de salaire libérée des cotisations par période',
    rentenalter_hinweis:
      'À partir du {datum}, le droit à la libération des cotisations s’éteint, l’âge ordinaire de la ' +
      'retraite étant atteint. Dans cette situation, nous recommandons un examen ayant force ' +
      'obligatoire par l’équipe spécialisée à l’adresse ilp@gastrosocial.ch.',
    meldepflichtiger_lohn: 'Salaire à annoncer',
    lohnprogramm_label: 'Logiciel de salaires',
    lohnart_label: 'Type de salaire',
    monatsdetails_zeigen: 'Afficher les détails par mois',
    monatsdetails_ausblenden: 'Masquer les détails par mois',
    th_monat: 'Mois',
    th_beitragsbefreiung: 'Libération des cotisations',
    th_befreiung_kurz: 'Libération',
    th_lohndeklaration: 'Déclaration du salaire',
    th_deklaration_kurz: 'Déclaration',
    monat_ab: 'dès {monat}',
    ab_datum: 'dès le {datum}',
    befreiung_satz: 'Libération à {satz} %',
    referenzalter_erreicht: 'Âge de référence atteint',
    individuell_abklaeren: 'À clarifier individuellement',
    abklaeren_kurz: 'À clarifier',
    bis_beendigung: '(jusqu’à la fin de l’incapacité de travail)',

    // Lohndeklaration je Monat
    dekl_null: 'déclarer CHF 0',
    dekl_halb_fix: 'déclarer 1/2 salaire',
    dekl_halb_var: 'déclarer 1/2 salaire moyen',
    dekl_voll_fix: 'déclarer le salaire complet',
    dekl_voll_var: 'déclarer le salaire moyen complet',
    dekl_eingefroren_fix: 'déclarer le salaire complet (salaire moyen gelé)',
    dekl_eingefroren_var: 'déclarer le salaire moyen complet (gelé)',
    dekl_kurz_null: 'CHF 0',
    dekl_kurz_halb_fix: '1/2 salaire',
    dekl_kurz_halb_var: '1/2 salaire moyen',
    dekl_kurz_voll_fix: 'Salaire complet',
    dekl_kurz_voll_var: 'Salaire moyen complet',
    dekl_kurz_eingefroren_fix: 'Salaire complet (gelé)',
    dekl_kurz_eingefroren_var: 'Salaire moyen complet (gelé)',

    // Hinweis-Sektionen
    zuordnung_titel: 'Correspondance du degré d’incapacité de travail',
    th_grad: 'Degré d’incapacité de travail',
    th_lohnanteil: 'Part de salaire libérée des cotisations',
    wartefrist_aufteilung_titel: 'Fractionnement du délai d’attente',
    zukunft_titel: 'Périodes futures',
    ende_befreiung_titel: 'Fin de la libération des cotisations',
    ende_befreiung_text: 'À partir du {von}, le degré d’incapacité de travail est inférieur à 50 %. Il n’existe donc plus de droit à la libération des cotisations et la part de salaire libérée des cotisations s’élève à 0 % (voir la correspondance du degré d’incapacité de travail).',
    max_dauer_titel: 'Durée maximale',
    max_dauer_text: 'La libération des cotisations est limitée à 720 jours au maximum à compter de la date de l’événement ({ereignis}) et prend donc fin au plus tard le {ende}.',
    mutterschaft_titel: 'Maternité',
    mutterschaft_text: 'Dès la naissance ({datum}), il n’existe plus de droit à la libération des cotisations en raison de la maternité.',
    mutterschaft_monatsregel: ' La naissance ayant lieu entre le 1er et le 15 du mois, le mois entier est considéré comme n’étant plus libéré des cotisations ; les cotisations sont de nouveau dues à partir du 1er de ce mois.',
    ende_auf_titel: 'Fin de l’incapacité de travail',
    ende_auf_text: 'L’incapacité de travail prend fin entre le 1er et le 15 du mois. Le mois entier est donc considéré comme un mois de pleine capacité de travail et les cotisations sont de nouveau dues à partir du 1er de ce mois.',

    // PDF
    pdf_h1: 'Résultat du calculateur de libération des cotisations',
    pdf_dateiname: 'Résultat calculateur de libération des cotisations',
    pdf_untertitel_voll: 'Récapitulatif : libération des cotisations et salaire à annoncer',
    pdf_untertitel: 'Récapitulatif : libération des cotisations',
    pdf_erstellt: 'Créé le {datum}',
    pdf_seite: 'Page',
    pdf_seite_von: 'sur',
    pdf_footer: 'Orientation sans engagement : seul l’examen par la Caisse de pension GastroSocial fait foi.',
    pdf_angaben_titel: 'Indications saisies',
    pdf_referenz: 'Référence / n° AVS',
    pdf_th_auf: 'Incapacité&nbsp;%',
    pdf_ergebnis_titel: 'Résultat de la libération des cotisations',
    pdf_lohnanteil_titel: 'Part de salaire libérée des cotisations par période',
    pdf_th_zeitraum: 'Période',
    pdf_th_lohnanteil: 'Part de salaire libérée',
    pdf_lohn_titel: 'Salaire à annoncer par période',
    pdf_keine_lohnberechnung: 'Aucun calcul de salaire n’a été effectué.',
    popup_hinweis: 'Veuillez autoriser les fenêtres pop-up afin de créer le récapitulatif.',

    // Umschalter (nur zum Testen)

    // Fehlermeldungen
    err_alle_fragen: 'Veuillez répondre à toutes les questions.',
    err_lohnprogramm: 'Veuillez répondre à la question sur le logiciel de salaires.',
    err_geburtsdatum: 'Veuillez indiquer la date de naissance.',
    err_geschlecht: 'Veuillez sélectionner le sexe.',
    err_lohnart: 'Veuillez sélectionner le type de salaire.',
    err_eintritt12: 'Veuillez indiquer si la personne est entrée en service au cours des 12 derniers mois.',
    eintritt_ungueltig: 'La date d’entrée n’est pas valable. Veuillez saisir une date valable (JJ.MM.AAAA).',
    err_eintrittsdatum: 'Veuillez indiquer une date d’entrée valable.',
    err_ereignis_frage: 'Veuillez indiquer si la maladie et l’accident relèvent du même événement.',
    zeile_prefix: 'Ligne {n} : ',
    val_grund: 'Veuillez sélectionner un motif.',
    val_von_ungueltig: 'La date « Du » n’est pas valable. Veuillez saisir une date valable (JJ.MM.AAAA).',
    val_von_fehlt: 'Veuillez indiquer une date « Du » (période incomplète).',
    val_bis_ungueltig: 'La date « Au » n’est pas valable. Veuillez saisir une date valable (JJ.MM.AAAA).',
    val_bis_fehlt: 'Veuillez indiquer une date « Au » ou choisir « jusqu’à nouvel avis ».',
    val_bis_vor_von: 'La date « Au » ne peut pas être antérieure à la date « Du ».',
    val_grad: 'Veuillez indiquer un degré d’incapacité de travail compris entre 0 et 100 %.'
  };
  if (root.RechnerI18n) root.RechnerI18n.register('beitragsrechner', 'fr', T);
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================================
   2c. Texte Italienisch
============================================================================= */
/* Sprachfile Beitragsbefreiungsrechner: Italienisch.
   Platzhalter in geschweiften Klammern ({von}, {bis}, {n} …) nicht übersetzen. */
(function (root) {
  var T = {
    // Allgemein
    titel: 'Calcolatore dell’esonero dai contributi (cassa pensione)',
    steps: ['Inizio', 'Condizioni di base', 'Persona', 'Incapacità al lavoro', 'Risultato'],
    monate_kurz: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'],
    ja: 'Sì',
    nein: 'No',
    zurueck: 'Indietro',
    weiter: 'Avanti',
    start: 'Inizia',
    neu_starten: 'Ricomincia',

    // Datumsfelder
    datum_placeholder: 'GG.MM.AAAA',
    kalender_oeffnen: 'Aprire il calendario',
    datum_eintippen: 'Digitare la data',
    auf_datum_bereich: 'Voglia inserire una data compresa tra il {von} e il {bis}.',
    eintritt_bereich: 'La data di entrata deve essere compresa tra il {von} e il {bis}.',
    eintritt_vor_geburt: 'La data di entrata non può essere anteriore alla data di nascita.',

    // Textbausteine
    intro:
      'Il calcolatore dell’esonero dai contributi della cassa pensione (LPP) aiuta i datori di lavoro ' +
      'a chiarire in modo semplice e rapido se per una persona assicurata potrebbe sussistere un ' +
      'diritto all’esonero dai contributi a seguito di una malattia (inclusa la gravidanza) o di un ' +
      'infortunio e da quale momento tale diritto avrebbe eventualmente inizio.',
    introHinweis:
      'Il calcolatore dell’esonero dai contributi offre un primo orientamento sulla base dei dati ' +
      'da Lei inseriti. La verifica e la decisione vincolanti spettano esclusivamente agli ' +
      'specialisti della Cassa pensione GastroSocial.',
    f1_nein:
      'La Sua azienda non è affiliata alla Cassa pensione GastroSocial. Voglia rivolgersi alla ' +
      'cassa pensione alla quale la Sua impresa è attualmente affiliata.',
    f2_nein:
      'Al momento della malattia o dell’infortunio la persona interessata non era assicurata ' +
      'presso la Cassa pensione GastroSocial tramite la Sua azienda.',
    f3_nein:
      'L’assenza dal lavoro durerà presumibilmente meno di tre mesi. L’esonero dai contributi è ' +
      'possibile soltanto se l’incapacità al lavoro dura più di tre mesi. Qualora l’incapacità al ' +
      'lavoro dovesse comunque protrarsi, il diritto potrà essere riesaminato in un secondo momento.',
    f4_ja:
      'In caso di congedo pagato o non pagato durante l’incapacità al lavoro è necessaria una verifica ' +
      'individuale. È determinante, tra l’altro, se nel mese in questione i giorni di vacanza erano ' +
      'più numerosi dei giorni di malattia. In caso contrario può rispondere «No» alla domanda.',
    f5_ja:
      'Poiché viene percepita una rendita d’invalidità, questo punto non può essere verificato con ' +
      'il calcolatore dell’esonero dai contributi. Si tratta di un caso particolare. Voglia ' +
      'rivolgersi direttamente ai nostri specialisti.',
    abl02_fix:
      'In base alle Sue indicazioni non può essere concesso alcun esonero dai contributi. I punti ' +
      'elencati qui sotto indicano quali condizioni non sono soddisfatte.',
    abl02_referenzalter:
      'Età di pensionamento raggiunta: poiché la persona assicurata ha raggiunto l’età di riferimento, ' +
      'non sussiste alcun diritto all’esonero dai contributi. Con l’età di riferimento termina ' +
      'l’assicurazione LPP.',
    abl02_alter18:
      'Persona al di fuori dell’età LPP: un’assicurazione LPP non è possibile, poiché l’obbligo ' +
      'assicurativo inizia al più presto il 1° gennaio successivo al 17° compleanno.',
    abl02_grad:
      'Grado d’incapacità al lavoro inferiore al 50 %: l’esonero dai contributi non è possibile, ' +
      'poiché il grado d’incapacità al lavoro è inferiore al 50 %. Se in seguito il grado sale al ' +
      '50 % o più per la stessa causa, il diritto potrà essere riesaminato.',
    abl02_luecke:
      'Lacune nel periodo: i periodi inseriti presentano interruzioni. L’esonero dai contributi può ' +
      'essere calcolato soltanto se i periodi d’incapacità al lavoro notificati sono senza interruzioni.',
    abl02_dauer:
      'Durata inferiore a tre mesi: l’incapacità al lavoro è durata meno di tre mesi senza ' +
      'interruzione. Il diritto sussiste soltanto a partire da tre mesi consecutivi.',
    auf_max720:
      'L’esonero dai contributi è limitato a un massimo di 720 giorni. Voglia inserire un periodo ' +
      'di al massimo 720 giorni. I periodi successivi ai 720 giorni devono essere verificati ' +
      'separatamente da ILP.',
    auf_vor_eintritt: 'L’inizio dell’incapacità al lavoro non può essere anteriore alla data di entrata.',
    auf_vor_geburt: 'L’incapacità al lavoro inizia prima della data di nascita. Voglia verificare entrambe le date.',
    auf_luecke:
      'Nota: inserisca l’intero periodo senza interruzioni. Se nel frattempo la persona assicurata è ' +
      'stata pienamente abile al lavoro, inserisca questo periodo con un’incapacità al lavoro ' +
      'dello 0 %.',
    s2_lohnprogramm_hinweis:
      'Se per il calcolo della deduzione LPP il Suo programma salari estrapola al 100 % i generi di ' +
      'salario per malattia o infortunio, durante i primi tre mesi vengono conteggiati i salari ' +
      'estrapolati.',
    s2_unterlagen_lead:
      'Affinché possiamo verificare in modo efficiente le Sue impostazioni nel programma salari, ' +
      'voglia inviarci i seguenti documenti a <a class="bbr-mail" href="mailto:beitraegepk@gastrosocial.ch">beitraegepk@gastrosocial.ch</a>:',
    s2_unterlagen_items: [
      'Foglio salario del programma salari',
      'Certificati d’incapacità al lavoro o conteggi delle indennità giornaliere (IGM/LAINF) a partire dal {datum} (1° giorno dell’incapacità al lavoro)'
    ],
    s2_arbeitsvertrag_var:
      'Voglia inviarci il contratto di lavoro della persona assicurata. Poiché l’incapacità al ' +
      'lavoro è stata notificata nel mese di entrata, ci occorre il contratto di lavoro per ' +
      'verificare e stabilire il salario determinante per l’esonero dai contributi.',
    s2_ergebnis_info_fix:
      'Durante il periodo di attesa l’intero salario mensile fisso rimane soggetto a contributi. ' +
      'Nei mesi con esonero dai contributi, a seconda del grado di esonero, va dichiarato esente da ' +
      'contributi il 50 % o il 100 % del salario mensile fisso. Le componenti salariali ' +
      'supplementari, come ad esempio la 13ª mensilità, i bonus, le provvigioni, le indennità o ' +
      'altre componenti salariali variabili, devono essere considerate separatamente e verificate ' +
      'dagli specialisti.',
    s2_ergebnis_info_variabel:
      'Durante il periodo di attesa l’intero salario medio rimane soggetto a contributi. Nei mesi ' +
      'con esonero dai contributi, a seconda del grado di esonero, va dichiarato esente da ' +
      'contributi il 50 % o il 100 % del salario medio. Il salario medio si basa sugli ultimi ' +
      '12 mesi precedenti l’inizio dell’incapacità al lavoro e rimane invariato per tutta la durata. ' +
      'Le componenti salariali supplementari, come ad esempio la 13ª mensilità, i bonus, le ' +
      'provvigioni o le indennità, non devono essere sommate un’altra volta al salario medio, ' +
      'poiché sono già considerate nella media degli ultimi 12 mesi.',
    s2_merkblatt_link:
      'Il calcolo del salario medio è spiegato in dettaglio nel promemoria ' +
      '<a href="https://gastrosocial.ch/assets/printedmatter/02_Merkbl%C3%A4tter/1003-it_Arbeitsunfaehigkeit.pdf" ' +
      'target="_blank" rel="noopener">«Incapacità al lavoro per malattia o infortunio»</a>.',
    auf_zwei_ereignisse:
      'Malattia e infortunio non appartengono allo stesso evento. Due eventi diversi non possono ' +
      'essere calcolati insieme con questo calcolatore. Voglia inserire gli eventi separatamente.',
    s2_ergebnis_pdf_optional:
      'Facoltativamente può esportare il riepilogo del calcolatore in formato PDF e allegarlo ' +
      'anch’esso all’e-mail.',
    wartefrist_mehrfach:
      'Il periodo di attesa viene computato soltanto per i periodi in cui il grado d’incapacità al ' +
      'lavoro è almeno del 50 %. I periodi con un grado d’incapacità al lavoro inferiore al 50 % non ' +
      'contano per il periodo di attesa e possono quindi comportarne una suddivisione.',
    zukunft_zeitraum:
      'I periodi futuri si basano sulle indicazioni relative all’incapacità al lavoro attualmente ' +
      'inserite. Eventuali modifiche del grado d’incapacità al lavoro possono incidere sull’esonero ' +
      'dai contributi.',
    s2_unterlagen:
      'Per la corretta contabilizzazione degli accrediti di vecchiaia durante l’incapacità al ' +
      'lavoro e per la verifica vincolante da parte dei nostri specialisti ci occorrono ulteriori ' +
      'documenti. ' +
      '<strong>Voglia allegare alla prossima notifica dei salari tutti i certificati medici o i ' +
      'conteggi delle indennità giornaliere (IGM/LAINF) a partire dal {datum} (1° giorno ' +
      'dell’incapacità al lavoro), oppure inviarli per e-mail a <a class="bbr-mail" href="mailto:ilp@gastrosocial.ch">ilp@gastrosocial.ch</a>.</strong>',

    // Schritt 2: Grundvoraussetzungen
    grund_titel: 'Condizioni di base',
    f1_frage: 'La Sua azienda è affiliata alla Cassa pensione GastroSocial?',
    f2_frage: 'Durante la malattia (inclusa la gravidanza) o l’infortunio la persona interessata era assicurata presso la Cassa pensione GastroSocial tramite la Sua impresa?',
    f3_frage: 'La persona interessata è o è stata assente, presumibilmente o effettivamente, per più di tre mesi a causa di questa malattia (inclusa la gravidanza) o di questo infortunio?',
    f4_frage: 'Durante l’incapacità al lavoro la persona interessata ha usufruito di un congedo pagato o non pagato?',
    f5_frage: 'La persona interessata percepisce una rendita d’invalidità?',
    lohnprogramm_frage: 'La Sua azienda utilizza un programma salari per le notifiche dei salari alla Cassa pensione GastroSocial?',
    grund_alle_text: 'Tutti e cinque i requisiti di base sono soddisfatti? In tal caso può saltare le singole domande.',
    grund_alle_button: 'Sì, tutti i requisiti di base sono soddisfatti',
    lohnprogramm_tip_titel: 'Che cosa significa?',
    lohnprogramm_tip: [
      'Scelga «Sì» se registra i salari con un programma salari (ad es. Mirus, Abacus, ' +
        'Sage, Bexio o un altro sistema salariale) e li trasmette a GastroSocial tramite file.',
      'Scelga «No» se non utilizza alcun programma salari e inserisce i salari nel ' +
        'portale clienti Connect o li notifica mediante una lista dei salari manuale.'
    ],

    // Schritt 3: Person
    person_titel: 'Dati della persona interessata',
    geburtsdatum: 'Data di nascita',
    geschlecht: 'Sesso',
    weiblich: 'femminile',
    maennlich: 'maschile',
    geburtsdatum_ungueltig: 'Data di nascita non valida: voglia inserire una data valida nel formato GG.MM.AAAA (compresa tra il 01.01.1940 e oggi).',
    lohnart_frage: 'Salario fisso o variabile?',
    lohnart_fix: 'Salario mensile fisso',
    lohnart_variabel: 'Salario variabile (salario medio)',
    eintritt12_frage: 'La persona assicurata è entrata in servizio negli ultimi 12 mesi?',
    eintrittsdatum_label: 'Data di entrata della persona assicurata',
    ahv_label: 'N. AVS / riferimento',
    ahv_optional: '(facoltativo, figura sul PDF)',
    datenschutz_html:
      'Il numero AVS serve unicamente come riferimento sul PDF. Informazioni sul trattamento dei Suoi dati sono disponibili nella ' +
      '<a href="https://gastrosocial.ch/it/chi-siamo/governance#datenschutzerklaerung" target="_blank" rel="noopener">dichiarazione sulla protezione dei dati di GastroSocial</a>.',

    // Schritt 4: Arbeitsunfähigkeit
    auf_titel: 'Incapacità al lavoro',
    auf_lead:
      'Inserisca una nuova riga quando cambia il grado d’incapacità al lavoro. Utilizzi il grado ' +
      'indicato sul certificato medico o sul conteggio delle indennità giornaliere (IGM/LAINF). ' +
      'L’incapacità al lavoro deve riferirsi alla stessa causa.',
    art_krankheit: 'Malattia',
    art_schwangerschaft: 'Gravidanza',
    art_unfall: 'Infortunio',
    grund_label: 'Motivo',
    grund_waehlen: 'Selezionare il motivo',
    von: 'Dal',
    bis: 'Al',
    baw: 'fino a nuovo avviso',
    bis_auf_weiteres: 'fino a nuovo avviso',
    tage: 'Giorni',
    offen: 'aperto',
    auf_grad_label: 'Incapacità al lavoro (in&nbsp;%)',
    zeile_loeschen: 'Eliminare la riga',
    zeile_hinzufuegen: 'Aggiungere una riga',
    zeile_unvollstaendig: 'Voglia dapprima compilare interamente la riga attuale.',
    anspruch_pruefen: 'Verificare il diritto',
    ueberschneidung: 'Questo periodo si sovrappone alla riga {n}. Voglia adeguare le date.',
    mehrere_gruende:
      'Ha inserito più motivi d’incapacità al lavoro ({gruende}). ' +
      'Per il calcolo dell’esonero dai contributi possono valere regole diverse a seconda della ' +
      'fattispecie. Poiché potrebbe trattarsi di un caso particolare, Le raccomandiamo di ' +
      'inoltrare i documenti alla Cassa pensione GastroSocial (<a class="bbr-mail" href="mailto:ilp@gastrosocial.ch">ilp@gastrosocial.ch</a>) ' +
      'per una verifica vincolante.',
    ereignis_frage: 'Malattia e infortunio appartengono allo stesso evento?',
    schwangerschaft_hinweis:
      'In caso di gravidanza la data «Al» corrisponde di regola alla data del parto: dalla nascita ' +
      'non sussiste più alcun diritto all’esonero dai contributi a causa della maternità. La data «Al» ' +
      'può anche essere anteriore alla nascita; l’ultima data possibile è tuttavia quella del parto.',

    // Ergebnis: Hauptaussage
    verdict_keine_main: 'Nessun esonero dai contributi',
    verdict_keine_sub:
      'Nel periodo calcolato il grado d’incapacità al lavoro non raggiunge il 50 % in nessun mese. ' +
      'L’esonero dai contributi non è pertanto possibile.',
    verdict_ab: 'Dal {von}',
    verdict_vom_bis: 'Dal {von} al {bis}',
    verdict_dauer_offen: ', finché l’incapacità al lavoro perdura nella misura inserita (al massimo 720 giorni dall’inizio dell’incapacità al lavoro)',
    verdict_unterbruch_main: 'Esonero dai contributi con interruzioni',
    verdict_unterbruch_sub: 'Esonero dai contributi per la prima volta dal {von}. Nessun esonero nel periodo {liste}. ',
    verdict_unterbruch_wechselnd: 'Inoltre la quota di salario esonerata dai contributi varia tra il 50 % e il 100 %.',
    verdict_unterbruch_satz: 'La quota di salario esonerata dai contributi ammonta ogni volta al {satz} %.',
    verdict_wechselnd_main: 'Esonero dai contributi con quota di salario variabile',
    anteil_wechselnd: 'in misura compresa tra il 50 % e il 100 %',
    anteil_fix: 'nella misura del {satz} %',
    verdict_nachlauf_sub:
      '{zeitraum} il salario è esonerato dai contributi {anteil}. Dal {von} non sussiste più ' +
      'alcun esonero dai contributi (0 %). Il motivo per cui l’esonero dai contributi si estingue ' +
      'è indicato nei dettagli e nelle note.',
    verdict_wechselnd_sub:
      '{zeitraum} il salario è esonerato dai contributi senza interruzione{dauer}. La quota esonerata ' +
      'varia tra il 50 % e il 100 % a seconda del grado d’incapacità al lavoro.',
    verdict_voll_main: 'Esonero completo dai contributi (100&nbsp;%)',
    verdict_voll_sub: '{zeitraum} il salario è interamente esonerato dai contributi{dauer}.',
    verdict_teil_main: 'Esonero parziale dai contributi (50&nbsp;%)',
    verdict_teil_sub: '{zeitraum} la metà del salario è esonerata dai contributi{dauer}.',
    grund_nicht_erfuellt: 'Poiché le condizioni di base non sono soddisfatte, non è possibile verificare un esonero dai contributi.',
    verdict_fachteam_main: 'Verifica individuale da parte del team specializzato',
    verdict_fachteam_sub: 'Poiché nel Suo caso si tratta di un caso particolare, è necessaria una verifica vincolante da parte del nostro team specializzato.',

    // Ergebnis: Blöcke
    aktionen_titel: 'Altre azioni',
    aktion_pdf_titel: 'Riepilogo',
    aktion_pdf_text: 'Il Suo risultato calcolato in sintesi.',
    aktion_merkblatt_titel: 'Promemoria «Incapacità al lavoro per malattia o infortunio»',
    aktion_merkblatt_text: 'Informazioni e indicazioni importanti.',
    aktion_merkblatt_button: 'Aprire il promemoria',
    merkblatt_url: 'https://gastrosocial.ch/assets/printedmatter/02_Merkbl%C3%A4tter/1003-it_Arbeitsunfaehigkeit.pdf',
    aktion_miru_titel: 'Non ha ancora un programma salari?',
    aktion_miru_text: 'Scopra miruSocial, il programma salari di GastroSocial.',
    aktion_miru_button: 'Scoprire miruSocial',
    mirusocial_url: 'https://gastrosocial.ch/it/datori-di-lavoro/aiuti-al-lavoro/programma-salari-mirusocial',
    pdf_herunterladen: 'Scaricare il PDF',
    fragen_titel: 'Domande sul risultato?',
    fragen_text: 'I nostri specialisti sono volentieri a Sua disposizione.',
    unterlagen_titel: 'Documenti necessari',
    hinweise_titel: 'Note importanti',
    hinweis_lohnprogramm_titel: 'Note sul programma salari',
    deklaration_titel: 'Dichiarazione del salario da notificare',

    // Ergebnis: Tabellen
    beginn_titel: 'Inizio dell’esonero dai contributi',
    wartefrist: 'Periodo di attesa',
    erstmalig_ab: 'Esonerato dai contributi per la prima volta dal',
    befreit_ab: 'Esonerato dai contributi dal',
    lohnanteil_zeitraum_titel: 'Quota di salario esonerata dai contributi per periodo',
    rentenalter_hinweis:
      'Dal {datum} il diritto all’esonero dai contributi si estingue per il raggiungimento ' +
      'dell’età ordinaria di pensionamento. In questa situazione raccomandiamo una verifica ' +
      'vincolante da parte del team specializzato all’indirizzo ilp@gastrosocial.ch.',
    meldepflichtiger_lohn: 'Salario da notificare',
    lohnprogramm_label: 'Programma salari',
    lohnart_label: 'Tipo di salario',
    monatsdetails_zeigen: 'Mostra i dettagli mensili',
    monatsdetails_ausblenden: 'Nascondi i dettagli mensili',
    th_monat: 'Mese',
    th_beitragsbefreiung: 'Esonero dai contributi',
    th_befreiung_kurz: 'Esonero',
    th_lohndeklaration: 'Dichiarazione del salario',
    th_deklaration_kurz: 'Dichiarazione',
    monat_ab: 'da {monat}',
    ab_datum: 'dal {datum}',
    befreiung_satz: 'Esonero {satz} %',
    referenzalter_erreicht: 'Età di riferimento raggiunta',
    individuell_abklaeren: 'Da chiarire individualmente',
    abklaeren_kurz: 'Da chiarire',
    bis_beendigung: '(fino al termine dell’incapacità al lavoro)',

    // Lohndeklaration je Monat
    dekl_null: 'dichiarare CHF 0',
    dekl_halb_fix: 'dichiarare 1/2 salario',
    dekl_halb_var: 'dichiarare 1/2 salario medio',
    dekl_voll_fix: 'dichiarare il salario intero',
    dekl_voll_var: 'dichiarare il salario medio intero',
    dekl_eingefroren_fix: 'dichiarare il salario intero (salario medio congelato)',
    dekl_eingefroren_var: 'dichiarare il salario medio intero (congelato)',
    dekl_kurz_null: 'CHF 0',
    dekl_kurz_halb_fix: '1/2 salario',
    dekl_kurz_halb_var: '1/2 salario medio',
    dekl_kurz_voll_fix: 'Salario intero',
    dekl_kurz_voll_var: 'Salario medio intero',
    dekl_kurz_eingefroren_fix: 'Salario intero (congelato)',
    dekl_kurz_eingefroren_var: 'Salario medio intero (congelato)',

    // Hinweis-Sektionen
    zuordnung_titel: 'Corrispondenza del grado d’incapacità al lavoro',
    th_grad: 'Grado d’incapacità al lavoro',
    th_lohnanteil: 'Quota di salario esonerata dai contributi',
    wartefrist_aufteilung_titel: 'Suddivisione del periodo di attesa',
    zukunft_titel: 'Periodi futuri',
    ende_befreiung_titel: 'Fine dell’esonero dai contributi',
    ende_befreiung_text: 'Dal {von} il grado d’incapacità al lavoro è inferiore al 50 %. Non sussiste quindi più alcun diritto all’esonero dai contributi e la quota di salario esonerata dai contributi ammonta allo 0 % (vedere la corrispondenza del grado d’incapacità al lavoro).',
    max_dauer_titel: 'Durata massima',
    max_dauer_text: 'L’esonero dai contributi è limitato a un massimo di 720 giorni dalla data dell’evento ({ereignis}) e termina quindi al più tardi il {ende}.',
    mutterschaft_titel: 'Maternità',
    mutterschaft_text: 'Dalla nascita ({datum}) non sussiste più alcun diritto all’esonero dai contributi a causa della maternità.',
    mutterschaft_monatsregel: ' Poiché la nascita avviene tra il 1° e il 15 del mese, l’intero mese è considerato non più esonerato dai contributi; i contributi sono nuovamente dovuti dal 1° di questo mese.',
    ende_auf_titel: 'Fine dell’incapacità al lavoro',
    ende_auf_text: 'L’incapacità al lavoro termina tra il 1° e il 15 del mese. L’intero mese è quindi considerato un mese di piena capacità lavorativa e i contributi sono nuovamente dovuti dal 1° di questo mese.',

    // PDF
    pdf_h1: 'Risultato del calcolatore dell’esonero dai contributi',
    pdf_dateiname: 'Risultato calcolatore esonero dai contributi',
    pdf_untertitel_voll: 'Riepilogo: esonero dai contributi e salario da notificare',
    pdf_untertitel: 'Riepilogo: esonero dai contributi',
    pdf_erstellt: 'Creato il {datum}',
    pdf_seite: 'Pagina',
    pdf_seite_von: 'di',
    pdf_footer: 'Orientamento non vincolante: fa stato la verifica da parte della Cassa pensione GastroSocial.',
    pdf_angaben_titel: 'Dati inseriti',
    pdf_referenz: 'Riferimento / n. AVS',
    pdf_th_auf: 'Incapacità&nbsp;%',
    pdf_ergebnis_titel: 'Risultato dell’esonero dai contributi',
    pdf_lohnanteil_titel: 'Quota di salario esonerata dai contributi per periodo',
    pdf_th_zeitraum: 'Periodo',
    pdf_th_lohnanteil: 'Quota di salario esonerata',
    pdf_lohn_titel: 'Salario da notificare per periodo',
    pdf_keine_lohnberechnung: 'Non è stato effettuato alcun calcolo del salario.',
    popup_hinweis: 'Voglia consentire i pop-up per creare il riepilogo.',

    // Umschalter (nur zum Testen)

    // Fehlermeldungen
    err_alle_fragen: 'Voglia rispondere a tutte le domande.',
    err_lohnprogramm: 'Voglia rispondere alla domanda sul programma salari.',
    err_geburtsdatum: 'Voglia indicare la data di nascita.',
    err_geschlecht: 'Voglia selezionare il sesso.',
    err_lohnart: 'Voglia selezionare il tipo di salario.',
    err_eintritt12: 'Voglia indicare se la persona è entrata in servizio negli ultimi 12 mesi.',
    eintritt_ungueltig: 'La data di entrata non è valida. Voglia inserire una data valida (GG.MM.AAAA).',
    err_eintrittsdatum: 'Voglia indicare una data di entrata valida.',
    err_ereignis_frage: 'Voglia indicare se malattia e infortunio appartengono allo stesso evento.',
    zeile_prefix: 'Riga {n}: ',
    val_grund: 'Voglia selezionare un motivo.',
    val_von_ungueltig: 'La data «Dal» non è valida. Voglia inserire una data valida (GG.MM.AAAA).',
    val_von_fehlt: 'Voglia indicare una data «Dal» (periodo incompleto).',
    val_bis_ungueltig: 'La data «Al» non è valida. Voglia inserire una data valida (GG.MM.AAAA).',
    val_bis_fehlt: 'Voglia indicare una data «Al» oppure scegliere «fino a nuovo avviso».',
    val_bis_vor_von: 'La data «Al» non può essere anteriore alla data «Dal».',
    val_grad: 'Voglia indicare un grado d’incapacità al lavoro compreso tra 0 e 100 %.'
  };
  if (root.RechnerI18n) root.RechnerI18n.register('beitragsrechner', 'it', T);
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================================
   3. Rechner
============================================================================= */
/* =============================================================================
   Beitragsbefreiungsrechner – Stufe 1 (Prototyp)
   GastroSocial Pensionskasse (BVG)

   Prüft, ob grundsätzlich ein Anspruch auf Beitragsbefreiung besteht und
   ab/bis wann dieser läuft. Stufe 2 (Lohnberechnung) folgt separat.

   HINWEIS: Prototyp auf Basis "Workflow Rechner Beitragsbefreiung V1.02".
   Annahmen sind im Code mit ANNAHME: markiert und im Disclaimer sichtbar.
============================================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------------------------
     Konfiguration / fachliche Konstanten
  --------------------------------------------------------------------------- */
  const CONFIG = {
    REFERENZALTER: 65,        // ANNAHME: Referenzalter 65 (Übergangsregelung Frauen nicht abgebildet)
    WARTEFRIST_MONATE: 3,     // Wartefrist = AUF-Beginn + 3 Monate
    MIN_AUF_GRAD: 50,         // Beitragsbefreiung erst ab AUF-Grad ≥ 50 %
    MIN_AUF_TAGE: 90,         // ununterbrochene AUF von mind. ~3 Monaten
    MONATSREGEL_STICHTAG: 15, // endet AUF am ≤ 15., gilt der Monat als gesund
    // Beitragsbefreiung dauert höchstens 720 Tage, gerechnet ab dem
    // Ereignisdatum in effektiven Kalendertagen (Monate mit Satz 0 % zählen
    // nicht); das Ende wird auf das Monatsende des 720. Tages aufgerundet.
    MAX_BEFREIUNG_TAGE: 720,
    // AUF am Stück mit Gradwechsel im Monat: massgebend ist der Satz, der an
    // diesem Kalendertag gilt. 16 = ein Wechsel ab dem 16. gilt bereits für
    // den ganzen Monat (z. B. 01.–15.02. 100 %, ab 16.02. 50 % → Februar 50 %).
    SATZWECHSEL_REFERENZTAG: 16
  };

  // Mehrsprachigkeit: Alle Texte liegen in js/i18n/beitragsrechner.<sprache>.js
  // (de, fr, it). Im Browser stellt js/rechner-i18n.js window.RechnerI18n
  // bereit; in den Node-Tests werden Bibliothek und Sprachfiles direkt geladen.
  const I18N = (typeof window !== 'undefined' && window.RechnerI18n) || require('./rechner-i18n.js');
  if (typeof window === 'undefined') {
    require('./i18n/beitragsrechner.de.js');
    require('./i18n/beitragsrechner.fr.js');
    require('./i18n/beitragsrechner.it.js');
  }
  const t = I18N.fuer('beitragsrechner').t;
  // Textbausteine gem. Tabellenblatt "Textbausteine" der Workflowbeschreibung:
  // TB.<key> liefert den Text in der aktiven Sprache.
  const TB = new Proxy({}, { get: (_, key) => t(key) });
  // Ja/Nein-Optionen für radioGroup()
  function jaNein() { return [{ value: 'ja', label: t('ja') }, { value: 'nein', label: t('nein') }]; }
  // Anzeige des Grundes der Arbeitsunfähigkeit. Die gespeicherten Werte
  // ('Krankheit', 'Schwangerschaft', 'Unfall') bleiben sprachunabhängig.
  function artText(a) { return a ? t('art_' + String(a).toLowerCase()) : ''; }

  // Gesamtergebnis – Infobox 2, erster Absatz.
  // Das Datum ist das früheste «Von» aller erfassten AUF-Perioden (ereignisdatum).
  function s2ErgebnisUnterlagen() {
    return t('s2_unterlagen', { datum: fmt(ereignisdatum()) });
  }

  // Übermittlungsarten der Lohnmeldung. Eine manuelle Lohnberechnung ist nur
  // bei «Connect» und «Brief / E-Mail» nötig (sonst meldet die Software direkt).
  const UEBERMITTLUNG = [
    { value: 'schnittstelle', label: 'Schnittstelle' },
    { value: 'mirusocial', label: 'MiruSocial' },
    { value: 'mirusconnect', label: 'mirusConnect' },
    { value: 'connect', label: 'Connect' },
    { value: 'brief', label: 'Brief / E-Mail' }
  ];
  const UEBERMITTLUNG_BERECHNEN = ['connect', 'brief'];
  function uebermittlungLabel(v) {
    const o = UEBERMITTLUNG.find(x => x.value === v);
    return o ? o.label : '–';
  }

  // Vorsorgepläne gem. Tabellenblatt «Vorsorgepläne» der Excel
  // Grenzbeträge pro Jahr (Monatswerte) gem. «Eingefrorener Lohn.xlsx»:
  // [Koordinationsabzug, Min-Lohn, Max-VL1 (Standard), Max-VL1 (Integral), Max-VL2]
  const GRENZBETRAEGE = {
    2005: [1881, 269, 4569, 9000, 0],
    2006: [1881, 269, 4569, 9000, 55500],
    2007: [1934, 276, 4696, 9000, 57300],
    2008: [1934, 276, 4696, 9000, 57300],
    2009: [1995, 285, 4845, 6840, 61560],
    2010: [1995, 285, 4845, 6840, 61560],
    2011: [2030, 290, 4930, 6960, 62640],
    2012: [2030, 290, 4930, 6960, 62640],
    2013: [2047.5, 292.5, 4972.5, 7020, 63180],
    2014: [2047.5, 292.5, 4972.5, 7020, 63180],
    2015: [2056.25, 293.75, 4993.75, 7050, 63450],
    2016: [2056.25, 293.75, 4993.75, 7050, 63450],
    2017: [2056.25, 293.75, 4993.75, 7050, 63450],
    2018: [2056.25, 293.75, 4993.75, 7050, 63450],
    2019: [2073.75, 296.25, 5036.25, 7110, 63990],
    2020: [2073.75, 296.25, 5036.25, 7110, 63990],
    2021: [2091.25, 298.75, 5078.75, 7170, 64530],
    2022: [2091.25, 298.75, 5078.75, 7170, 64530],
    2023: [2143.75, 306.25, 5206.25, 7350, 66150],
    2024: [2143.75, 306.25, 5206.25, 7350, 66150],
    2025: [2205, 315, 5355, 7560, 68040],
    2026: [2205, 315, 5355, 7560, 68040]
  };

  function grenzFuerJahr(jahr) {
    if (GRENZBETRAEGE[jahr]) return GRENZBETRAEGE[jahr];
    // ausserhalb des Bereichs: nächstgelegenes Jahr verwenden
    const jahre = Object.keys(GRENZBETRAEGE).map(Number);
    const min = Math.min(...jahre), max = Math.max(...jahre);
    return GRENZBETRAEGE[jahr < min ? min : max];
  }

  // auf 0.05 runden
  function round005(x) { return Math.round(x * 20) / 20; }

  // Anhebungsgrenze pro Jahr = Koordinationsabzug + minimal versicherter Lohn
  // (z.B. 2025/2026: 2205 + 315 = CHF 2'520)
  function anhebungsgrenze(jahr) {
    const g = grenzFuerJahr(jahr);
    return g[0] + g[1];
  }

  // Meldepflichtiger Monatslohn (Bruttolohn). Fix: der fixe Lohn. Variabel:
  // Durchschnitt der letzten 12 Monate, Monatslöhne < Anhebungsgrenze werden
  // auf die Anhebungsgrenze (CHF 2'520) angehoben.
  function meldepflichtigerLohn() {
    const s = state.stufe2;
    if (s.lohnart === 'fix') {
      return { lohn: round005(parseLohn(s.fixerLohn)), monate: 1, angehoben: false };
    }
    const monate = lohnMonate();
    let sum = 0, count = 0, angehoben = false;
    monate.forEach(m => {
      const brutto = parseLohn(s.loehne[toISO(m).slice(0, 7)]);
      if (brutto > 0) {
        const grenze = anhebungsgrenze(m.getFullYear());
        if (brutto < grenze) angehoben = true;
        sum += Math.max(brutto, grenze);
        count++;
      }
    });
    return { lohn: count ? round005(sum / count) : 0, monate: count, angehoben };
  }

  // Die in den Durchschnitt einbezogenen Bruttolöhne (Monate mit Lohn > 0)
  function verwendeteLoehne() {
    return lohnMonate()
      .map(m => parseLohn(state.stufe2.loehne[toISO(m).slice(0, 7)]))
      .filter(v => v > 0);
  }

  // Monats-Index (Jahr*12 + Monat) zum bequemen Vergleichen von Kalendermonaten
  function monthIndex(d) { return d.getFullYear() * 12 + d.getMonth(); }

  // Befreiungssatz (0/50/100) eines Kalendermonats. hatAufTag = ob der Monat
  // überhaupt erfasste Tage enthält.
  //
  // a) AUF am Stück: Läuft die Arbeitsunfähigkeit (Grad > 0 %) ohne Unterbruch
  //    über die Monatsmitte (15./16.) weiter, gilt die Monatshälften-Regel:
  //    massgebend ist der Satz am Referenztag (CONFIG.SATZWECHSEL_REFERENZTAG).
  //    Die Anzahl Kalendertage des Monats (28/29/30/31) spielt keine Rolle.
  // b) Verstückelte AUF-Tage (Unterbruch bzw. 0 % dazwischen, oder die AUF
  //    reicht nicht über die Monatsmitte): der Satz, der an den meisten Tagen
  //    gilt; bei Gleichstand der zuletzt im Monat gültige Satz. Der Monat wird
  //    dabei rechnerisch als 30-Tage-Monat behandelt (der 31. zählt nicht mit,
  //    im Februar wird der letzte Tag bis zum 30. fortgeschrieben).
  function monatsSatz(alle, monat) {
    const tageImMonat = lastDayOfMonth(monat).getDate();
    const tage = []; // Index 0 = 1. des Monats; null = kein erfasster Tag
    for (let d = 1; d <= tageImMonat; d++) {
      const tag = new Date(monat.getFullYear(), monat.getMonth(), d);
      let info = null;
      for (const p of alle) {
        const bis = p.bis || new Date(8640000000000000); // offen = unendlich
        if (p.von <= tag && bis >= tag) { info = { satz: befreiungssatz(p.grad), grad: p.grad }; break; }
      }
      tage.push(info);
    }
    if (!tage.some(Boolean)) return { satz: 0, hatAufTag: false };

    // a) AUF am Stück über die Monatsmitte: zusammenhängender Block von
    //    AUF-Tagen (Grad > 0), der sowohl den 15. als auch den 16. enthält.
    const istAuf = i => !!(tage[i] && tage[i].grad > 0);
    if (istAuf(14) && istAuf(15)) {
      let erster = 14, letzter = 15;
      while (erster > 0 && istAuf(erster - 1)) erster--;
      while (letzter < tageImMonat - 1 && istAuf(letzter + 1)) letzter++;
      let ausserhalb = false; // AUF-Tage ausserhalb des Blocks = verstückelt
      for (let i = 0; i < tageImMonat; i++) {
        if ((i < erster || i > letzter) && istAuf(i)) { ausserhalb = true; break; }
      }
      if (!ausserhalb) {
        return { satz: tage[CONFIG.SATZWECHSEL_REFERENZTAG - 1].satz, hatAufTag: true };
      }
    }

    // b) Verstückelt: Mehrheit der Tage auf Basis eines 30-Tage-Monats
    const count = {}, letzterTag = {};
    for (let d = 1; d <= 30; d++) {
      const info = tage[Math.min(d, tageImMonat) - 1]; // Februar: letzter Tag bis 30.
      if (!info) continue;
      count[info.satz] = (count[info.satz] || 0) + 1;
      letzterTag[info.satz] = d;
    }
    if (!Object.keys(count).length) { // nur am 31. erfasst
      return { satz: tage[tageImMonat - 1].satz, hatAufTag: true };
    }
    let best = 0, bestCount = -1, bestLast = -1;
    Object.keys(count).forEach(k => {
      const s = Number(k);
      if (count[s] > bestCount || (count[s] === bestCount && letzterTag[s] > bestLast)) {
        best = s; bestCount = count[s]; bestLast = letzterTag[s];
      }
    });
    return { satz: best, hatAufTag: true };
  }

  // Effektiver Befreiungssatz eines Monats unter Berücksichtigung der Wartefrist
  // (vor Beginn der Befreiung beitragspflichtig) und des Befreiungsendes.
  function befreiungssatzFuerMonat(r, m) {
    if (lastDayOfMonth(m) < r.beginnBefreiung) return 0; // Wartefrist
    if (r.endeBefreiung && m > r.endeBefreiung) return 0; // nach Befreiungsende
    return monatsSatz(r.alle, m).satz;
  }

  // Aufeinanderfolgende Kalendermonate zu Zeitabschnitten mit vollständigen
  // Monatsgrenzen zusammenfassen (1. des ersten bis letzter Tag des letzten
  // Monats). Lücken (nicht aufeinanderfolgende Monate) ergeben neue Abschnitte.
  function gruppiereMonate(monate) {
    const out = [];
    for (const mm of monate) {
      const last = out[out.length - 1];
      if (last && monthIndex(mm) === monthIndex(last._bis) + 1) {
        last.bis = lastDayOfMonth(mm); last._bis = mm;
      } else {
        out.push({ von: new Date(mm.getFullYear(), mm.getMonth(), 1), bis: lastDayOfMonth(mm), _bis: mm });
      }
    }
    return out;
  }

  // Aufeinanderfolgende Monate gleichen Satzes (nur Sätze >= 50) zu Abschnitten
  // zusammenfassen. Jeder Abschnitt wird mit vollständigen Monatsgrenzen
  // ausgewiesen (1. des ersten bis letzter Tag des letzten Monats).
  function abschnitteAusMonaten(monate) {
    const out = [];
    for (const x of monate) {
      if (x.satz < 50) continue;
      const last = out[out.length - 1];
      if (last && last.satz === x.satz && monthIndex(x.monat) === monthIndex(last._bis) + 1) {
        last.bis = lastDayOfMonth(x.monat); last._bis = x.monat;
      } else {
        out.push({
          von: new Date(x.monat.getFullYear(), x.monat.getMonth(), 1),
          bis: lastDayOfMonth(x.monat), satz: x.satz, _bis: x.monat
        });
      }
    }
    return out;
  }

  // Monatliche Aufstellung (Wartefrist + Befreiung). Für JEDEN Kalendermonat wird
  // der gültige Befreiungssatz (0/50/100) separat bestimmt und die Lohndeklaration
  // daraus abgeleitet (0 % = voller Lohn, 50 % = 1/2 Lohn, 100 % = 0).
  //
  // Sammelzeile («ab [Monat] … (bis Beendigung der Arbeitsunfähigkeit)»): nur bei
  // offener Arbeitsunfähigkeit und nur für den LETZTEN zusammenhängenden Block mit
  // unverändertem Befreiungssatz, der bis zum Ende der AUF gleich bleibt. Folgt
  // nach einem Monat noch eine Änderung des Befreiungssatzes, wird dieser Monat
  // einzeln ausgewiesen (nicht anhand der Anzahl Monate, sondern anhand der Frage,
  // ob sich der Satz bis zum Ende noch ändert).
  //
  // eingefroren = beitragspflichtiger AUF-Endmonat (Monatsregel: AUF-Ende vor dem
  // 16. -> Monat bleibt lohnrelevant; nur bei abgeschlossener AUF möglich).
  function meldepflichtigeMonate(r) {
    if (!r.anspruch) return [];
    // Aufgelistet wird ab dem Monat des AUF-Beginns, nicht erst ab dem
    // Wartefristbeginn: Beginnt die AUF z. B. am 20.04. und zaehlt die Wartefrist
    // (Monatsregel) erst ab Mai, muss der Betrieb auch fuer April den vollen Lohn
    // deklarieren. Der Befreiungssatz dieser Monate ist 0 %.
    const start = new Date(r.beginnAUF.getFullYear(), r.beginnAUF.getMonth(), 1);

    // Ende des aufzulistenden Bereichs bestimmen.
    let enumEnde;
    if (r.begrenztRef) {
      // Referenzalter: Anspruch erlischt ab r.erloeschenAb. Monate nur bis zum
      // Befreiungsende auflisten, danach folgt eine Zeile «Referenzalter erreicht».
      enumEnde = new Date(r.endeBefreiung.getFullYear(), r.endeBefreiung.getMonth(), 1);
    } else if (r.offen) {
      // Offene AUF: bis einen Monat über den letzten möglichen Wechsel des
      // Befreiungssatzes hinaus auflisten. Wechselpunkte sind der Beginn der
      // Befreiung (Wartefristende) sowie der Beginn jeder erfassten AUF-Periode
      // (Gradänderung). Der konstante Schlussblock wird anschliessend zu einer
      // einzigen «ab …»-Zeile zusammengefasst.
      let letzterWechsel = new Date(r.beginnBefreiung.getFullYear(), r.beginnBefreiung.getMonth(), 1);
      r.alle.forEach(p => {
        const vMonat = new Date(p.von.getFullYear(), p.von.getMonth(), 1);
        if (vMonat > letzterWechsel) letzterWechsel = vMonat;
      });
      enumEnde = addMonths(letzterWechsel, 1);
    } else {
      let endeRef = r.endeAUF > r.endeBefreiung ? r.endeAUF : r.endeBefreiung;
      // 720-Tage-Grenze: Anzeige nicht über das Befreiungsende hinaus
      if (r.begrenzt24 && endeRef > r.endeBefreiung) endeRef = r.endeBefreiung;
      enumEnde = new Date(endeRef.getFullYear(), endeRef.getMonth(), 1);
    }
    if (enumEnde < start) enumEnde = start;

    // Jeden Kalendermonat einzeln mit seinem Befreiungssatz erfassen.
    const monate = [];
    let m = new Date(start), i = 0;
    while (m <= enumEnde && i < 360) {
      const satz = befreiungssatzFuerMonat(r, m);
      const eingefroren = r.monatsregelHinweis && monthIndex(m) === monthIndex(r.endeAUF) && satz === 0;
      monate.push({ monat: new Date(m), satz, laufend: false, eingefroren });
      m = addMonths(m, 1); i++;
    }

    // Nur bei offener AUF: den letzten zusammenhängenden Block mit unverändertem
    // Befreiungssatz zu einer einzigen «ab …»-Sammelzeile zusammenfassen. Frühere
    // Monate (vor dem letzten Satzwechsel) bleiben einzeln ausgewiesen.
    if (r.begrenztRef) {
      monate.push({ monat: new Date(r.erloeschenAb), satz: 0, laufend: false, eingefroren: false, referenzalter: true });
      return monate;
    }
    if (r.offen && monate.length) {
      const tailSatz = monate[monate.length - 1].satz;
      let firstIdx = monate.length - 1;
      while (firstIdx > 0 && monate[firstIdx - 1].satz === tailSatz) firstIdx--;
      monate[firstIdx].laufend = true;
      monate.length = firstIdx + 1;
    }

    return monate;
  }

  // Monatsliste (meldepflichtigeMonate) zu Zeiträumen zusammenfassen: aufeinander-
  // folgende Monate mit gleichem Satz und gleicher Deklaration ergeben einen
  // Zeitraum mit konkreten Daten (1. des ersten bis letzter Tag des letzten Monats).
  // Die Referenzalter-Zeile wird nie zusammengefasst. bis = null: «ab …».
  function zeitraeumeAusMonaten(monate) {
    const out = [];
    for (const x of monate) {
      const last = out[out.length - 1];
      if (last && !last.referenzalter && !x.referenzalter && !last.laufend
          && last.satz === x.satz && !!last.eingefroren === !!x.eingefroren
          && monthIndex(x.monat) === monthIndex(last._bis) + 1) {
        last.bis = x.laufend ? null : lastDayOfMonth(x.monat);
        last.laufend = x.laufend; last._bis = x.monat;
      } else {
        out.push({
          von: new Date(x.monat.getFullYear(), x.monat.getMonth(), x.referenzalter ? x.monat.getDate() : 1),
          bis: (x.laufend || x.referenzalter) ? null : lastDayOfMonth(x.monat),
          satz: x.satz, eingefroren: !!x.eingefroren, laufend: !!x.laufend,
          referenzalter: !!x.referenzalter, _bis: x.monat
        });
      }
    }
    return out;
  }

  // CHF-Formatierung
  function chf(n) {
    return (Math.round(n * 20) / 20).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ---------------------------------------------------------------------------
     Datums-Helfer (arbeiten mit lokalem Date, ohne Zeitzonen-Verschiebung)
  --------------------------------------------------------------------------- */
  function parseISO(str) {
    if (!str) return null;
    const [y, m, d] = str.split('-').map(Number);
    if (!y || !m || !d) return null;
    const date = new Date(y, m - 1, d);
    // Round-trip-Check: ungültige Daten (z.B. 31.04.) rollen in JS über und
    // werden hier als ungültig (null) erkannt statt still verschoben.
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
    return date;
  }
  function fmt(date) {
    if (!date) return '–';
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${d}.${m}.${date.getFullYear()}`;
  }
  function addMonths(date, n) {
    return new Date(date.getFullYear(), date.getMonth() + n, date.getDate());
  }
  function addDays(date, n) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
  }
  function lastDayOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
  }
  function diffDaysInclusive(from, to) {
    const ms = to.getTime() - from.getTime();
    return Math.round(ms / 86400000) + 1;
  }
  // Heutiges Datum ohne Uhrzeit
  function heute() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  // Date -> "YYYY-MM-DD" (für min/max-Attribute der date-Felder)
  function toISO(d) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }
  // Zulässiger Bereich der AUF-Daten (Schritt 4): 01.01.1985 bis 31.12. des
  // aktuellen Jahres + 5. Die Obergrenze wird bei jedem Aufruf neu berechnet
  // (2026 → 31.12.2031, 2027 → 31.12.2032), es gibt kein festes Jahr im Code.
  function aufDatumMin() { return new Date(1985, 0, 1); }
  function aufDatumMax() { return new Date(heute().getFullYear() + 5, 11, 31); }
  // Datum ist gültig, liegt aber ausserhalb des zulässigen Bereichs
  function aufDatumAusserhalb(str) {
    const d = parseISO(str);
    return !!d && (d < aufDatumMin() || d > aufDatumMax());
  }
  // Wie parseISO, liefert aber null für Daten ausserhalb des Bereichs: solche
  // Werte fliessen nicht in die Berechnung ein und werden nicht korrigiert.
  function parseAufDatum(str) {
    return aufDatumAusserhalb(str) ? null : parseISO(str);
  }
  function aufDatumFehlerText() {
    return t('auf_datum_bereich', { von: fmt(aufDatumMin()), bis: fmt(aufDatumMax()) });
  }
  // Eintrittsdatum (Schritt 3): gleicher zulässiger Bereich wie die AUF-Daten,
  // nicht vor dem Geburtsdatum. Nur relevant, wenn das Feld angezeigt wird.
  function eintrittRelevant() {
    const s = state.stufe2;
    return s.lohnprogramm !== 'ja' && s.eintritt12 === 'ja';
  }
  function eintrittFehlerText() {
    if (!eintrittRelevant()) return '';
    const e = parseISO(state.stufe2.eintrittsdatum);
    if (!e) return '';
    if (e < aufDatumMin() || e > aufDatumMax()) {
      return t('eintritt_bereich', { von: fmt(aufDatumMin()), bis: fmt(aufDatumMax()) });
    }
    const gb = parseISO(state.person.geburtsdatum);
    if (gb && e < gb) return t('eintritt_vor_geburt');
    return '';
  }
  // Beginn einer AUF-Periode liegt vor dem (gültigen) Eintrittsdatum
  function aufVorEintritt(vonIso) {
    if (!eintrittRelevant() || eintrittFehlerText()) return false;
    const e = parseISO(state.stufe2.eintrittsdatum), v = parseAufDatum(vonIso);
    return !!(e && v && v < e);
  }
  /* ---------------------------------------------------------------------------
     Datumsfelder: sichtbares Textfeld (TT.MM.JJJJ) + nativer Kalender
     ---------------------------------------------------------------------------
     input[type=date] laesst auf dem Smartphone keine direkte Tastatureingabe zu
     (iOS/Android oeffnen zwingend das Rad bzw. den Kalender). Deshalb besteht
     jedes Datumsfeld aus einem normalen Textfeld im Format TT.MM.JJJJ und einem
     visuell versteckten input[type=date], das der Kalender-Knopf per
     showPicker() oeffnet. Das Textfeld traegt weiterhin die bekannten
     Selektoren (id, data-field, data-s2); seinen ISO-Wert liefert dateValue().
  --------------------------------------------------------------------------- */

  // "TT.MM.JJJJ" -> "YYYY-MM-DD"; '' bei leerer, unvollstaendiger oder
  // ungueltiger Eingabe (parseISO faengt Ueberlaeufe wie den 31.04. ab).
  function deToISO(str) {
    const m = String(str || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (!m) return '';
    const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return parseISO(iso) ? iso : '';
  }
  // "YYYY-MM-DD" -> "TT.MM.JJJJ" ('' bleibt '')
  function isoToDE(iso) {
    const d = parseISO(iso);
    return d ? fmt(d) : '';
  }
  // ISO-Wert eines Datums-Textfeldes ('' wenn (noch) kein gueltiges Datum)
  function dateValue(el) {
    return el ? deToISO(el.value) : '';
  }
  // true, wenn etwas eingetippt wurde, das kein gueltiges Datum ergibt
  function dateBadInput(el) {
    return !!(el && String(el.value).trim() !== '' && !deToISO(el.value));
  }

  /* ---------------------------------------------------------------------------
     Icons: Outline-Icons im Lucide-Stil (viewBox 24, Strich 2, runde Enden).
     Farbe über currentColor (CSS), Grösse über die Klasse .bbr-icon.
  --------------------------------------------------------------------------- */
  const ICONS = {
    'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'x-circle': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'calendar': '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    'palette': '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
    'sliders': '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    'file': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    'phone': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    'external': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'mail': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'
  };
  function icon(name, size) {
    const px = size || 18;
    return `<svg class="bbr-icon bbr-icon-${name}" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" `
      + 'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
      + `aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
  }
  // Einheitliche Hinweis- und Fehlerboxen (Fehler: rote Box mit X-Icon)
  function infoBox(html, extraCls) {
    return `<div class="bbr-inline-hinweis is-info${extraCls ? ' ' + extraCls : ''}">`
      + `<span class="bbr-inline-icon">${icon('info')}</span><p>${html}</p></div>`;
  }
  function fehlerBox(text) {
    return `<div class="bbr-inline-hinweis is-block" role="alert">`
      + `<span class="bbr-inline-icon">${icon('x-circle')}</span><p>${text}</p></div>`;
  }

  // Markup eines Datumsfeldes. attr = zusaetzliche Attribute fuer das Textfeld
  // (z. B. data-field="von"), min/max begrenzen den Kalender.
  // Rest der Eingabehilfe (z. B. «MM.JJJJ» nach «01.»): bleibt beim Tippen hinter
  // dem Wert sichtbar. Passt die Eingabe nicht ins Raster TT.MM.JJJJ (z. B.
  // «1.4.2026»), wird keine Hilfe angezeigt.
  function datumMaskeRest(wert) {
    const maske = t('datum_placeholder');
    const v = wert || '';
    if (v.length >= maske.length) return '';
    for (let i = 0; i < v.length; i++) {
      const punkt = (i === 2 || i === 5);
      if (punkt ? v[i] !== '.' : !/\d/.test(v[i])) return '';
    }
    return maske.slice(v.length);
  }
  function datumMaskeHtml(wert) {
    return `<span class="bbr-date-mask-typed">${esc(wert || '')}</span>${esc(datumMaskeRest(wert))}`;
  }

  function dateField(o) {
    const iso = o.value || '';
    const dis = o.disabled ? ' disabled' : '';
    return `
      <div class="bbr-datefield">
        <div class="bbr-date-box">
        <input type="text" class="bbr-date-text" inputmode="numeric" autocomplete="off"
          placeholder="${esc(t('datum_placeholder'))}" maxlength="10"
          ${o.id ? `id="${o.id}"` : ''} ${o.attr || ''} value="${esc(isoToDE(iso))}"${dis}>
        <span class="bbr-date-mask" aria-hidden="true">${datumMaskeHtml(isoToDE(iso))}</span>
        <button type="button" class="bbr-date-cal" tabindex="-1"
          aria-label="${esc(t('kalender_oeffnen'))}"${dis}>
          ${icon('calendar', 17)}
        </button>
        <input type="date" class="bbr-date-native" tabindex="-1" aria-hidden="true"
          value="${esc(iso)}" min="${esc(o.min || '1940-01-01')}" max="${esc(o.max || '2060-12-31')}"${dis}>
        </div>
        <button type="button" class="bbr-date-tippen"${dis}>${t('datum_eintippen')}</button>
      </div>`;
  }

  // Versicherungsbeginn: 1. Januar nach Vollendung des 17. Altersjahres
  function bvgVersicherungsbeginn(birth) {
    const jahr17 = birth.getFullYear() + 17; // Jahr, in dem 17. Geburtstag liegt
    return new Date(jahr17 + 1, 0, 1);
  }
  // Datum, an dem das Referenzalter erreicht wird
  function referenzalterDatum(birth) {
    return addMonths(new Date(birth.getFullYear() + CONFIG.REFERENZALTER, birth.getMonth(), birth.getDate()), 0);
  }

  // Beitragsbefreiter Lohnanteil je nach Arbeitsunfähigkeitsgrad:
  //   0–49 %  → 0 %   (keine Befreiung)
  //   50–69 % → 50 %
  //   70–100 % → 100 %
  function befreiungssatz(grad) {
    if (grad >= 70) return 100;
    if (grad >= 50) return 50;
    return 0;
  }

  /* ---------------------------------------------------------------------------
     Kern-Berechnung Stufe 1
  --------------------------------------------------------------------------- */
  // 720-Tage-Grenze der Beitragsbefreiung (Vorgabe ILP):
  // - Start ist immer das Ereignisdatum (nicht «Beitragsbefreit ab», nicht die Wartefrist).
  // - Gezählt werden effektive Kalendertage mit echten Monatslängen (28/29/30/31).
  // - Gezählt werden nur Monate, deren Befreiungssatz (monatsSatz) >= 50 % ist;
  //   0-%-Monate innerhalb des Ereignisses werden übersprungen, setzen die Frist
  //   aber nicht zurück. Im Monat des Ereignisdatums zählen die Tage ab diesem Datum.
  // Rückgabe: Datum des 720. Tages (der Aufrufer rundet auf das Monatsende auf)
  // oder null, wenn die Grenze innerhalb der erfassten AUF nicht erreicht wird.
  function tag720Ab(alle, ereignis, endeAUF) {
    const max = CONFIG.MAX_BEFREIUNG_TAGE;
    let m = new Date(ereignis.getFullYear(), ereignis.getMonth(), 1);
    const letzterMonat = endeAUF ? new Date(endeAUF.getFullYear(), endeAUF.getMonth(), 1) : null;
    let gezaehlt = 0;
    for (let guard = 0; guard < 600; guard++) {
      if (letzterMonat && m > letzterMonat) return null;
      if (monatsSatz(alle, m).satz >= 50) {
        const ersterTag = monthIndex(m) === monthIndex(ereignis) ? ereignis.getDate() : 1;
        const tage = lastDayOfMonth(m).getDate() - ersterTag + 1;
        if (gezaehlt + tage >= max) {
          return new Date(m.getFullYear(), m.getMonth(), ersterTag + (max - gezaehlt) - 1);
        }
        gezaehlt += tage;
      }
      m = addMonths(m, 1);
    }
    return null;
  }

  // perioden: [{art, von:Date, bis:Date|null(bisAufWeiteres), grad:Number}]
  function berechne(perioden, birth) {
    const gruende = [];

    // 1) Nur Perioden mit AUF-Grad ≥ 50 % sind anspruchsrelevant
    const relevante = perioden.filter(p => p.grad >= CONFIG.MIN_AUF_GRAD);
    if (relevante.length === 0) {
      gruende.push(TB.abl02_grad);
      return { anspruch: false, gruende };
    }

    // chronologisch sortieren (offene Periode = bis auf weiteres ans Ende)
    relevante.sort((a, b) => a.von - b.von);
    const alle = [...perioden].sort((a, b) => a.von - b.von);

    // 2) Lückenlosigkeit der gesamten Arbeitsunfähigkeit prüfen (alle Grade):
    //    jede Folgeperiode beginnt spätestens am Tag nach dem Ende der vorherigen
    for (let i = 1; i < alle.length; i++) {
      const vorEnde = alle[i - 1].bis || new Date(8640000000000000); // offen = unendlich
      const erlaubterStart = addDays(vorEnde, 1);
      if (alle[i].von > erlaubterStart) {
        gruende.push(TB.abl02_luecke);
        break;
      }
    }
    if (gruende.length) return { anspruch: false, gruende };

    const beginnAUF = relevante[0].von;
    const offen = relevante.some(p => p.bis === null);
    // Periode mit dem spätesten Ende bestimmt das AUF-Ende
    const endePeriode = offen ? null : relevante.reduce((m, p) => (p.bis > m.bis ? p : m), relevante[0]);
    const endeAUF = endePeriode ? endePeriode.bis : null;
    // Endet die AUF mit einer Schwangerschaft, ist das Bis-Datum die Geburt:
    // ab der Geburt gilt Mutterschaft, für die keine Beitragsbefreiung besteht.
    const mutterschaft = !!(endePeriode && endePeriode.art === 'Schwangerschaft');

    // 3) Mindestdauer ≥ 90 Tage (nur prüfbar bei abgeschlossener Periode)
    if (!offen) {
      const tage = diffDaysInclusive(beginnAUF, endeAUF);
      if (tage < CONFIG.MIN_AUF_TAGE) {
        gruende.push(TB.abl02_dauer);
        return { anspruch: false, gruende };
      }
    }

    // 4) Altersprüfung: massgebend ist das Alter beim Beginn des Ereignisses
    //    (frühestes «Von» aller zusammenhängenden Perioden), nicht das heutige
    //    Alter und nicht der Beginn einzelner Folgeperioden. Begann die AUF vor
    //    dem Referenzalter, wird der Anspruch weiter geprüft.
    const ereignisBeginn = alle[0].von;
    const versichertAb = bvgVersicherungsbeginn(birth);
    if (ereignisBeginn < versichertAb) {
      gruende.push(TB.abl02_alter18);
      return { anspruch: false, gruende };
    }
    const refDatum = referenzalterDatum(birth);
    if (refDatum <= ereignisBeginn) {
      gruende.push(TB.abl02_referenzalter);
      return { anspruch: false, gruende };
    }

    // 5) Wartefrist: ab dem Startmonat (Monatsregel auf den AUF-Beginn) werden
    //    Kalendermonate gezählt, deren dominanter AUF-Grad einen Befreiungssatz
    //    >= 50 % ergibt. Sobald 3 solche Monate erreicht sind, ist die Wartefrist
    //    erfüllt; die Beitragsbefreiung beginnt am 1. des Folgemonats.
    //    AUF-Beginn 1.–15. → Startmonat zählt; ab dem 16. → erst der Folgemonat.
    const stichtag = CONFIG.MONATSREGEL_STICHTAG;
    let wartefristBeginn = new Date(beginnAUF.getFullYear(), beginnAUF.getMonth(), 1);
    if (beginnAUF.getDate() > stichtag) {
      wartefristBeginn = addMonths(wartefristBeginn, 1);
    }
    const grenzeMonat = offen
      ? new Date(heute().getFullYear(), heute().getMonth(), 1)
      : new Date(endeAUF.getFullYear(), endeAUF.getMonth(), 1);
    const wartefristMonate = []; // nur die relevanten Monate (AUF-Satz >= 50)
    {
      let m = new Date(wartefristBeginn), guard = 0;
      while (wartefristMonate.length < CONFIG.WARTEFRIST_MONATE && guard < 360) {
        if (!offen && m > grenzeMonat) break;
        if (monatsSatz(alle, m).satz >= 50) wartefristMonate.push(new Date(m));
        m = addMonths(m, 1); guard++;
      }
    }
    // Weniger als 3 relevante Monate mit AUF >= 50 % → Wartefrist nicht erfüllt
    if (wartefristMonate.length < CONFIG.WARTEFRIST_MONATE) {
      gruende.push(TB.abl02_dauer);
      return { anspruch: false, gruende };
    }
    // Liegen nicht relevante Monate (z. B. AUF < 50 %) dazwischen, wird die
    // Wartefrist in die jeweiligen Zeitabschnitte der relevanten Monate aufgeteilt.
    const wartefristAbschnitte = gruppiereMonate(wartefristMonate);
    const letzterWartefristMonat = wartefristMonate[wartefristMonate.length - 1];
    // Anzeige-Beginn der Wartefrist = erster relevanter Monat
    wartefristBeginn = wartefristMonate[0];
    const beginnBefreiung = addMonths(
      new Date(letzterWartefristMonat.getFullYear(), letzterWartefristMonat.getMonth(), 1), 1);
    const wartefristEnde = addDays(beginnBefreiung, -1);

    // 6) Ende der Beitragsbefreiung nach Monatsregel auf das AUF-Ende:
    //    AUF-Ende 1.–15. → ganzer Monat gilt als gesund → Ende = letzter Tag des Vormonats
    //    AUF-Ende ab dem 16. → Monat gilt noch als arbeitsunfähig → Ende = letzter Tag dieses Monats
    let endeBefreiung = null;        // null = bis auf weiteres
    let monatsregelHinweis = false;
    if (!offen) {
      if (endeAUF.getDate() <= stichtag) {
        endeBefreiung = lastDayOfMonth(addMonths(endeAUF, -1));
        monatsregelHinweis = true;
      } else {
        endeBefreiung = lastDayOfMonth(endeAUF);
      }
      // Befreiung endet vor ihrem Beginn → effektiv keine Beitragsbefreiung
      if (endeBefreiung < beginnBefreiung) {
        gruende.push(TB.abl02_dauer);
        return { anspruch: false, gruende };
      }
    }

    // Referenzalter begrenzt die Befreiung: Sie läuft bis zum Ende des Monats,
    // in dem das Referenzalter erreicht wird (Altersrente ab dem 1. des
    // Folgemonats, Vorgabe ILP). Auch bei Geburtstag am 1. gilt der ganze Monat.
    const refGrenze = lastDayOfMonth(refDatum);
    let begrenztRef = false; // Rentenalter wird während der erfassten AUF erreicht
    if (endeBefreiung === null || endeBefreiung > refGrenze) {
      endeBefreiung = refGrenze;
      begrenztRef = true;
    }
    // Wartefrist endet erst nach Erreichen des Referenzalters → keine Befreiung mehr möglich
    if (endeBefreiung < beginnBefreiung) {
      gruende.push(TB.abl02_referenzalter);
      return { anspruch: false, gruende };
    }

    // Beitragsbefreiung dauert höchstens 720 Tage (siehe tag720Ab).
    const tag720 = tag720Ab(alle, ereignisBeginn, offen ? null : endeAUF);
    let begrenzt24 = false;
    if (tag720) {
      const maxEnde = lastDayOfMonth(tag720);
      if (endeBefreiung > maxEnde) {
        endeBefreiung = maxEnde;
        begrenzt24 = true;
      }
    }
    // Hinweis Rentenalter nur, wenn das Referenzalter das Ende tatsächlich bestimmt
    if (begrenzt24) begrenztRef = false;
    // Ab diesem Datum erlischt der Anspruch: 1. des Monats nach Erreichen des Rentenalters
    const erloeschenAb = new Date(refDatum.getFullYear(), refDatum.getMonth() + 1, 1);

    // Bei 720-Tage-Begrenzung ist das Ende konkret -> nicht mehr «bis auf weiteres»
    // Ebenso, wenn das Referenzalter bereits erreicht ist (Anfrage trifft erst
    // nach dem ordentlichen Rücktritt ein): die Befreiung ist dann abgeschlossen.
    const offenAnzeige = offen && !begrenzt24 && refGrenze >= heute();

    // Monatsweise Aufstellung der Befreiungsperiode; daraus die nach Satz
    // gruppierten Abschnitte (nur Monate mit Satz >= 50 gelten als befreit,
    // jeder Monat wird vollständig ausgewiesen).
    let anzeigeEnde;
    if (offenAnzeige) {
      const hm = new Date(heute().getFullYear(), heute().getMonth(), 1);
      anzeigeEnde = hm > beginnBefreiung ? hm : new Date(beginnBefreiung);
    } else {
      anzeigeEnde = new Date(endeBefreiung.getFullYear(), endeBefreiung.getMonth(), 1);
    }
    const befreiungMonate = [];
    {
      let m = new Date(beginnBefreiung.getFullYear(), beginnBefreiung.getMonth(), 1), i = 0;
      while (m <= anzeigeEnde && i < 120) {
        befreiungMonate.push({ monat: new Date(m), satz: monatsSatz(alle, m).satz });
        m = addMonths(m, 1); i++;
      }
    }
    const abschnitte = abschnitteAusMonaten(befreiungMonate);

    return {
      anspruch: true,
      alle,
      beginnAUF,
      endeAUF,
      offen: offenAnzeige,
      wartefristBeginn,
      wartefristEnde,
      wartefristAbschnitte,
      beginnBefreiung,
      endeBefreiung,
      monatsregelHinweis,
      mutterschaft,
      begrenzt24,
      begrenztRef,
      erloeschenAb,
      ereignisBeginn,
      tag720,
      abschnitte,
      refDatum
    };
  }

  /* ---------------------------------------------------------------------------
     UI – Wizard-Steuerung
  --------------------------------------------------------------------------- */
  const state = {
    step: 0,
    grund: { f1: null, f2: null, f3: null, f4: null, f5: null },
    person: { geburtsdatum: '', geschlecht: '' },
    perioden: [], // wird beim Betreten von Step 3 initialisiert
    gleichesEreignis: null, // 'ja' | 'nein': Krankheit und Unfall gleiches Ereignis? (Schritt 4)
    ahvNr: '', // optionale AHV-/Versichertennummer als Referenz auf dem PDF
    stufe2: {
      lohnprogramm: null,    // 'ja' | 'nein' (Frage 1)
      uebermittlung: null,   // (ausser Betrieb) Übermittlungsart der Lohnmeldung
      eintritt12: null,      // 'ja' | 'nein'
      eintrittsdatum: '',
      lohnart: null,         // 'fix' | 'variabel'
      fixerLohn: '',
      loehne: {}             // { 'YYYY-MM': 'betrag' } für variablen Lohn
    }
  };

  let root;

  // Ereignisdatum = ältestes «Von» aller erfassten AUF-Perioden
  function ereignisdatum() {
    const daten = state.perioden.map(p => parseAufDatum(p.von)).filter(Boolean);
    if (!daten.length) return null;
    return new Date(Math.min(...daten.map(d => d.getTime())));
  }

  // Gesamtspanne der erfassten AUF (frühestes «Von» bis spätestes «Bis», inkl.).
  // Bei mindestens einer offenen Periode nicht bestimmbar -> null (keine Sperre).
  function aufSpanneTage() {
    const vons = [], bisse = [];
    let offen = false;
    state.perioden.forEach(p => {
      const v = parseAufDatum(p.von);
      if (v) vons.push(v);
      if (p.bisAufWeiteres) { offen = true; return; }
      const b = parseAufDatum(p.bis);
      if (b) bisse.push(b);
    });
    if (offen || !vons.length || !bisse.length) return null;
    const von = new Date(Math.min(...vons.map(d => d.getTime())));
    const bis = new Date(Math.max(...bisse.map(d => d.getTime())));
    if (bis < von) return null;
    return diffDaysInclusive(von, bis);
  }

  // Lücke zwischen den erfassten AUF-Perioden? Gleiche Logik wie in berechne():
  // jede Folgeperiode muss spätestens am Tag nach dem Ende der vorherigen beginnen.
  // Nur Zeilen mit vollständigen Datumsangaben werden berücksichtigt.
  function aufHatLuecke() {
    const ps = state.perioden
      .map(p => ({
        von: parseAufDatum(p.von),
        bis: p.bisAufWeiteres ? new Date(8640000000000000) : parseAufDatum(p.bis)
      }))
      .filter(p => p.von && p.bis)
      .sort((a, b) => a.von - b.von);
    for (let i = 1; i < ps.length; i++) {
      if (ps[i].von > addDays(ps[i - 1].bis, 1)) return true;
    }
    return false;
  }

  // Monate für die variable Lohneingabe: ab dem Vormonat des Ereignismonats
  // bis zu 12 Monate zurück (bzw. ab Eintrittsmonat, falls Eintritt < 12 Monate).
  function lohnMonate() {
    const ereignis = ereignisdatum();
    if (!ereignis) return [];
    const ende = addMonths(new Date(ereignis.getFullYear(), ereignis.getMonth(), 1), -1);
    let anzahl = 12;
    if (state.stufe2.eintritt12 === 'ja' && state.stufe2.eintrittsdatum) {
      const eintritt = parseISO(state.stufe2.eintrittsdatum);
      if (eintritt) {
        const months = (ende.getFullYear() - eintritt.getFullYear()) * 12
          + (ende.getMonth() - eintritt.getMonth()) + 1;
        anzahl = Math.max(1, Math.min(12, months));
      }
    }
    const monate = [];
    for (let i = 0; i < anzahl; i++) monate.push(addMonths(ende, -i));
    return monate; // neuester Monat zuerst
  }

  function go(step) {
    state.step = step;
    render();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /* ----- Step-Renderer ----- */
  // Durchgehender Stepper über die fünf Schritte. Bereits besuchte Schritte sind
  // anklickbar (Rücksprung).
  function renderStepper() {
    const steps = t('steps');
    return `<ol class="bbr-stepper">${steps.map((label, i) => {
      const cls = i === state.step ? 'active' : (i < state.step ? 'done' : '');
      const clickable = i < state.step;
      return `<li class="${cls}${clickable ? ' clickable' : ''}"${clickable ? ` data-action="goto" data-goto="${i}"` : ''}>
         <span class="bbr-step-num">${i + 1}</span><span class="bbr-step-label">${label}</span>
       </li>`;
    }).join('')}</ol>`;
  }

  function stepIntro() {
    return `
      <div class="bbr-card">
        <div class="bbr-infobox">
          <p>${TB.intro}</p>
        </div>
        ${infoBox(TB.introHinweis)}
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-primary" data-action="next">${t('start')}</button>
        </div>
      </div>`;
  }

  // badValue = Antwort, die ein Ausschlusskriterium auslöst; badText wird dann
  // direkt unter der Frage eingeblendet. kind 'info' = Spezialfall (Info-Box) statt Ablehnung (Fehlerbox).
  function radioRow(name, label, badValue, badText, kind) {
    const sel = state.grund[name];
    const triggered = sel === badValue;
    const info = kind === 'info';
    return `
      <div class="bbr-question bbr-q-zeile${triggered ? (info ? ' bbr-question-info' : ' bbr-question-warn') : ''}">
        <p class="bbr-q-text">${label}</p>
        <div class="bbr-radio-group">
          <label class="bbr-radio ${sel === 'ja' ? 'checked' : ''}">
            <input type="radio" name="${name}" value="ja" ${sel === 'ja' ? 'checked' : ''}> ${t('ja')}
          </label>
          <label class="bbr-radio ${sel === 'nein' ? 'checked' : ''}">
            <input type="radio" name="${name}" value="nein" ${sel === 'nein' ? 'checked' : ''}> ${t('nein')}
          </label>
        </div>
        ${triggered ? (info ? infoBox(badText) : fehlerBox(badText)) : ''}
      </div>`;
  }

  // Ja/Nein-Frage zum Lohnprogramm: kein Ausschlusskriterium, aber Pflichtfrage
  // (auch nach «Ja, alle Grundvoraussetzungen treffen zu»). Wird im Schlussergebnis ausgewertet.
  function lohnprogrammFrage() {
    const val = state.stufe2.lohnprogramm;
    const tip = t('lohnprogramm_tip');
    return `
      <div class="bbr-question bbr-q-zeile bbr-q-lohnprogramm">
        <div class="bbr-q-haupt">
          <p class="bbr-q-text">${t('lohnprogramm_frage')}</p>
          <button type="button" class="bbr-info-tip" data-action="toggle-tip"
            aria-controls="bbr-tip-lohnprogramm" aria-expanded="false">${icon('info')}${t('lohnprogramm_tip_titel')}</button>
        </div>
        ${radioGroup('lohnprogramm', val, jaNein())}
        <div class="bbr-tip-box" id="bbr-tip-lohnprogramm" hidden>${tip.map(x => `<p>${esc(x)}</p>`).join('')}</div>
      </div>`;
  }

  function stepGrund() {
    return `
      <div class="bbr-card">
        <h2 class="bbr-h2">${t('grund_titel')}</h2>
        ${radioRow('f1', t('f1_frage'), 'nein', TB.f1_nein)}
        ${radioRow('f2', t('f2_frage'), 'nein', TB.f2_nein)}
        ${radioRow('f3', t('f3_frage'), 'nein', TB.f3_nein)}
        ${radioRow('f4', t('f4_frage'), 'ja', TB.f4_ja)}
        ${radioRow('f5', t('f5_frage'), 'ja', TB.f5_ja)}
        <div class="bbr-alle-ok">
          <p>${t('grund_alle_text')}</p>
          <button type="button" class="bbr-btn bbr-btn-ghost" data-action="grund-alle-ok">${t('grund_alle_button')}</button>
        </div>
        <div class="bbr-q-abschnitt">
          ${lohnprogrammFrage()}
        </div>
        <div id="bbr-grund-error"></div>
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-ghost" data-action="back">${t('zurueck')}</button>
          <button class="bbr-btn bbr-btn-primary" data-action="grund-next">${t('weiter')}</button>
        </div>
      </div>`;
  }

  // Auswertung der fünf Grundvoraussetzungen (Fragen 1–3: «Nein» schliesst aus;
  // Frage 4 Urlaub und Frage 5 Invalidenrente: «Ja» ist ein Spezialfall):
  //   'fehlend'   – nicht alle Fragen beantwortet
  //   'ok'        – normale Anspruchsberechnung
  //   'ablehnung' – mindestens eine der Fragen 1–3 mit «Nein» (hat Vorrang)
  //   'fachteam'  – Fragen 1–3 erfüllt, aber Urlaub und/oder Invalidenrente «Ja»
  function grundStatus(g) {
    if (['f1', 'f2', 'f3', 'f4', 'f5'].some(k => g[k] == null)) return 'fehlend';
    if (g.f1 === 'nein' || g.f2 === 'nein' || g.f3 === 'nein') return 'ablehnung';
    if (g.f4 === 'ja' || g.f5 === 'ja') return 'fachteam';
    return 'ok';
  }

  function pruefeGrund() {
    const g = state.grund;
    const status = grundStatus(g);
    if (status === 'fehlend') {
      return { ok: false, fehlend: true, fachteam: false, saetze: [] };
    }
    const saetze = [];
    if (g.f1 === 'nein') saetze.push(TB.f1_nein);
    if (g.f2 === 'nein') saetze.push(TB.f2_nein);
    if (g.f3 === 'nein') saetze.push(TB.f3_nein);
    if (g.f4 === 'ja') saetze.push(TB.f4_ja);
    if (g.f5 === 'ja') saetze.push(TB.f5_ja);
    return { ok: status === 'ok', fehlend: false, fachteam: status === 'fachteam', saetze };
  }

  function stepPerson() {
    const p = state.person;
    const s = state.stufe2;
    const kind = personStatusKind();
    const blockiert = !!(kind && kind !== 'ok');
    // Lohn-Felder nur, wenn kein Lohnprogramm verwendet wird (ja => ausblenden)
    const zeigeLohnfelder = s.lohnprogramm !== 'ja';
    const lohnfelder = zeigeLohnfelder ? `
        <div class="bbr-question">
          <p class="bbr-q-text">${t('lohnart_frage')}</p>
          ${radioGroup('lohnart', s.lohnart, [{ value: 'fix', label: t('lohnart_fix') }, { value: 'variabel', label: t('lohnart_variabel') }])}
        </div>
        <div class="bbr-question">
          <p class="bbr-q-text">${t('eintritt12_frage')}</p>
          ${radioGroup('eintritt12', s.eintritt12, jaNein())}
        </div>
        ${s.eintritt12 === 'ja' ? `
        <div class="bbr-field">
          <label for="bbr-eintritt">${t('eintrittsdatum_label')}</label>
          ${dateField({ id: 'bbr-eintritt', attr: 'data-s2="eintrittsdatum"', value: s.eintrittsdatum, min: toISO(aufDatumMin()), max: toISO(aufDatumMax()) })}
          <div id="bbr-eintritt-err">${eintrittFehlerText() ? fehlerBox(eintrittFehlerText()) : ''}</div>
        </div>` : ''}` : '';
    return `
      <div class="bbr-card">
        <h2 class="bbr-h2">${t('person_titel')}</h2>
        <div class="bbr-field-row">
          <div class="bbr-field">
            <label for="bbr-gb">${t('geburtsdatum')}</label>
            ${dateField({ id: 'bbr-gb', value: p.geburtsdatum, max: toISO(heute()) })}
          </div>
          <div class="bbr-question">
            <p class="bbr-q-text">${t('geschlecht')}</p>
            <div class="bbr-radio-group">
              <label class="bbr-radio ${p.geschlecht === 'weiblich' ? 'checked' : ''}">
                <input type="radio" name="geschlecht" value="weiblich" ${p.geschlecht === 'weiblich' ? 'checked' : ''}> ${t('weiblich')}
              </label>
              <label class="bbr-radio ${p.geschlecht === 'maennlich' ? 'checked' : ''}">
                <input type="radio" name="geschlecht" value="maennlich" ${p.geschlecht === 'maennlich' ? 'checked' : ''}> ${t('maennlich')}
              </label>
            </div>
          </div>
        </div>
        <div id="bbr-person-warn">${personWarnHtmlFor(kind)}</div>
        ${ahvFeld()}
        ${lohnfelder}
        <div id="bbr-person-error"></div>
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-ghost" data-action="back">${t('zurueck')}</button>
          <button class="bbr-btn bbr-btn-primary" id="bbr-person-next" data-action="person-next" ${blockiert ? 'disabled' : ''}>${t('weiter')}</button>
        </div>
      </div>`;
  }

  function warnBox(text) { return fehlerBox(text); }
  // Status des Geburtsdatums: null (leer), 'ungueltig' oder 'ok'. Eine
  // altersbedingte Ablehnung erfolgt hier bewusst nicht: massgebend ist das
  // Alter beim Beginn der Arbeitsunfähigkeit (Prüfung in berechne()).
  function personStatusKind() {
    const birth = parseISO(state.person.geburtsdatum);
    if (!birth) return null;
    const minDate = new Date(1940, 0, 1);
    if (birth < minDate || birth > heute()) return 'ungueltig';
    return 'ok';
  }
  function personWarnHtmlFor(kind) {
    if (kind === 'ungueltig') return warnBox(t('geburtsdatum_ungueltig'));
    return '';
  }

  // Aktualisiert Hinweis + Weiter-Button, ohne das Datumsfeld neu zu rendern
  // (sonst ginge bei jedem change der Fokus aus dem Geburtsdatum-Feld verloren).
  // showError=false: nur Button-Status (während der Eingabe);
  // showError=true: zusätzlich die Fehlermeldung (beim Verlassen des Feldes).
  function updatePersonWarn(showError) {
    const warn = root.querySelector('#bbr-person-warn');
    if (!warn) return;
    let kind = personStatusKind();
    // Unvollständige oder unmögliche Eingabe (z.B. 31.04.): dateValue() liefert
    // dafür '', das Feld ist aber nicht leer. Als 'ungueltig' behandeln.
    const gb = root.querySelector('#bbr-gb');
    if (dateBadInput(gb)) kind = 'ungueltig';
    const blockiert = !!(kind && kind !== 'ok');
    warn.innerHTML = showError ? personWarnHtmlFor(kind) : '';
    const btn = root.querySelector('#bbr-person-next');
    if (btn) btn.disabled = blockiert;
  }

  // Fehlermeldung direkt am Datumsfeld, wenn das Datum ausserhalb des
  // zulässigen Bereichs liegt (wird bei der Eingabe ein-/ausgeblendet).
  // Zusätzlich beim «Von»: Beginn der Arbeitsunfähigkeit vor dem Eintrittsdatum.
  function aufDatumFehler(field, iso, idx) {
    if (aufDatumAusserhalb(iso)) return aufDatumFehlerText();
    if (field === 'von' && aufVorEintritt(iso)) return TB.auf_vor_eintritt;
    if (field === 'von' && idx !== undefined) {
      const j = aufUeberschneidung(state.perioden, idx);
      if (j >= 0) return aufUeberschneidungText(j);
    }
    // «Bis» vor «Von»: sofort melden, sobald beide Daten vollständig sind
    if (field === 'bis' && idx !== undefined && state.perioden[idx]) {
      const v = parseAufDatum(state.perioden[idx].von), b = parseAufDatum(iso);
      if (v && b && b < v) return t('val_bis_vor_von');
    }
    return '';
  }
  // Für die Prüfung massgebendes «Bis» einer Zeile (leer bei «bis auf weiteres»)
  function aufBisWert(p) {
    return (p.bisAufWeiteres && p.art !== 'Schwangerschaft') ? '' : p.bis;
  }
  function aufDatumFehlerHtml(field, iso, idx) {
    const txt = aufDatumFehler(field, iso, idx);
    return `<div class="bbr-date-err" data-err="${field}"${txt ? '' : ' hidden'}>${fehlerBox(txt)}</div>`;
  }
  // eigen=true: Aufruf durch das Feld selbst (Eingabe/Verlassen). Sonst (Sammel-
  // Aktualisierung aller Zeilen) bleibt eine Meldung «ungültiges Datum» stehen,
  // bis im betroffenen Feld selbst wieder getippt wird.
  function updateAufDatumFehler(rowEl, field, iso, eigen) {
    const el = rowEl.querySelector(`.bbr-date-err[data-err="${field}"]`);
    if (!el) return;
    if (el.dataset.ungueltig === '1') {
      if (!eigen) return;
      delete el.dataset.ungueltig;
    }
    const txt = aufDatumFehler(field, iso, Number(rowEl.dataset.idx));
    el.hidden = !txt;
    el.querySelector('p').textContent = txt;
    const inp = rowEl.querySelector(`.bbr-date-text[data-field="${field}"]`);
    if (inp) { if (txt) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  }

  // Beim Verlassen eines «Von»-/«Bis»-Feldes: unvollständige oder unmögliche
  // Eingabe (z.B. 31.06.2026, 29.02.2025) sofort direkt unter dem Feld melden.
  // Gültige oder leere Eingabe: nur die fachlichen Prüfungen (wie bei der Eingabe).
  // Die Meldung verschwindet mit der nächsten Eingabe im Feld.
  function pruefeAufDatumBeimVerlassen(rowEl, field, inp) {
    if (inp.disabled || !dateBadInput(inp)) {
      updateAufDatumFehler(rowEl, field, dateValue(inp), true);
      return;
    }
    const el = rowEl.querySelector(`.bbr-date-err[data-err="${field}"]`);
    if (!el) return;
    el.hidden = false;
    el.dataset.ungueltig = '1';
    el.querySelector('p').textContent = t('zeile_prefix', { n: Number(rowEl.dataset.idx) + 1 }) +
      t(field === 'von' ? 'val_von_ungueltig' : 'val_bis_ungueltig');
    inp.setAttribute('aria-invalid', 'true');
  }

  function periodeRow(p, i) {
    // «Schwangerschaft» nur bei nicht-männlichen Personen anbieten
    const istMann = state.person.geschlecht === 'maennlich';
    const arten = istMann ? ['Krankheit', 'Unfall'] : ['Krankheit', 'Schwangerschaft', 'Unfall'];
    const istSchwanger = p.art === 'Schwangerschaft';
    const vonD = parseAufDatum(p.von), bisD = parseAufDatum(p.bis);
    const tage = (p.von && p.bisAufWeiteres) ? t('offen')
      : (vonD && bisD && bisD >= vonD) ? diffDaysInclusive(vonD, bisD) : '–';
    return `
      <div class="bbr-periode" data-idx="${i}">
        <div class="bbr-p-field">
          <label>${t('grund_label')}</label>
          <select data-field="art">
            <option value="" disabled ${!p.art ? 'selected' : ''}>${t('grund_waehlen')}</option>
            ${arten.map(a => `<option value="${a}" ${p.art === a ? 'selected' : ''}>${artText(a)}</option>`).join('')}
          </select>
        </div>
        <div class="bbr-p-field">
          <label>${t('von')}</label>
          ${dateField({ attr: `data-field="von"${aufDatumFehler('von', p.von, i) ? ' aria-invalid="true"' : ''}`, value: p.von, min: toISO(aufDatumMin()), max: toISO(aufDatumMax()) })}
        </div>
        <div class="bbr-p-field">
          <label>${t('bis')}</label>
          ${dateField({ attr: `data-field="bis"${aufDatumFehler('bis', aufBisWert(p), i) ? ' aria-invalid="true"' : ''}`, value: p.bis, disabled: (p.bisAufWeiteres && !istSchwanger), min: toISO(aufDatumMin()), max: toISO(aufDatumMax()) })}
          ${!istSchwanger ? `<label class="bbr-checkbox">
            <input type="checkbox" data-field="baw" ${p.bisAufWeiteres ? 'checked' : ''}> ${t('baw')}
          </label>` : ''}
        </div>
        <div class="bbr-p-field bbr-p-tage">
          <label>${t('tage')}</label>
          <output>${tage}</output>
        </div>
        <div class="bbr-p-field">
          <label>${t('auf_grad_label')}</label>
          <input type="text" inputmode="numeric" maxlength="3" data-field="grad" value="${esc(p.grad)}" placeholder="0–100">
        </div>
        <div class="bbr-p-field bbr-p-del">
          <label>&nbsp;</label>
          <button class="bbr-row-del" data-action="del-row" data-idx="${i}" title="${esc(t('zeile_loeschen'))}"
            aria-label="${esc(t('zeile_loeschen'))}"
            ${state.perioden.length < 2 ? 'disabled' : ''}>${icon('trash')}<span class="bbr-del-text">${t('zeile_loeschen')}</span></button>
        </div>
        ${aufDatumFehlerHtml('von', p.von, i)}
        ${aufDatumFehlerHtml('bis', aufBisWert(p), i)}
      </div>`;
  }

  // Überschneidung der AUF-Zeilen: liefert den Index der ersten früher erfassten
  // Zeile, deren Zeitraum sich mit Zeile idx überschneidet (sonst -1). Zeilen
  // ohne gültiges «Von» oder ohne «Bis» (und nicht «bis auf weiteres») zählen nicht.
  function aufZeitraum(p) {
    const v = parseAufDatum(p.von);
    if (!v) return null;
    if (p.bisAufWeiteres && p.art !== 'Schwangerschaft') return { von: v, bis: null };
    const b = parseAufDatum(p.bis);
    return (b && b >= v) ? { von: v, bis: b } : null;
  }
  function aufUeberschneidung(perioden, idx) {
    const a = aufZeitraum(perioden[idx] || {});
    if (!a) return -1;
    for (let j = 0; j < idx; j++) {
      const b = aufZeitraum(perioden[j]);
      if (!b) continue;
      const aVorB = a.bis !== null && a.bis < b.von;
      const bVorA = b.bis !== null && b.bis < a.von;
      if (!aVorB && !bVorA) return j;
    }
    return -1;
  }
  function aufUeberschneidungText(j) {
    return t('ueberschneidung', { n: j + 1 });
  }
  function aufHatUeberschneidung() {
    return state.perioden.some((p, i) => aufUeberschneidung(state.perioden, i) >= 0);
  }

  // Eine Periodenzeile ist vollständig, wenn Von und (Bis oder «bis auf weiteres»)
  // gesetzt sind, Bis nicht vor Von liegt und ein gültiger AUF-Grad (0–100 %) erfasst ist.
  function periodeVollstaendig(p) {
    if (!p || !p.art) return false;
    if (!parseAufDatum(p.von)) return false;
    if (!p.bisAufWeiteres) {
      if (!p.bis) return false;
      const v = parseAufDatum(p.von), b = parseAufDatum(p.bis);
      if (!v || !b || b < v) return false;
    }
    const g = Number(p.grad);
    if (p.grad === '' || isNaN(g) || g < 0 || g > 100) return false;
    return true;
  }

  // Hinweistext, wenn mehrere unterschiedliche AUF-Gründe erfasst wurden
  function aufMehrereGruendeText(gruende) {
    return t('mehrere_gruende', { gruende: gruende.map(artText).join(', ') });
  }

  // Pflichtfrage «gleiches Ereignis?» nötig: mindestens eine Krankheits- und
  // eine Unfall-Zeile, deren Zeiträume ohne Unterbruch aufeinanderfolgen oder
  // sich überschneiden. Nur Zeilen mit vollständigen Datumsangaben zählen.
  function ereignisFrageNoetig() {
    const fern = new Date(8640000000000000);
    const zeitraeume = art => state.perioden
      .filter(p => p.art === art)
      .map(p => ({ von: parseAufDatum(p.von), bis: p.bisAufWeiteres ? fern : parseAufDatum(p.bis) }))
      .filter(p => p.von && p.bis && p.bis >= p.von);
    const k = zeitraeume('Krankheit'), u = zeitraeume('Unfall');
    const anschluss = (a, b) => (a.bis >= fern || b.von <= addDays(a.bis, 1));
    return k.some(a => u.some(b => anschluss(a, b) && anschluss(b, a)));
  }

  // «Anspruch prüfen» gesperrt: über 720 Tage oder Pflichtfrage nicht mit «Ja» beantwortet
  function aufPruefenGesperrt() {
    const spanne = aufSpanneTage();
    if (spanne !== null && spanne > 720) return true;
    if (state.perioden.some(p => aufVorEintritt(p.von))) return true;
    if (aufHatUeberschneidung()) return true;
    return ereignisFrageNoetig() && state.gleichesEreignis !== 'ja';
  }

  // Markup der Pflichtfrage; setzt die Auswahl zurück, sobald die
  // Voraussetzungen nicht mehr erfüllt sind.
  function ereignisFrageHtml() {
    if (!ereignisFrageNoetig()) { state.gleichesEreignis = null; return ''; }
    const val = state.gleichesEreignis;
    return `
      <div class="bbr-question${val === 'nein' ? ' bbr-question-warn' : ''}">
        <p class="bbr-q-text">${t('ereignis_frage')}</p>
        ${radioGroup('gleichesEreignis', val, jaNein())}
        ${val === 'nein' ? fehlerBox(TB.auf_zwei_ereignisse) : ''}
      </div>`;
  }

  function stepAUF() {
    if (state.perioden.length === 0) {
      state.perioden.push({ art: '', von: '', bis: '', bisAufWeiteres: false, grad: '' });
    }
    // Bei männlichen Personen ist «Schwangerschaft» nicht zulässig -> Auswahl zurücksetzen
    if (state.person.geschlecht === 'maennlich') {
      state.perioden.forEach(p => { if (p.art === 'Schwangerschaft') p.art = ''; });
    }
    const letzteOk = periodeVollstaendig(state.perioden[state.perioden.length - 1]);
    const hatSchwangerschaft = state.perioden.some(p => p.art === 'Schwangerschaft');
    // mehrere unterschiedliche Gründe erfasst?
    const gruende = [...new Set(state.perioden.map(p => p.art).filter(Boolean))];
    const spanne = aufSpanneTage();
    const ueber720 = spanne !== null && spanne > 720;
    return `
      <div class="bbr-card bbr-step-auf">
        <h2 class="bbr-h2">${t('auf_titel')}</h2>
        <p class="bbr-q-text">${t('auf_lead')}</p>
        <div class="bbr-perioden">
          ${state.perioden.map((p, i) => periodeRow(p, i)).join('')}
        </div>
        <div class="bbr-add-wrap">
          <button class="bbr-btn bbr-btn-ghost bbr-add" id="bbr-add-btn" data-action="add-row" ${letzteOk ? '' : 'disabled'}>${icon('plus')}${t('zeile_hinzufuegen')}</button>
          <span class="bbr-add-hint" id="bbr-add-hint" ${letzteOk ? 'hidden' : ''}>${icon('info', 16)}${t('zeile_unvollstaendig')}</span>
        </div>
        ${hatSchwangerschaft ? infoBox(t('schwangerschaft_hinweis')) : ''}
        ${gruende.length > 1 ? infoBox(aufMehrereGruendeText(gruende)) : ''}
        <div id="bbr-ereignis-frage">${ereignisFrageHtml()}</div>
        <div id="bbr-luecke-warn">${warnLueckeHtml(aufHatLuecke())}</div>
        <div id="bbr-720-warn">${warn720Html(ueber720)}</div>
        <div id="bbr-auf-error"></div>
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-ghost" data-action="back">${t('zurueck')}</button>
          <button class="bbr-btn bbr-btn-primary" id="bbr-auf-pruefen" data-action="auf-pruefen" ${aufPruefenGesperrt() ? 'disabled' : ''}>${t('anspruch_pruefen')}</button>
        </div>
      </div>`;
  }

  // 720-Tage-Sperre: gut sichtbarer Block-Hinweis, wenn der erfasste AUF-Zeitraum
  // länger als 720 Tage dauert.
  function warn720Html(ueber720) {
    return ueber720 ? fehlerBox(TB.auf_max720) : '';
  }

  // Lücken-Hinweis: nur sichtbar, wenn die erfassten Perioden nicht lückenlos sind.
  function warnLueckeHtml(hatLuecke) {
    return hatLuecke ? infoBox(TB.auf_luecke) : '';
  }

  // Aktualisiert Hinweise + «Anspruch prüfen»-Button bei Datums-Eingaben, ohne
  // die Periodenzeilen neu zu rendern (Fokus im Datumsfeld bleibt erhalten).
  function update720Warn() {
    root.querySelectorAll('.bbr-periode').forEach(rowEl => {
      const p = state.perioden[Number(rowEl.dataset.idx)];
      if (p) {
        updateAufDatumFehler(rowEl, 'von', p.von);
        updateAufDatumFehler(rowEl, 'bis', aufBisWert(p));
      }
    });
    const spanne = aufSpanneTage();
    const ueber720 = spanne !== null && spanne > 720;
    const box = root.querySelector('#bbr-720-warn');
    if (box) box.innerHTML = warn720Html(ueber720);
    const lueckeBox = root.querySelector('#bbr-luecke-warn');
    if (lueckeBox) lueckeBox.innerHTML = warnLueckeHtml(aufHatLuecke());
    // Pflichtfrage Krankheit/Unfall nur neu aufbauen, wenn sie ein- oder
    // ausgeblendet werden muss (Auswahl bleibt sonst erhalten).
    const frageBox = root.querySelector('#bbr-ereignis-frage');
    if (frageBox && ereignisFrageNoetig() !== (frageBox.innerHTML.trim() !== '')) {
      frageBox.innerHTML = ereignisFrageHtml();
    }
    const btn = root.querySelector('#bbr-auf-pruefen');
    if (btn) btn.disabled = aufPruefenGesperrt();
  }

  // Ergebnis-Card (analog Eintrittsschwellenrechner): farbige Hauptaussage mit
  // vertikaler Akzentlinie. cls: is-rot | is-blau | is-gruen
  function verdictCard(v) {
    return `
      <div class="bbr-verdict ${v.cls}">
        <div class="bbr-verdict-main">${v.main}</div>
        <div class="bbr-verdict-sub">${v.sub}</div>
      </div>`;
  }

  // Zeitliche Unterbrüche der Befreiung: Lücken zwischen den befreiten
  // Abschnitten (Monate mit 0 %). Die Wartefrist liegt vor dem ersten Abschnitt
  // und zählt deshalb nicht als Unterbruch.
  function befreiungsUnterbrueche(r) {
    const a = r.abschnitte || [];
    const out = [];
    for (let i = 1; i < a.length; i++) {
      const nachEnde = addDays(a[i - 1].bis, 1);
      if (a[i].von > nachEnde) out.push({ von: nachEnde, bis: addDays(a[i].von, -1) });
    }
    return out;
  }

  // Zeitraum ohne Befreiung nach dem Ende der Befreiung: Die erfasste
  // Arbeitsunfähigkeit läuft weiter, der Grad liegt aber unter 50 % (z. B. bis
  // 31.07. 100 %, ab 01.08. 0 %). Nur Anzeige, die Berechnung bleibt unverändert.
  // Nicht bei Ende wegen 720 Tagen, Rentenalter oder Mutterschaft.
  function nachlaufOhneBefreiung(r) {
    if (!r.anspruch || r.offen || !r.endeAUF || !r.endeBefreiung) return null;
    if (r.begrenzt24 || r.begrenztRef || r.mutterschaft || !(r.abschnitte || []).length) return null;
    const danach = r.alle.filter(p => p.grad < CONFIG.MIN_AUF_GRAD && (p.bis === null || p.bis > r.endeBefreiung) && p.von > r.endeAUF);
    if (!danach.length) return null;
    const von = addDays(r.endeBefreiung, 1);
    const offen = danach.some(p => p.bis === null);
    const bis = offen ? null : danach.reduce((m, p) => (p.bis > m ? p.bis : m), danach[0].bis);
    if (!offen && bis < von) return null;
    return { von, bis, offen };
  }

  // Hauptaussage des positiven Ergebnisses. Reihenfolge gemäss Vorgabe:
  // keine Befreiung (rot) > Unterbrüche (blau) > wechselnde Grade (blau) >
  // durchgehend 100 % (grün) > durchgehend 50 % (blau).
  function befreiungsVerdict(r) {
    const a = r.abschnitte || [];
    if (!a.length) {
      return { cls: 'is-rot', main: t('verdict_keine_main'), sub: t('verdict_keine_sub') };
    }
    // Beginn wie in der Tabelle «Beitragsbefreit ab» (kann mitten im Monat liegen)
    const von = r.beginnBefreiung > a[0].von ? r.beginnBefreiung : a[0].von;
    const zeitraum = r.offen ? t('verdict_ab', { von: fmt(von) })
      : t('verdict_vom_bis', { von: fmt(von), bis: fmt(a[a.length - 1].bis) });
    const dauer = r.offen ? t('verdict_dauer_offen') : '';
    const saetze = [...new Set(a.map(s => s.satz))];
    const wechselnd = saetze.length > 1;
    const unt = befreiungsUnterbrueche(r);
    if (unt.length) {
      const liste = unt.map(u => `${fmt(u.von)} – ${fmt(u.bis)}`).join(', ');
      return { cls: 'is-blau', main: t('verdict_unterbruch_main'),
        sub: t('verdict_unterbruch_sub', { von: fmt(von), liste })
          + (wechselnd ? t('verdict_unterbruch_wechselnd') : t('verdict_unterbruch_satz', { satz: saetze[0] })) };
    }
    const nach = nachlaufOhneBefreiung(r);
    if (nach) {
      const anteil = wechselnd ? t('anteil_wechselnd') : t('anteil_fix', { satz: saetze[0] });
      return { cls: 'is-blau', main: t('verdict_wechselnd_main'),
        sub: t('verdict_nachlauf_sub', { zeitraum, anteil, von: fmt(nach.von) }) };
    }
    if (wechselnd) {
      return { cls: 'is-blau', main: t('verdict_wechselnd_main'), sub: t('verdict_wechselnd_sub', { zeitraum, dauer }) };
    }
    if (saetze[0] === 100) {
      return { cls: 'is-gruen', main: t('verdict_voll_main'), sub: t('verdict_voll_sub', { zeitraum, dauer }) };
    }
    return { cls: 'is-blau', main: t('verdict_teil_main'), sub: t('verdict_teil_sub', { zeitraum, dauer }) };
  }

  // Rote Ergebnisbox, darunter als eigener Bereich die Gründe. Die Kontaktangaben
  // stehen bei allen Ergebnissen einmal in der Box «Fragen zum Ergebnis?» (fragenBox).
  function ablehnungBlock(main, sub, saetze) {
    return `
      ${verdictCard({ cls: 'is-rot', main, sub })}
      <div class="bbr-result bbr-result-neg">
        <ul class="bbr-result-list">
          ${saetze.map(s => `<li>${s}</li>`).join('')}
        </ul>
      </div>`;
  }

  // Bereiche unter dem Ergebnis (Web): immer untereinander über die volle Breite
  function blockKopf(name, titel) {
    return `<h3 class="bbr-block-head"><span class="bbr-block-icon">${icon(name)}</span>${titel}</h3>`;
  }
  // Drei Aktionen untereinander (nur online, nicht im PDF). Der Hinweis auf
  // miruSocial erscheint nicht, wenn der Betrieb bereits ein Lohnprogramm nutzt.
  function weitereAktionenBox(pdfAction) {
    const aktion = (titel, text, knopf) => `
          <div class="bbr-aktion-text"><p class="bbr-aktion-titel">${titel}</p><p>${text}</p></div>
          ${knopf}`;
    const link = (url, label) => `<a class="bbr-btn bbr-btn-ghost bbr-btn-icon" href="${esc(url)}" target="_blank" rel="noopener">${icon('external')}${label}</a>`;
    return `
      <section class="bbr-block bbr-aktionen">
        ${blockKopf('download', t('aktionen_titel'))}
        <div class="bbr-aktionen-liste">
          ${aktion(t('aktion_pdf_titel'), t('aktion_pdf_text'),
            `<button type="button" class="bbr-btn bbr-btn-primary bbr-btn-icon" data-action="${pdfAction}">${icon('download')}${t('pdf_herunterladen')}</button>`)}
          ${aktion(t('aktion_merkblatt_titel'), t('aktion_merkblatt_text'), link(t('merkblatt_url'), t('aktion_merkblatt_button')))}
          ${state.stufe2.lohnprogramm !== 'ja'
            ? aktion(t('aktion_miru_titel'), t('aktion_miru_text'), link(t('mirusocial_url'), t('aktion_miru_button'))) : ''}
        </div>
      </section>`;
  }
  function fragenBox() {
    return `
      <section class="bbr-block bbr-fragen">
        ${blockKopf('phone', t('fragen_titel'))}
        <p>${t('fragen_text')}</p>
        <ul class="bbr-kontakt-liste">
          <li><a href="tel:+41628377171">${icon('phone')}<span>062 837 71 71</span></a></li>
          <li><a href="mailto:ilp@gastrosocial.ch">${icon('mail')}<span>ilp@gastrosocial.ch</span></a></li>
        </ul>
      </section>`;
  }
  // Sektionen «Benötigte Unterlagen» (typ: 'unterlagen') von den übrigen Hinweisen trennen
  function unterlagenBox(sektionen) {
    if (!sektionen.length) return '';
    return `
      <section class="bbr-block bbr-unterlagen">
        ${blockKopf('file', t('unterlagen_titel'))}
        ${sektionen.map(x => x.html).join('')}
      </section>`;
  }

  function stepErgebnis() {
    // Grundvoraussetzungen erneut absichern
    const g = pruefeGrund();
    if (!g.ok) {
      return `<div class="bbr-card">
        ${g.fachteam
          ? ablehnungBlock(t('verdict_fachteam_main'), t('verdict_fachteam_sub'), g.saetze)
          : ablehnungBlock(t('verdict_keine_main'), t('grund_nicht_erfuellt'), g.saetze)}
        <div class="bbr-bloecke">
          ${fragenBox()}
        </div>
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-ghost" data-action="restart">${t('neu_starten')}</button>
        </div></div>`;
    }

    const r = stufe1Ergebnis();

    if (!r.anspruch) {
      return `<div class="bbr-card">
        ${ablehnungBlock(t('verdict_keine_main'), TB.abl02_fix, r.gruende)}
        <div class="bbr-bloecke">
          ${weitereAktionenBox('pdf-stufe1')}
          ${fragenBox()}
        </div>
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-ghost" data-action="back">${t('zurueck')}</button>
          <button class="bbr-btn bbr-btn-ghost" data-action="restart">${t('neu_starten')}</button>
        </div></div>`;
    }

    const lohn = ergebnisLohnDaten(r);
    const sektionen = befreiungsHinweisSektionen(r).concat(lohn.hinweise);
    return `
      <div class="bbr-card">
        ${verdictCard(befreiungsVerdict(r))}
        <div class="bbr-result bbr-result-pos">
          ${stufe1ResultTabellen(r)}
          ${lohn.tabellen}
        </div>
        <div class="bbr-bloecke">
          ${hinweiseBox(sektionen.filter(x => x.typ !== 'unterlagen'))}
          ${unterlagenBox(sektionen.filter(x => x.typ === 'unterlagen'))}
          ${weitereAktionenBox('pdf-stufe2')}
          ${fragenBox()}
        </div>
        <div class="bbr-actions">
          <button class="bbr-btn bbr-btn-ghost" data-action="back">${t('zurueck')}</button>
          <button class="bbr-btn bbr-btn-ghost" data-action="restart">${t('neu_starten')}</button>
        </div>
      </div>`;
  }

  // Bezeichnung der Lohnart im Ergebnis und auf dem PDF
  function lohnartLabel() {
    const a = state.stufe2.lohnart;
    return a === 'fix' ? t('lohnart_fix') : a === 'variabel' ? t('lohnart_variabel') : '–';
  }

  // Text der Lohndeklaration je Monat. Bei variablem Lohn wird der (während der
  // ganzen Dauer unveränderte) Durchschnittslohn deklariert.
  function deklarationKey(x) {
    const art = state.stufe2.lohnart === 'variabel' ? 'var' : 'fix';
    if (x.eingefroren) return 'eingefroren_' + art;
    return x.satz === 100 ? 'null' : x.satz === 50 ? 'halb_' + art : 'voll_' + art;
  }
  function deklarationTxt(x) { return t('dekl_' + deklarationKey(x)); }

  // Kurzform der Lohndeklaration für die Monatsdetails auf Mobile (< 768 px).
  // Das PDF verwendet immer deklarationTxt().
  function deklarationKurzTxt(x) { return t('dekl_kurz_' + deklarationKey(x)); }

  // Desktop- und Mobile-Text nebeneinander; CSS blendet je nach Breite einen aus
  function lgSm(lang, kurz) {
    return `<span class="bbr-lg">${lang}</span><span class="bbr-sm">${kurz}</span>`;
  }

  // Hinweistext zur Deklaration je Lohnart (variabel inkl. Merkblatt-Link)
  function deklarationHinweisHtml() {
    return state.stufe2.lohnart === 'variabel'
      ? `<p>${TB.s2_ergebnis_info_variabel}</p><p>${TB.s2_merkblatt_link}</p>`
      : `<p>${TB.s2_ergebnis_info_fix}</p>`;
  }

  // Lohn-Teil des Ergebnisses: liefert die Tabellen (oder '') sowie die
  // zugehörigen Hinweis-Sektionen für die gesammelte Hinweise-Box.
  // Setzt r.anspruch voraus.
  function ergebnisLohnDaten(r) {
    const s = state.stufe2;
    // Lohnprogramm vorhanden -> keine meldepflichtigen Löhne, nur Hinweise
    if (s.lohnprogramm === 'ja') {
      return { tabellen: '', hinweise: [
        { titel: t('hinweis_lohnprogramm_titel'), html: `<p>${TB.s2_lohnprogramm_hinweis}</p>` },
        { typ: 'unterlagen', titel: t('unterlagen_titel'), html: `<p>${TB.s2_unterlagen_lead}</p><ul>${TB.s2_unterlagen_items.map(i => `<li>${i.replace('{datum}', fmt(ereignisdatum()))}</li>`).join('')}</ul>` }
      ] };
    }
    // Variabler Lohn mit Eintritt im Ereignismonat -> Arbeitsvertrag prüfen
    if (lohnIstEnde()) {
      return { tabellen: '', hinweise: [
        { typ: 'unterlagen', titel: t('unterlagen_titel'), html: `<p>${TB.s2_arbeitsvertrag_var}</p>` }
      ] };
    }
    // Normalfall: Meldepflichtiger Lohn (Monatsaufstellung als Tabelle)
    const monateTbl = meldepflichtigeMonate(r);
    const monatLabel = (d, laufend) => {
      const monat = `${t('monate_kurz')[d.getMonth()]} ${d.getFullYear()}`;
      return laufend ? t('monat_ab', { monat }) : monat;
    };
    const befreiungTxt = x => t('befreiung_satz', { satz: x.satz === 100 ? 100 : x.satz === 50 ? 50 : 0 });
    const zeile = x => x.referenzalter ? `<tr class="bbr-md-ref">
              <td>${t('ab_datum', { datum: fmt(x.monat) })}</td>
              <td><span class="bbr-md-status">${lgSm(t('referenzalter_erreicht'), '–')}</span></td>
              <td><strong class="bbr-md-abklaeren">${lgSm(t('individuell_abklaeren'), t('abklaeren_kurz'))}</strong></td>
            </tr>` : `<tr>
              <td>${monatLabel(x.monat, x.laufend)}</td>
              <td>${lgSm(befreiungTxt(x), `${x.satz} %`)}${x.laufend ? `<span class="bbr-md-laufend"> ${t('bis_beendigung')}</span>` : ''}</td>
              <td><strong>${lgSm(deklarationTxt(x), deklarationKurzTxt(x))}</strong></td>
            </tr>`;
    const monatsBlock = monateTbl.length ? `
      <details class="bbr-monatsdetails">
        <summary><span class="bbr-md-chev" aria-hidden="true">${icon('chevron-down')}</span><span class="bbr-md-state" data-zu="${esc(t('monatsdetails_zeigen'))}" data-auf="${esc(t('monatsdetails_ausblenden'))}"></span></summary>
        <table class="bbr-summary bbr-3col">
          <thead><tr><th>${t('th_monat')}</th><th>${lgSm(t('th_beitragsbefreiung'), t('th_befreiung_kurz'))}</th><th>${lgSm(t('th_lohndeklaration'), t('th_deklaration_kurz'))}</th></tr></thead>
          <tbody>
            ${monateTbl.map(zeile).join('')}
          </tbody>
        </table>
      </details>` : '';
    const tabellen = `
      <hr class="bbr-trenner">
      <h3 class="bbr-abschnitt-title">${t('meldepflichtiger_lohn')}</h3>
      <table class="bbr-summary">
        <tr><th>${t('lohnprogramm_label')}</th><td>${s.lohnprogramm === 'nein' ? t('nein') : '–'}</td></tr>
        <tr><th>${t('lohnart_label')}</th><td>${lohnartLabel()}</td></tr>
      </table>
      ${monatsBlock}`;
    const hinweise = [
      { titel: t('deklaration_titel'), html: deklarationHinweisHtml() },
      { typ: 'unterlagen', titel: t('unterlagen_titel'), html: `<p>${s2ErgebnisUnterlagen()}</p><p>${TB.s2_ergebnis_pdf_optional}</p>` }
    ];
    return { tabellen, hinweise };
  }

  // Optionales AHV-/Referenz-Feld (erscheint auf dem PDF als Referenz)
  function ahvFeld() {
    return `
      <div class="bbr-field bbr-ahv">
        <label for="bbr-ahv">${t('ahv_label')} <span class="bbr-optional">${t('ahv_optional')}</span></label>
        <div class="bbr-ahv-zeile">
          <input type="text" id="bbr-ahv" data-ahv maxlength="40" value="${esc(state.ahvNr)}" placeholder="756.XXXX.XXXX.XX">
          <div class="bbr-ahv-count" id="bbr-ahv-count" aria-live="polite">${state.ahvNr.length}/40</div>
        </div>
        <p class="bbr-datenschutz">${t('datenschutz_html')}</p>
      </div>`;
  }

  // Reine Ergebnis-Tabellen für Stufe 1 (Wartefrist, Beitragsbefreit ab,
  // Beitragsbefreiter Lohnanteil nach Zeitraum). Erklärungen/Hinweise werden
  // gesammelt in der Hinweise-Box ausgegeben (siehe befreiungsHinweisSektionen).
  // Hinweis, wenn das ordentliche Rentenalter während der erfassten AUF erreicht
  // wird und damit das Ende der Beitragsbefreiung bestimmt.
  function rentenalterHinweisTxt(r) {
    if (!r.begrenztRef || !r.erloeschenAb) return '';
    return t('rentenalter_hinweis', { datum: fmt(r.erloeschenAb) });
  }

  function stufe1ResultTabellen(r) {
    const abschnittBis = (s, idx) =>
      (r.offen && idx === r.abschnitte.length - 1) ? t('bis_auf_weiteres') : fmt(s.bis);
    const wartefristAbschn = r.wartefristAbschnitte || [];
    const wartefristRows = wartefristAbschn.length
      ? wartefristAbschn.map(s => dateRange(fmt(s.von), fmt(s.bis))).join('')
      : dateRange(fmt(r.wartefristBeginn), fmt(r.wartefristEnde));
    const nach = nachlaufOhneBefreiung(r);
    return `
      <h3 class="bbr-abschnitt-title">${t('beginn_titel')}</h3>
      <table class="bbr-summary">
        <tr><th>${t('wartefrist')}</th><td>${wartefristRows}</td></tr>
        <tr><th>${befreiungsUnterbrueche(r).length ? t('erstmalig_ab') : t('befreit_ab')}</th><td><strong>${fmt(r.beginnBefreiung)}</strong></td></tr>
      </table>
      <h3 class="bbr-abschnitt-title">${t('lohnanteil_zeitraum_titel')}</h3>
      <table class="bbr-summary bbr-abschnitte">
        <tbody>
          ${r.abschnitte.map((s, idx) => `<tr>
            <th>${s.satz} %</th>
            <td>${dateRange(fmt(s.von), abschnittBis(s, idx))}</td>
          </tr>`).join('')}
          ${nach ? `<tr><th>0 %</th><td>${dateRange(fmt(nach.von), nach.offen ? t('bis_auf_weiteres') : fmt(nach.bis))}</td></tr>` : ''}
        </tbody>
      </table>
      ${rentenalterHinweisTxt(r) ? infoBox(rentenalterHinweisTxt(r), 'bbr-rentenalter-hinweis') : ''}`;
  }

  // Datumsbereich mit festen Spalten (Von | Trennzeichen | Bis). Das Von-Datum
  // hat eine feste Breite und ist rechtsbündig, damit der Bindestrich bei allen
  // Zeiträumen exakt bündig untereinander steht (Wartefrist + Lohnanteil-Zeiträume).
  function dateRange(von, bis) {
    return `<span class="bbr-range"><span class="bbr-range-von">${von}</span>` +
      `<span class="bbr-range-sep">–</span><span class="bbr-range-bis">${bis}</span></span>`;
  }

  // Erklärende Hinweise zur Beitragsbefreiung als Sektionen ({titel, html}) für
  // die gesammelte Hinweise-Box.
  function befreiungsHinweisSektionen(r) {
    const sektionen = [{
      titel: t('zuordnung_titel'),
      html: `<table class="bbr-grad-tabelle">
          <thead><tr><th>${t('th_grad')}</th><th>${t('th_lohnanteil')}</th></tr></thead>
          <tbody>
            <tr><td>0–49 %</td><td>0 %</td></tr>
            <tr><td>50–69 %</td><td>50 %</td></tr>
            <tr><td>70–100 %</td><td>100 %</td></tr>
          </tbody>
        </table>`
    }];
    if ((r.wartefristAbschnitte || []).length > 1) {
      sektionen.push({ titel: t('wartefrist_aufteilung_titel'), html: `<p>${TB.wartefrist_mehrfach}</p>` });
    }
    const heuteD = heute();
    if (r.abschnitte.some(s => s.von > heuteD || s.bis > heuteD)) {
      sektionen.push({ titel: t('zukunft_titel'), html: `<p>${TB.zukunft_zeitraum}</p>` });
    }
    const nach = nachlaufOhneBefreiung(r);
    if (nach) {
      sektionen.push({ titel: t('ende_befreiung_titel'), html: `<p>${t('ende_befreiung_text', { von: fmt(nach.von) })}</p>` });
    }
    if (r.begrenzt24) {
      sektionen.push({ titel: t('max_dauer_titel'), html: `<p>${t('max_dauer_text', { ereignis: fmt(r.ereignisBeginn), ende: fmt(r.endeBefreiung) })}</p>` });
    }
    if (r.mutterschaft) {
      sektionen.push({ titel: t('mutterschaft_titel'), html: `<p>${t('mutterschaft_text', { datum: fmt(r.endeAUF) })}${r.monatsregelHinweis ? t('mutterschaft_monatsregel') : ''}</p>` });
    } else if (r.monatsregelHinweis) {
      sektionen.push({ titel: t('ende_auf_titel'), html: `<p>${t('ende_auf_text')}</p>` });
    }
    return sektionen;
  }

  // Eine gesammelte Hinweise-Box mit Zwischentiteln (statt vieler farbiger Boxen).
  function hinweiseBox(sektionen) {
    if (!sektionen.length) return '';
    return `
      <section class="bbr-block bbr-hinweise">
        ${blockKopf('info', t('hinweise_titel'))}
        ${sektionen.map(s => `<div class="bbr-hinweis-sektion">
          <h4 class="bbr-hinweis-titel">${s.titel}</h4>
          ${s.html}
        </div>`).join('')}
      </section>`;
  }

  // Stufe-1-Ergebnis aus dem aktuellen State berechnen (für Anzeige und PDF)
  function stufe1Ergebnis() {
    const birth = parseISO(state.person.geburtsdatum);
    const perioden = state.perioden.map(p => ({
      art: p.art,
      von: parseAufDatum(p.von),
      bis: p.bisAufWeiteres ? null : parseAufDatum(p.bis),
      grad: Number(p.grad)
    }));
    return berechne(perioden, birth);
  }

  /* ===== PDF-/Druck-Zusammenfassung ===== */

  const PDF_CSS = `
    /* Druck-Layout A4 hoch, kompakt: eine Fliesstext-Grösse (9.5pt); Titel heben
       sich über Grösse, Gewicht und Abstand ab. Eine Schriftfarbe für Text. */
    * { box-sizing: border-box; }
    html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: -apple-system, 'Segoe UI', Arial, sans-serif;
      color: #333333; font-size: 9.5pt; line-height: 1.4;
      max-width: 760px; margin: 0 auto; padding: 24px;
    }
    p { margin: 0 0 6px; }
    a { color: #3975ab; text-decoration: none; }
    a.bbr-mail { text-decoration: underline; }
    header { margin-bottom: 12px; }
    h1 { font-size: 15pt; line-height: 1.2; margin: 0 0 2px; color: #333333; }
    header .sub { font-size: 10.5pt; margin: 0; }
    header .erstellt { font-size: 8pt; color: #525252; margin: 4px 0 0; }
    h2 {
      font-size: 11.5pt; margin: 16px 0 8px; padding-bottom: 3px;
      border-bottom: 1px solid #525252; color: #333333;
    }
    h3 { font-size: 9.5pt; margin: 10px 0 4px; color: #333333; }
    table { width: 100%; border-collapse: collapse; margin: 0 0 8px; font-size: 9.5pt; }
    table.kv th {
      text-align: left; width: 34%; font-weight: 600; background: #f0f0f0;
      vertical-align: top; padding: 4px 8px; border: 1px solid #e0e0e0;
    }
    table.kv td { padding: 4px 8px; border: 1px solid #e0e0e0; vertical-align: top; }
    table.grid th, .box table th {
      text-align: left; background: #f0f0f0; font-weight: 600;
      padding: 4px 8px; border: 1px solid #e0e0e0;
    }
    table.grid td, .box table td { padding: 4px 8px; border: 1px solid #e0e0e0; vertical-align: top; }
    table.auf { margin-top: 10px; }
    td.zeitraum { white-space: nowrap; width: 34%; }
    tr.ref td { color: #525252; }
    tr.ref td.abklaeren { color: #3975ab; font-weight: 700; }
    ul { padding-left: 18px; margin: 0 0 8px; }
    li { margin-bottom: 3px; }
    .hinweis-info {
      border: 1px solid #a1d8ff; background: #e6f6ff; border-radius: 6px;
      padding: 6px 10px; margin: 0 0 8px;
    }
    /* Bereiche unter dem Ergebnis: untereinander, volle Breite */
    .box {
      border: 1px solid #e0e0e0; border-radius: 6px; padding: 8px 12px 4px;
      margin: 0 0 8px; background: #fff;
    }
    .box.info { background: #e6f6ff; border-color: #a1d8ff; }
    .box-head { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 10.5pt; margin: 0 0 6px; }
    .box-head svg, .verdict svg { color: #3975ab; flex: none; }
    .box h4 { font-size: 9.5pt; margin: 6px 0 2px; }
    .kontakt { list-style: none; padding: 0; display: flex; gap: 24px; }
    .kontakt li { display: flex; align-items: center; gap: 6px; font-weight: 600; }
    .kontakt svg { color: #3975ab; }
    footer {
      margin-top: 12px; padding-top: 6px; font-size: 8pt;
      border-top: 1px solid #e0e0e0; color: #525252;
    }
    /* Blöcke nicht über den Seitenrand trennen; lange Tabellen nur zeilenweise */
    tr, .box, .verdict, .hinweis-info, table.kv, header { break-inside: avoid; page-break-inside: avoid; }
    thead { display: table-header-group; }
    h2, h3, .box-head { break-after: avoid; page-break-after: avoid; }
    /* Ergebnis-Card wie im Rechner (Farben GastroSocial) */
    .verdict {
      display: flex; gap: 10px; align-items: flex-start;
      margin: 0 0 10px; padding: 10px 14px;
      border: 1px solid #e0e0e0; border-left: 5px solid #a3a3a3; border-radius: 6px; background: #f8f8f8;
    }
    /* Klassen historisch benannt: is-gruen = Blau #3975ab (volle Befreiung),
       is-blau = Orange #cc9933 (teilweise/wechselnd), is-rot = Rot #ab4a5d */
    .verdict.is-gruen { background: #ebf1f7; border-color: #9cbad5; border-left-color: #3975ab; }
    .verdict.is-gruen svg { color: #3975ab; }
    .verdict.is-rot { background: #f7edef; border-color: #d5a5ae; border-left-color: #ab4a5d; }
    .verdict.is-rot svg { color: #ab4a5d; }
    .verdict.is-blau { background: #faf5eb; border-color: #e6cc99; border-left-color: #cc9933; }
    .verdict.is-blau svg { color: #cc9933; }
    .verdict-main { font-size: 13pt; font-weight: 700; line-height: 1.2; margin: 0 0 4px; color: #3975ab; }
    .verdict.is-gruen .verdict-main { color: #3975ab; }
    .verdict.is-rot .verdict-main { color: #ab4a5d; }
    .verdict.is-blau .verdict-main { color: #cc9933; }
    .verdict-sub { margin: 0; }
    @page { size: A4 portrait; margin: 16mm 14mm 14mm; }
    @media print { body { padding: 0; max-width: none; } }
  `;
  // Kopfzeile oben rechts auf jeder Seite (Chrome/Edge: @page-Margin-Boxen)
  function pdfSeitenCss(erstellt) {
    return `@page { @top-right {
      content: "${t('pdf_erstellt', { datum: erstellt })}\\A ${t('pdf_seite')} " counter(page) " ${t('pdf_seite_von')} " counter(pages);
      white-space: pre; text-align: right; vertical-align: bottom;
      font-family: -apple-system, 'Segoe UI', Arial, sans-serif; font-size: 8pt; color: #525252;
    } }`;
  }

  function geschlechtLabel() {
    return state.person.geschlecht === 'weiblich' ? t('weiblich')
      : state.person.geschlecht === 'maennlich' ? t('maennlich') : '–';
  }

  function pdfVerdict(v) {
    const ic = v.cls === 'is-gruen' ? 'check-circle' : v.cls === 'is-rot' ? 'x-circle' : 'info';
    return `<div class="verdict ${v.cls}">${icon(ic, 22)}<div><p class="verdict-main">${v.main}</p>`
      + `<p class="verdict-sub">${v.sub}</p></div></div>`;
  }
  function pdfBox(name, titel, inhalt, cls) {
    return `<div class="box${cls ? ' ' + cls : ''}"><div class="box-head">${icon(name)}${titel}</div>${inhalt}</div>`;
  }
  function pdfHinweisBoxen(sektionen) {
    const hinweise = sektionen.filter(x => x.typ !== 'unterlagen');
    const unterlagen = sektionen.filter(x => x.typ === 'unterlagen');
    let html = '';
    if (hinweise.length) {
      html += pdfBox('info', t('hinweise_titel'),
        hinweise.map(x => `<h4>${x.titel}</h4>${x.html}`).join(''), 'info');
    }
    if (unterlagen.length) html += pdfBox('file', t('unterlagen_titel'), unterlagen.map(x => x.html).join(''));
    return html;
  }
  function pdfFragenBox() {
    return pdfBox('phone', t('fragen_titel'),
      `<p>${t('fragen_text')}</p>
       <ul class="kontakt"><li>${icon('phone', 16)}062 837 71 71</li><li>${icon('mail', 16)}ilp@gastrosocial.ch</li></ul>`);
  }

  // Abschnitt «Erfasste Angaben» (Person, Lohn, Arbeitsunfähigkeit)
  function pdfErfassteAngaben() {
    const s = state.stufe2;
    let html = `<h2>${t('pdf_angaben_titel')}</h2>
      <table class="kv">
        ${state.ahvNr ? `<tr><th>${t('pdf_referenz')}</th><td>${esc(state.ahvNr)}</td></tr>` : ''}
        <tr><th>${t('geburtsdatum')}</th><td>${fmt(parseISO(state.person.geburtsdatum))}</td></tr>
        <tr><th>${t('geschlecht')}</th><td>${geschlechtLabel()}</td></tr>
        <tr><th>${t('lohnprogramm_label')}</th><td>${s.lohnprogramm === 'nein' ? t('nein') : s.lohnprogramm === 'ja' ? t('ja') : '–'}</td></tr>
        ${s.lohnart ? `<tr><th>${t('lohnart_label')}</th><td>${lohnartLabel()}</td></tr>` : ''}
      </table>
      <table class="grid auf">
        <thead><tr><th>${t('grund_label')}</th><th>${t('von')}</th><th>${t('bis')}</th><th>${t('tage')}</th><th>${t('pdf_th_auf')}</th></tr></thead><tbody>`;
    // Darstellung chronologisch nach «Von» (die Erfassungsreihenfolge in
    // state.perioden bleibt unverändert)
    const chronologisch = state.perioden
      .map((p, i) => ({ p, i, von: parseAufDatum(p.von) }))
      .sort((a, b) => (a.von && b.von ? a.von - b.von : 0) || a.i - b.i)
      .map(x => x.p);
    chronologisch.forEach(p => {
      const v = parseAufDatum(p.von), b = parseAufDatum(p.bis);
      const bis = p.bisAufWeiteres ? t('bis_auf_weiteres') : fmt(b);
      const tage = (!p.bisAufWeiteres && v && b) ? diffDaysInclusive(v, b) : '–';
      html += `<tr><td>${esc(artText(p.art))}</td><td>${fmt(v)}</td><td>${bis}</td><td>${tage}</td><td>${esc(p.grad)}&nbsp;%</td></tr>`;
    });
    return html + '</tbody></table>';
  }

  // Abschnitt «Ergebnis der Beitragsbefreiung»
  function pdfBefreiung(r) {
    let html = `<h2>${t('pdf_ergebnis_titel')}</h2>`;
    if (!r.anspruch) {
      return html + `${pdfVerdict({ cls: 'is-rot', main: t('verdict_keine_main'), sub: TB.abl02_fix })}<ul>${r.gruende.map(g => `<li>${g}</li>`).join('')}</ul>`;
    }
    const wartefristTxt = (r.wartefristAbschnitte || [])
      .map(s => `${fmt(s.von)} – ${fmt(s.bis)}`).join('<br>');
    const nach = nachlaufOhneBefreiung(r);
    html += `${pdfVerdict(befreiungsVerdict(r))}
      <h3>${t('beginn_titel')}</h3>
      <table class="kv">
        <tr><th>${t('wartefrist')}</th><td>${wartefristTxt || `${fmt(r.wartefristBeginn)} – ${fmt(r.wartefristEnde)}`}</td></tr>
        <tr><th>${befreiungsUnterbrueche(r).length ? t('erstmalig_ab') : t('befreit_ab')}</th><td>${fmt(r.beginnBefreiung)}</td></tr>
      </table>
      <h3>${t('pdf_lohnanteil_titel')}</h3>
      <table class="grid"><thead><tr><th class="zeitraum">${t('pdf_th_zeitraum')}</th><th>${t('pdf_th_lohnanteil')}</th></tr></thead><tbody>`;
    r.abschnitte.forEach((s, idx) => {
      const bis = (r.offen && idx === r.abschnitte.length - 1) ? t('bis_auf_weiteres') : fmt(s.bis);
      html += `<tr><td class="zeitraum">${fmt(s.von)} – ${bis}</td><td>${s.satz}&nbsp;%</td></tr>`;
    });
    if (nach) html += `<tr><td class="zeitraum">${fmt(nach.von)} – ${nach.offen ? t('bis_auf_weiteres') : fmt(nach.bis)}</td><td>0&nbsp;%</td></tr>`;
    html += '</tbody></table>';
    if (rentenalterHinweisTxt(r)) html += `<p class="hinweis-info">${rentenalterHinweisTxt(r)}</p>`;
    return html;
  }

  // Abschnitt «Meldepflichtiger Lohn je Zeitraum»: aufeinanderfolgende Monate
  // mit gleichem Satz und gleicher Deklaration zusammengefasst.
  function pdfLohn(r) {
    const s = state.stufe2;
    if (s.lohnprogramm === 'ja' || lohnIstEnde()) return '';
    let html = `<h2>${t('pdf_lohn_titel')}</h2>`;
    if (!lohnWeiterMoeglich()) return html + `<p>${t('pdf_keine_lohnberechnung')}</p>`;
    const zr = zeitraeumeAusMonaten(meldepflichtigeMonate(r));
    if (!zr.length) return '';
    const befreiungTxt = x => t('befreiung_satz', { satz: x.satz === 100 ? 100 : x.satz === 50 ? 50 : 0 });
    html += `<table class="grid"><thead><tr><th class="zeitraum">${t('pdf_th_zeitraum')}</th><th>${t('th_beitragsbefreiung')}</th><th>${t('th_lohndeklaration')}</th></tr></thead><tbody>`;
    zr.forEach(x => {
      const zeitraum = x.bis ? `${fmt(x.von)} – ${fmt(x.bis)}` : t('ab_datum', { datum: fmt(x.von) });
      html += x.referenzalter
        ? `<tr class="ref"><td class="zeitraum">${zeitraum}</td><td>${t('referenzalter_erreicht')}</td><td class="abklaeren">${t('individuell_abklaeren')}</td></tr>`
        : `<tr><td class="zeitraum">${zeitraum}</td><td>${befreiungTxt(x)}${x.laufend ? ' ' + t('bis_beendigung') : ''}</td><td>${deklarationTxt(x)}</td></tr>`;
    });
    return html + '</tbody></table>';
  }

  function pdfInhalt() {
    const r = stufe1Ergebnis();
    let html = pdfErfassteAngaben() + pdfBefreiung(r);
    if (r.anspruch) {
      html += pdfLohn(r);
      html += pdfHinweisBoxen(befreiungsHinweisSektionen(r).concat(ergebnisLohnDaten(r).hinweise));
    }
    return html + pdfFragenBox();
  }

  function druckePdf() {
    const win = window.open('', '_blank');
    if (!win) { alert(t('popup_hinweis')); return; }
    const r = stufe1Ergebnis();
    const erstellt = fmt(heute());
    const untertitel = r.anspruch ? t('pdf_untertitel_voll') : t('pdf_untertitel');
    // Dateiname beim Speichern als PDF = Fenstertitel
    const ref = state.ahvNr.replace(/[\\/:*?"<>|]+/g, '').trim();
    const dateiname = `${t('pdf_dateiname')}_${ref ? ref + '_' : ''}${erstellt}`;
    // Ohne Margin-Box-Unterstützung (Firefox, Safari) steht das Datum im Kopf
    const marginBoxen = !!window.chrome;
    win.document.write(`<!DOCTYPE html><html lang="${I18N.sprache()}"><head><meta charset="utf-8"><title>${esc(dateiname)}</title>
      <style>${PDF_CSS}${marginBoxen ? pdfSeitenCss(erstellt) : ''}</style></head><body>
      <header><h1>${t('pdf_h1')}</h1>
        <p class="sub">${untertitel}</p>
        ${marginBoxen ? '' : `<p class="erstellt">${t('pdf_erstellt', { datum: erstellt })}</p>`}</header>
      ${pdfInhalt()}
      <footer>${t('pdf_footer')}</footer>
      <script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script>
      </body></html>`);
    win.document.close();
  }

  /* ===== Stufe 2 – Lohnberechnung ===== */

  function radioGroup(name, val, optionen) {
    return `<div class="bbr-radio-group">${optionen.map(o =>
      `<label class="bbr-radio ${val === o.value ? 'checked' : ''}">
        <input type="radio" name="${name}" value="${o.value}" ${val === o.value ? 'checked' : ''}> ${o.label}
      </label>`).join('')}</div>`;
  }

  // Liegt ein "normaler" meldepflichtiger-Lohn-Fall vor (kein Lohnprogramm, keine
  // Arbeitsvertrag-Sackgasse)? Fix -> ja. Variabel -> ja, ausser Eintritt im
  // Ereignismonat. Unbeantwortetes Lohnprogramm (null) wird wie "nein" behandelt.
  function lohnWeiterMoeglich() {
    const s = state.stufe2;
    if (s.lohnprogramm === 'ja') return false;
    if (s.lohnart === 'fix') return true;
    if (s.lohnart === 'variabel') {
      if (s.eintritt12 === 'nein') return true;
      if (s.eintritt12 === 'ja') {
        const eintritt = parseISO(s.eintrittsdatum);
        const ereignis = ereignisdatum();
        return !!(eintritt && ereignis && monthIndex(eintritt) !== monthIndex(ereignis));
      }
    }
    return false;
  }

  // Sackgasse (Prozess endet, nur PDF / Neu starten): Lohnprogramm = Ja oder
  // variabler Lohn mit Eintritt im Ereignismonat (Arbeitsvertrag-Prüfung nötig).
  function lohnIstEnde() {
    const s = state.stufe2;
    if (s.lohnprogramm === 'ja') return true;
    if (s.lohnprogramm !== 'ja' && s.lohnart === 'variabel' && s.eintritt12 === 'ja') {
      const eintritt = parseISO(s.eintrittsdatum);
      const ereignis = ereignisdatum();
      return !!(eintritt && ereignis && monthIndex(eintritt) === monthIndex(ereignis));
    }
    return false;
  }

  // Tastaturbedienung: render() baut den Inhalt neu auf, dabei ginge der Fokus
  // verloren und die Tabulatortaste begänne wieder oben (z. B. nach der Auswahl
  // bei Frage 3 zurück zu Frage 1). Deshalb wird das fokussierte Element vor dem
  // Neuaufbau gemerkt und danach wieder fokussiert, solange der Schritt gleich bleibt.
  let renderSchritt = null;
  function fokusSelektor() {
    const el = document.activeElement;
    if (!el || !root || !root.contains(el)) return null;
    const q = v => String(v).replace(/["\\]/g, '\\$&');
    if (el.id) return `[id="${q(el.id)}"]`;
    const zeile = el.closest('.bbr-periode');
    const vor = zeile ? `.bbr-periode[data-idx="${q(zeile.dataset.idx)}"] ` : '';
    if (el.dataset.field) return `${vor}[data-field="${q(el.dataset.field)}"]`;
    if (el.type === 'radio' && el.name) return `input[type="radio"][name="${q(el.name)}"][value="${q(el.value)}"]`;
    if (el.dataset.action) {
      return `${vor}[data-action="${q(el.dataset.action)}"]`
        + (el.dataset.idx != null ? `[data-idx="${q(el.dataset.idx)}"]` : '')
        + (el.dataset.lang ? `[data-lang="${q(el.dataset.lang)}"]` : '');
    }
    return null;
  }

  // Ungültige Datumseingaben (unvollständig oder unmöglich, z.B. 31.06.2026)
  // stehen nicht im state und gingen bei einem Re-Render im selben Schritt
  // (z.B. Wechsel von «Grund», «bis auf weiteres», Sprache) samt Fehlermeldung
  // verloren. Deshalb vorher merken und danach wieder einsetzen und melden.
  function ungueltigeDatenMerken() {
    const liste = [];
    root.querySelectorAll('.bbr-date-text').forEach(el => {
      if (el.disabled || !dateBadInput(el)) return;
      const zeile = el.closest('.bbr-periode');
      const sel = el.id ? '#' + el.id
        : (zeile && el.dataset.field) ? `.bbr-periode[data-idx="${zeile.dataset.idx}"] [data-field="${el.dataset.field}"]`
        : null;
      if (sel) liste.push({ sel, wert: el.value });
    });
    return { liste, zeilen: root.querySelectorAll('.bbr-periode').length };
  }
  function zeigeEintrittUngueltig(el) {
    const err = root.querySelector('#bbr-eintritt-err');
    if (!err) return;
    el.setAttribute('aria-invalid', 'true');
    err.innerHTML = fehlerBox(t('eintritt_ungueltig'));
  }
  function ungueltigeDatenWiederherstellen(merk) {
    // Zeile gelöscht/hinzugefügt: Zeilennummern stimmen nicht mehr überein
    const zeilenGleich = root.querySelectorAll('.bbr-periode').length === merk.zeilen;
    merk.liste.forEach(m => {
      const el = root.querySelector(m.sel);
      if (!el || el.disabled) return;
      const zeile = el.closest('.bbr-periode');
      if (zeile && !zeilenGleich) return;
      el.value = m.wert;
      const maske = el.parentNode.querySelector('.bbr-date-mask');
      if (maske) maske.innerHTML = datumMaskeHtml(m.wert);
      if (zeile) pruefeAufDatumBeimVerlassen(zeile, el.dataset.field, el);
      else if (el.id === 'bbr-gb') updatePersonWarn(true);
      else if (el.dataset.s2) zeigeEintrittUngueltig(el);
    });
  }

  function render() {
    const fokus = renderSchritt === state.step ? fokusSelektor() : null;
    const merk = renderSchritt === state.step ? ungueltigeDatenMerken() : null;
    renderSchritt = state.step;
    root.classList.add('bbr-root');
    root.setAttribute('lang', I18N.sprache());
    const body =
      state.step === 0 ? stepIntro() :
      state.step === 1 ? stepGrund() :
      state.step === 2 ? stepPerson() :
      state.step === 3 ? stepAUF() :
      stepErgebnis();

    root.innerHTML = `
      <div class="bbr-wrap">
        ${renderStepper()}
        ${body}
      </div>`;
    bind();
    if (merk) ungueltigeDatenWiederherstellen(merk);
    if (fokus) {
      const ziel = root.querySelector(fokus);
      if (ziel && !ziel.disabled) { try { ziel.focus({ preventScroll: true }); } catch (e) { /* ignorieren */ } }
    }
  }

  /* ----- Event-Bindings ----- */
  // Verdrahtet alle Datumsfelder: Eingabehilfe im Textfeld, Kalender-Knopf und
  // Rueckschreiben der Kalenderauswahl. Die eigentlichen Feld-Handler haengen
  // unveraendert an input/change/blur des Textfeldes.
  //
  // Mobile (Touch, kein Hover): Das native Datumsfeld liegt unsichtbar ueber
  // Textfeld und Kalender-Icon und nimmt den Tipp selbst entgegen. So oeffnet
  // das Betriebssystem den Kalender direkt (showPicker() auf einem versteckten
  // Feld wird auf manchen Phones blockiert). Fuer die manuelle Eingabe schaltet
  // der Link «Datum eintippen» das Textfeld frei (Tastatur, TT.MM.JJJJ); beim
  // Verlassen des Feldes gilt wieder der Kalender.
  function bindDateFields() {
    const touch = !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    root.querySelectorAll('.bbr-datefield').forEach(wrap => {
      const text = wrap.querySelector('.bbr-date-text');
      const nativ = wrap.querySelector('.bbr-date-native');
      const knopf = wrap.querySelector('.bbr-date-cal');
      if (!text || !nativ) return;
      const maske = wrap.querySelector('.bbr-date-mask');
      const zeigeMaske = () => { if (maske) maske.innerHTML = datumMaskeHtml(text.value); };

      // Beim Tippen die Punkte selbst setzen (01042026 -> 01.04.2026). Nur wenn
      // am Feldende getippt wird, damit Korrekturen mitten im Wert (Cursor
      // dazwischen, Loeschen) nicht ueberschrieben werden.
      text.addEventListener('input', () => {
        if (text.selectionStart === text.value.length) {
          const z = text.value.replace(/\D/g, '').slice(0, 8);
          let f = z;
          if (z.length > 4) f = `${z.slice(0, 2)}.${z.slice(2, 4)}.${z.slice(4)}`;
          else if (z.length > 2) f = `${z.slice(0, 2)}.${z.slice(2)}`;
          if (f !== text.value) text.value = f;
        }
        nativ.value = deToISO(text.value);
        zeigeMaske();
      });
      // Beim Verlassen auf TT.MM.JJJJ vereinheitlichen (1.4.2026 -> 01.04.2026)
      text.addEventListener('blur', () => {
        const iso = deToISO(text.value);
        if (iso) text.value = isoToDE(iso);
        zeigeMaske();
      });

      // Kalender oeffnen. showPicker() ist der zuverlaessige Weg (auch auf iOS
      // Safari); aeltere Browser bekommen den Klick auf das Feld selbst.
      const oeffneKalender = () => {
        if (text.disabled) return;
        nativ.value = deToISO(text.value);
        try { nativ.showPicker(); }
        catch (e) { nativ.focus(); nativ.click(); }
      };
      if (knopf) knopf.addEventListener('click', oeffneKalender);

      if (touch) {
        wrap.classList.add('is-touch');
        const tippen = wrap.querySelector('.bbr-date-tippen');
        if (tippen) tippen.addEventListener('click', () => {
          if (text.disabled) return;
          wrap.classList.add('is-typing');
          text.focus(); // innerhalb des Tipps -> Tastatur erscheint
          const len = text.value.length;
          try { text.setSelectionRange(len, len); } catch (e) { /* ignorieren */ }
        });
        text.addEventListener('blur', () => wrap.classList.remove('is-typing'));
      }

      // Kalenderauswahl in das Textfeld uebernehmen und die bestehenden
      // Feld-Handler ausloesen (blur zuletzt: er kann ein render() nach sich ziehen).
      nativ.addEventListener('change', () => {
        text.value = isoToDE(nativ.value);
        text.dispatchEvent(new Event('input', { bubbles: true }));
        text.dispatchEvent(new Event('change', { bubbles: true }));
        text.dispatchEvent(new Event('blur'));
      });
    });
  }

  function bind() {
    bindDateFields();
    // Radios Grundvoraussetzungen
    root.querySelectorAll('input[type="radio"][name^="f"]').forEach(el => {
      el.addEventListener('change', e => {
        state.grund[e.target.name] = e.target.value;
        // nur die betroffene Frage neu klassifizieren (visuelles Highlight)
        render();
      });
    });
    // Geschlecht
    root.querySelectorAll('input[name="geschlecht"]').forEach(el => {
      el.addEventListener('change', e => { state.person.geschlecht = e.target.value; render(); });
    });
    // Geburtsdatum
    const gb = root.querySelector('#bbr-gb');
    if (gb) {
      // Während der Eingabe nur den Button-Status aktualisieren (kein Fehlertext);
      // die Fehlermeldung erst beim Verlassen des Feldes anzeigen.
      const sync = show => { state.person.geburtsdatum = dateValue(gb); updatePersonWarn(show); };
      gb.addEventListener('input', () => sync(false));
      gb.addEventListener('change', () => sync(false));
      gb.addEventListener('blur', () => sync(true));
    }

    // Perioden-Felder
    root.querySelectorAll('.bbr-periode').forEach(rowEl => {
      const idx = Number(rowEl.dataset.idx);
      rowEl.querySelectorAll('[data-field]').forEach(inp => {
        const f = inp.dataset.field;
        const ev = (inp.type === 'checkbox' || inp.tagName === 'SELECT') ? 'change' : 'input';
        inp.addEventListener(ev, () => {
          const p = state.perioden[idx];
          if (f === 'art') {
            p.art = inp.value;
            // Schwangerschaft endet mit der Geburt -> «bis auf weiteres» nicht zulässig
            if (p.art === 'Schwangerschaft') p.bisAufWeiteres = false;
            render();
            return;
          }
          else if (f === 'von') { p.von = dateValue(inp); updateAufDatumFehler(rowEl, 'von', p.von, true); refreshTage(rowEl, idx); update720Warn(); }
          else if (f === 'bis') { p.bis = dateValue(inp); updateAufDatumFehler(rowEl, 'bis', p.bis, true); refreshTage(rowEl, idx); update720Warn(); }
          else if (f === 'grad') {
            const digits = gradEingabe(inp.value, p.grad);
            if (inp.value !== digits) inp.value = digits;
            p.grad = digits;
          }
          else if (f === 'baw') { p.bisAufWeiteres = inp.checked; render(); return; }
          // Datum geändert: die Sammelmeldung beim Button «Anspruch prüfen» ist
          // überholt und verschwindet (geprüft wird beim Verlassen und beim Klick neu)
          if (f === 'von' || f === 'bis') {
            const sammel = root.querySelector('#bbr-auf-error');
            if (sammel) sammel.innerHTML = '';
          }
          updateAddButton();
        });
        // Einfügen (Copy & Paste) ins Prozentfeld: nur als Ganzes gültige Werte übernehmen
        if (f === 'grad') inp.addEventListener('paste', e => {
          e.preventDefault();
          const text = (e.clipboardData || window.clipboardData).getData('text');
          const von = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
          const bis = inp.selectionEnd == null ? inp.value.length : inp.selectionEnd;
          const neu = gradEinfuegen(inp.value, von, bis, text);
          if (neu === null || neu === inp.value) return;
          inp.value = neu;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        });
        // Datumsfelder: ungültige Eingabe direkt beim Verlassen des Feldes melden
        if (f === 'von' || f === 'bis') {
          inp.addEventListener('blur', () => pruefeAufDatumBeimVerlassen(rowEl, f, inp));
        }
      });
    });

    // Pflichtfrage Krankheit/Unfall (delegiert, da der Inhalt der Box bei
    // Datumseingaben ohne vollständiges Re-Render ausgetauscht wird)
    const frageBox = root.querySelector('#bbr-ereignis-frage');
    if (frageBox) frageBox.addEventListener('change', e => {
      if (e.target.name !== 'gleichesEreignis') return;
      state.gleichesEreignis = e.target.value;
      frageBox.innerHTML = ereignisFrageHtml();
      update720Warn();
    });

    // Stufe-2-Radios (Übermittlung, Eintritt, Lohnart)
    root.querySelectorAll('input[name="lohnprogramm"], input[name="uebermittlung"], input[name="eintritt12"], input[name="lohnart"]').forEach(el => {
      el.addEventListener('change', e => { state.stufe2[e.target.name] = e.target.value; render(); });
    });
    // Stufe-2-Felder mit data-s2 (Eintrittsdatum, fixer Lohn)
    root.querySelectorAll('[data-s2]').forEach(el => {
      const key = el.dataset.s2;
      if (el.classList.contains('bbr-date-text')) {
        // Datum: nur beim Verlassen neu rendern (sonst bricht die Jahreingabe ab)
        el.addEventListener('input', () => {
          state.stufe2[key] = dateValue(el);
          // Meldung «ungültiges Datum» verschwindet, sobald wieder getippt wird
          const err = root.querySelector('#bbr-eintritt-err');
          if (err && el.getAttribute('aria-invalid') === 'true') { err.innerHTML = ''; el.removeAttribute('aria-invalid'); }
        });
        el.addEventListener('change', () => { state.stufe2[key] = dateValue(el); });
        el.addEventListener('blur', () => {
          // Unvollständige oder unmögliche Eingabe (z.B. 31.06.2026) bleibt beim
          // Re-Render stehen und wird direkt unter dem Feld gemeldet
          // (ungueltigeDatenWiederherstellen in render()).
          state.stufe2[key] = dateValue(el);
          render();
        });
      } else {
        const ev = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(ev, () => {
          if (key === 'fixerLohn') {
            const f = filterLohn(el.value);
            if (el.value !== f) el.value = f;
            state.stufe2[key] = f;
          } else {
            state.stufe2[key] = el.value;
          }
        });
      }
    });
    // Optionales AHV-/Referenz-Feld (kein Re-Render, Fokus bleibt erhalten).
    // Auf maximal 40 Zeichen begrenzt; Zeichenzähler aktualisiert sich live.
    const ahv = root.querySelector('[data-ahv]');
    if (ahv) ahv.addEventListener('input', () => {
      if (ahv.value.length > 40) ahv.value = ahv.value.slice(0, 40);
      state.ahvNr = ahv.value;
      const c = root.querySelector('#bbr-ahv-count');
      if (c) c.textContent = `${state.ahvNr.length}/40`;
    });

    // Variable Monatslöhne (nur Zahlen + Komma/Punkt für Rappen)
    root.querySelectorAll('[data-lohn]').forEach(el => {
      el.addEventListener('input', () => {
        const f = filterLohn(el.value);
        if (el.value !== f) el.value = f;
        state.stufe2.loehne[el.dataset.lohn] = f;
      });
    });

    // Aktionen
    root.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => handleAction(btn.dataset.action, btn));
    });
  }

  function updateAddButton() {
    const btn = root.querySelector('#bbr-add-btn');
    if (!btn) return;
    const ok = periodeVollstaendig(state.perioden[state.perioden.length - 1]);
    btn.disabled = !ok;
    const hint = root.querySelector('#bbr-add-hint');
    if (hint) hint.hidden = ok;
  }

  function refreshTage(rowEl, idx) {
    const p = state.perioden[idx];
    const out = rowEl.querySelector('.bbr-p-tage output');
    if (!out) return;
    if (p.bisAufWeiteres) { out.textContent = t('offen'); return; }
    const v = parseAufDatum(p.von), b = parseAufDatum(p.bis);
    out.textContent = (v && b && b >= v) ? diffDaysInclusive(v, b) : '–';
  }

  function showError(id, msg) {
    const box = root.querySelector(id);
    if (box) box.innerHTML = fehlerBox(msg);
  }

  function handleAction(action, btn) {
    switch (action) {
      // Erklaerbox zur Frage auf-/zuklappen (statt title-Tooltip: funktioniert auch auf Touch)
      case 'toggle-tip': {
        const box = root.querySelector('#' + btn.getAttribute('aria-controls'));
        if (!box) break;
        const oeffnen = box.hidden;
        box.hidden = !oeffnen;
        btn.setAttribute('aria-expanded', oeffnen ? 'true' : 'false');
        btn.classList.toggle('is-open', oeffnen);
        break;
      }
      // Test-Umschalter; löst über I18N.onChange ein render() aus
      case 'next': go(1); break;
      case 'back': go(state.step - 1); break;
      case 'restart':
        state.step = 0;
        state.grund = { f1: null, f2: null, f3: null, f4: null, f5: null };
        state.person = { geburtsdatum: '', geschlecht: '' };
        state.perioden = [];
        state.gleichesEreignis = null;
        state.ahvNr = '';
        state.stufe2 = { lohnprogramm: null, uebermittlung: null, eintritt12: null, eintrittsdatum: '', lohnart: null, fixerLohn: '', loehne: {} };
        go(0);
        break;
      // Alle fünf Grundvoraussetzungen auf die zutreffenden Antworten setzen
      // (die Lohnprogramm-Frage bleibt unberührt)
      case 'grund-alle-ok':
        state.grund = { f1: 'ja', f2: 'ja', f3: 'ja', f4: 'nein', f5: 'nein' };
        render();
        break;
      case 'grund-next': {
        const g = pruefeGrund();
        if (g.fehlend) { showError('#bbr-grund-error', t('err_alle_fragen')); return; }
        if (!state.stufe2.lohnprogramm) { showError('#bbr-grund-error', t('err_lohnprogramm')); return; }
        if (!g.ok) { go(4); return; } // Ablehnung-01 im Ergebnis-Step
        go(2);
        break;
      }
      case 'person-next': {
        if (!state.person.geburtsdatum) { showError('#bbr-person-error', t('err_geburtsdatum')); return; }
        if (!state.person.geschlecht) { showError('#bbr-person-error', t('err_geschlecht')); return; }
        // Lohn-Felder sind Pflicht, sofern kein Lohnprogramm verwendet wird
        const s = state.stufe2;
        if (s.lohnprogramm !== 'ja') {
          if (!s.lohnart) { showError('#bbr-person-error', t('err_lohnart')); return; }
          if (!s.eintritt12) { showError('#bbr-person-error', t('err_eintritt12')); return; }
          if (s.eintritt12 === 'ja' && !parseISO(s.eintrittsdatum)) { showError('#bbr-person-error', t('err_eintrittsdatum')); return; }
          if (eintrittFehlerText()) { render(); return; } // Fehler steht direkt beim Eintrittsdatum
        }
        go(3);
        break;
      }
      case 'add-row': {
        // Grund der vorherigen Zeile übernehmen; nach «Schwangerschaft» oder ohne
        // Auswahl bleibt der Grund leer («Grund auswählen»).
        const prev = state.perioden[state.perioden.length - 1];
        const art = (prev && prev.art && prev.art !== 'Schwangerschaft') ? prev.art : '';
        state.perioden.push({ art, von: '', bis: '', bisAufWeiteres: false, grad: '' });
        render();
        break;
      }
      case 'del-row': {
        const i = Number(btn.dataset.idx);
        if (state.perioden.length > 1) { state.perioden.splice(i, 1); render(); }
        break;
      }
      case 'auf-pruefen': {
        const err = validierePerioden();
        if (err) { showError('#bbr-auf-error', err); return; }
        const sp = aufSpanneTage();
        if (sp !== null && sp > 720) { showError('#bbr-auf-error', TB.auf_max720); return; }
        if (ereignisFrageNoetig() && state.gleichesEreignis !== 'ja') {
          showError('#bbr-auf-error', state.gleichesEreignis === 'nein' ? TB.auf_zwei_ereignisse
            : t('err_ereignis_frage'));
          return;
        }
        go(4);
        break;
      }
      /* ----- PDF ----- */
      case 'pdf-stufe1':
      case 'pdf-stufe2':
        druckePdf();
        break;
      case 'goto': go(Number(btn.dataset.goto)); break;
    }
  }

  // Lohnbetrag aus Eingabe (akzeptiert Tausender-Apostroph, Komma als Dezimal)
  function parseLohn(str) {
    if (!str) return 0;
    const n = parseFloat(String(str).replace(/['\s]/g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }

  // Eingabe-Filter für Lohnfelder: nur Ziffern + ein Dezimaltrennzeichen (.,),
  // maximal zwei Nachkommastellen (Rappen).
  function filterLohn(v) {
    let s = String(v).replace(/[^\d.,]/g, '');
    const parts = s.split(/[.,]/);
    if (parts.length > 1) {
      const sep = s.match(/[.,]/)[0];
      s = parts[0] + sep + parts.slice(1).join('').slice(0, 2);
    }
    return s;
  }

  function validierePerioden() {
    const rows = root.querySelectorAll('.bbr-periode');
    // true, wenn das Datumsfeld eine ungültige/unvollständige Eingabe enthält
    const istUngueltig = (rowEl, field) => {
      return dateBadInput(rowEl && rowEl.querySelector(`[data-field="${field}"]`));
    };
    for (let i = 0; i < state.perioden.length; i++) {
      const p = state.perioden[i];
      const rowEl = rows[i];
      const zeile = t('zeile_prefix', { n: i + 1 });
      if (!p.art) return zeile + t('val_grund');
      if (istUngueltig(rowEl, 'von')) return zeile + t('val_von_ungueltig');
      if (aufDatumAusserhalb(p.von)) return zeile + aufDatumFehlerText();
      const v = parseAufDatum(p.von);
      if (!v) return zeile + t('val_von_fehlt');
      if (aufVorEintritt(p.von)) return zeile + t('auf_vor_eintritt');
      const b0 = p.bisAufWeiteres ? null : parseAufDatum(p.bis);
      if (aufVorGeburt(v, b0, parseISO(state.person.geburtsdatum))) return zeile + t('auf_vor_geburt');
      if (!p.bisAufWeiteres) {
        if (istUngueltig(rowEl, 'bis')) return zeile + t('val_bis_ungueltig');
        if (aufDatumAusserhalb(p.bis)) return zeile + aufDatumFehlerText();
        const b = parseAufDatum(p.bis);
        if (!b) return zeile + t('val_bis_fehlt');
        if (b < v) return zeile + t('val_bis_vor_von');
      }
      const grad = Number(p.grad);
      if (p.grad === '' || isNaN(grad) || grad < 0 || grad > 100) {
        return zeile + t('val_grad');
      }
      const j = aufUeberschneidung(state.perioden, i);
      if (j >= 0) return zeile + aufUeberschneidungText(j);
    }
    return null;
  }

  // Beginn oder Ende der Arbeitsunfähigkeit liegt vor dem Geburtsdatum (Date-Werte,
  // bis darf fehlen). Ohne Geburtsdatum keine Aussage.
  function aufVorGeburt(von, bis, geburt) {
    if (!geburt) return false;
    return !!((von && von < geburt) || (bis && bis < geburt));
  }

  // Prozentfeld «Arbeitsunfähigkeit (in %)»: nur ganze Zahlen von 0 bis 100.
  // Alles ausser Ziffern (Punkt, Komma, Sonderzeichen) wird ignoriert. Ergäbe die
  // Eingabe einen Wert über 100, bleibt der bisherige Wert stehen (keine
  // automatische Korrektur auf 100).
  function gradEingabe(roh, bisher) {
    const digits = String(roh).replace(/\D/g, '');
    if (digits === '') return '';
    const n = parseInt(digits, 10);
    return n > 100 ? String(bisher) : String(n);
  }

  // Einfügen ins Prozentfeld: Der eingefügte Text muss selbst eine ganze Zahl sein
  // (sonst würde aus «65,5» stillschweigend «655» bzw. aus «5,5» eine «55») und der
  // entstehende Wert darf 100 nicht übersteigen. Sonst null = Feld bleibt unverändert.
  function gradEinfuegen(wert, von, bis, text) {
    const t = String(text).trim();
    if (!/^\d+$/.test(t)) return null;
    const n = parseInt(wert.slice(0, von) + t + wert.slice(bis), 10);
    return n > 100 ? null : String(n);
  }

  /* ---------------------------------------------------------------------------
     Init
  --------------------------------------------------------------------------- */
  function init() {
    root = document.getElementById('beitragsrechner');
    if (!root) return;
    render();
    // Sprachwechsel (Sprachschalter der Website) neu zeichnen
    I18N.onChange(() => render());
  }
  // Auch starten, wenn das Skript erst nach dem Laden der Seite eingefügt wird
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
