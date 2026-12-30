// Aufträge im Tagebuch. ev = Ereignis, das den Auftrag erfüllt; nach = erscheint erst nach diesem Auftrag; ziel = Name aus ZIELE in main.js
export const AUFTRAEGE = [
  { id: 'ankunft', t: 'Willkommen in Sindaril', s: 'Ritter Danzelot steht vor dem Rathaus und kennt jede Gasse. Sprich mit ihm.', fertig: 'Ritter Danzelot hat dich begrüsst. Wenn du dich verläufst, zeigt er dir den Weg.', ziel: 'Rathaus', ev: 'rede:Ritter Danzelot' },
  { id: 'gruss', nach: 'ankunft', t: 'Ein Gruss für Berta', s: 'Ritter Danzelot lässt Berta am Obststand auf dem Ostmarkt grüssen. Richte es ihr aus.', fertig: 'Berta wurde ein bisschen rot und hat dir eine Birne geschenkt.', ziel: 'Ostmarkt', ev: 'gruss' },
  { id: 'kleid', nach: 'ankunft', t: 'Etwas Neues zum Anziehen', s: 'In den Kleiderläden und beim Hutmacher gibt es viel zu entdecken. Kaufe dein erstes Stück.', fertig: 'Dein erstes gekauftes Stück liegt im Inventar.', ziel: 'Kleideratelier', ev: 'kauf' },
  { id: 'suess', nach: 'ankunft', t: 'Der süsse Duft', s: 'Aus der Zuckerbäckerei Florint kommt niemand mit leeren Händen heraus. Koste etwas.', fertig: 'Es war köstlich.', ziel: 'Zuckerbäcker Florint', ev: 'essen:Liliane Zuckerberg' },
  { id: 'flug', nach: 'ankunft', t: 'Über den Dächern', s: 'Reise mit einem Luftschiff oder einem Ballon. An jedem Steg hängt eine Glocke, damit rufst du eines herbei.', fertig: 'Von oben sieht die Stadt aus wie ein Spielzeug.', ev: 'flug' },
  { id: 'ginni', nach: 'gruss', t: 'Ginnis Mittelchen', s: 'Ginni verkauft Obst und Kräuter, und sie soll etwas ganz Besonderes angerührt haben. Frag sie nach ihren Mittelchen.', fertig: 'Ein Tropfen genügte, und überall sprossen Blüten.', ziel: 'Ginni', ev: 'zauber' },
  { id: 'gleiten', nach: 'flug', t: 'Flügel ausbreiten', s: 'Spring von einer hohen Stelle ab und drücke in der Luft nochmals die Sprungtaste. Gleite eine Weile über die Stadt.', fertig: 'Du bist geflogen. Einfach so.', ev: 'gleiten' },
];
