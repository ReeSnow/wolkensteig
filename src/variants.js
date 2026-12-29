// Auswahl im Gestaltungsmodus. Neue Varianten hier ergänzen: [Name, Material-Nummer] oder [Name, Farbe].
export const SLOT = { roof: 1, wall: 2, beam: 3, glass: 4, base: 5, shutter: 6, door: 7, deck: 8, rail: 9, frame: 10 };
export const HIDE = 254;                                             // Bauteil ausblenden
const F = { putz: [['Hellbeige', '#f2dcb0'], ['Weiss', '#f6f0e2'], ['Hellbraun', '#d9b283'], ['Grau', '#c9c4ba'], ['Rosa', '#eebfb4'], ['Salbei', '#c5d2a8'], ['Himmelblau', '#b9d0dc'], ['Ocker', '#e2b45c']],
  dach: [['Schieferblau', '#69748c'], ['Ziegelrot', '#b0614a'], ['Terrakotta', '#c88455'], ['Moosgrün', '#6f8a5a'], ['Türkis', '#5a9a96'], ['Pflaume', '#8a6590'], ['Honig', '#d0a24c'], ['Anthrazit', '#5c5a60']],
  holz: [['Hellbraun', '#ab8152'], ['Natur', '#c99f6e'], ['Dunkelbraun', '#6e4a30'], ['Rotbraun', '#9a5638'], ['Weiss', '#efe6d4'], ['Graublau', '#6f8096'], ['Grün', '#6f8f62'], ['Schwarz', '#40383a']] };
export const TOOLS = [
  { id: 'roof', name: 'Dach', slots: [1], tex: [['Tonziegel', 3], ['Schiefer', 8], ['Kupferblech', 10], ['Stroh', 9]], col: F.dach },
  { id: 'wall', name: 'Fassade', slots: [2, 5], tex: [['Kalkputz', 11], ['Bruchstein', 1], ['Ziegelstein', 7], ['Holzschalung', 4]], col: F.putz },
  { id: 'beam', name: 'Fachwerk', slots: [3], tex: [['Balken', 4], ['Stein', 5], ['Metall', 6], ['Ohne', HIDE]], col: F.holz },
  { id: 'glass', name: 'Fenster', slots: [4], tex: [['Sprossen', 20], ['Rauten', 21], ['Buntglas', 22], ['Grosses Kreuz', 23]], col: [['Klar', '#6d7f94'], ['Warm', '#c9a45c'], ['Grünlich', '#6f9486'], ['Violett', '#8a78ac'], ['Rosa', '#c08a9a'], ['Himmelblau', '#7fb0cc'], ['Milchig', '#cfd3d0'], ['Dunkel', '#3f4a5a']] },
  { id: 'shutter', name: 'Läden und Türen', slots: [6, 7], tex: [['Bretter', 4], ['Glatt', 11], ['Metall', 6], ['Ohne', HIDE]], col: F.holz.concat([['Blau', '#5f74a8'], ['Violett', '#8a6aa6']]) },
  { id: 'rail', name: 'Zäune', slots: [9], tex: [['Holz', 4], ['Stein', 5], ['Eisen', 6], ['Glatt gestrichen', 11]], col: F.holz },
  { id: 'deck', name: 'Boden', slots: [8], tex: [['Holzdielen', 4], ['Bruchstein', 1], ['Platten', 12], ['Ziegelstein', 7]], col: F.holz.concat([['Sand', '#d8c39a'], ['Steingrau', '#aaa396']]), paint: [['Kopfstein', 0], ['Kiesweg', 1], ['Wiese', 2], ['Steinplatten', 3]] },
];
export const PLANTS = [['Busch', 'bush'], ['Busch rosa', 'bushPink'], ['Busch violett', 'bushViolet'], ['Laubbaum', 'tree'], ['Blütenbaum', 'blossom'], ['Violetter Baum', 'violet'], ['Zypresse', 'cypress'], ['Tanne', 'fir'], ['Lavendel', 'lavender'], ['Rosa Blumen', 'pink'], ['Efeu', 'ivy'], ['Blühender Efeu', 'ivyBloom']];
export const NOTE_KINDS = ['Aussehen ändern', 'Form oder Grösse ändern', 'Neuen Ort einfügen', 'Entfernen', 'Fehler', 'Idee'];
