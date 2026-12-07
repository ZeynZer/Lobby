// Catalogue du lobby. Pour ajouter un site : une ligne dans APPS (ou un projet dans PROJECTS).
// Les sites GitHub Pages non listés ici sont détectés tout seuls (onglet Activité).

export const OWNER = 'ZeynZer';
export const PAGES = 'https://zeynzer.github.io';

export const CATEGORIES = {
  projets: { label: 'Projets', icon: '◆' },
  jeux:    { label: 'Jeux',    icon: '▶' },
  etudes:  { label: 'Études',  icon: '✎' },
  outils:  { label: 'Outils',  icon: '⚙' },
  perso:   { label: 'Perso',   icon: '✦' },
  labo:    { label: 'Labo',    icon: '⚗' },
  claude:  { label: 'Claude Pro', icon: '✳' },
};

// Skills créés avec Claude : chacun a sa démo (hébergée dans labs/) et l'artifact d'origine.
// Pour en ajouter un : une entrée ici + labs/<id>/index.html + shots/<id>.webp
export const SKILLS = [
  {
    id: 'liquid-glass', name: 'Liquid Glass', skill: 'liquid-glass',
    color: '#ffb627', color2: '#3a3fbf',
    tagline: 'Le vrai verre liquide d’iOS 26 : la lumière est réellement déviée, pas juste floutée.',
    kind: 'Skill · effet visuel WebGL',
    created: '2026-11-27',
    demo: 'labs/liquid-glass/',
    artifact: 'https://claude.ai/artifact/GyZWyjJMd9AQPSkpAh8EEw',
    techniques: ['Loi de Snell par canal R, V, B', 'Normales du biseau via champ de distance', 'Fusion liquide (smooth-min)', 'Réflexion de Fresnel', 'Reflet spéculaire et liseré', 'Dépoli optionnel'],
    targets: ['Page web', 'Canvas / WebGL', 'Three.js', 'SVG', 'SwiftUI / Metal'],
    triggers: ['effet verre', 'liquid glass', 'glassmorphism', 'comme sur iPhone', 'goutte d’eau', 'cristal'],
    presets: ['Liquid Glass', 'Goutte d’eau', 'Cristal', 'Dépoli'],
    prompts: [
      'Utilise mon skill liquid-glass pour faire une barre d’onglets en verre liquide au-dessus d’une photo.',
      'Ajoute un bouton en verre façon iOS 26 sur la page d’accueil de Critical, avec la vraie réfraction.',
      'Fais trois gouttes d’eau qui fusionnent quand on les rapproche, sur fond d’affiche colorée.',
    ],
  },
  {
    id: 'humanizer-fr', name: 'Humanizer FR', skill: 'humanizer-fr',
    color: '#5eead4', color2: '#f9a8d4',
    tagline: 'Enlève les tics d’IA d’un texte en français, pour qu’il sonne écrit par toi.',
    kind: 'Skill · écriture',
    created: '2026-12-04',
    demo: 'labs/humanizer-fr/',
    techniques: ['Guide Wikipédia « Signs of AI writing » adapté au français', 'Retire l’importance gonflée et le vocabulaire d’IA', 'Coupe les analyses creuses en « -ant »', 'Phrases de longueurs variées, fini les puces et le gras', 'Garde les faits et le tu / vous, n’invente rien', 'Verdict « ça fait IA ? » sur demande'],
    targets: ['Exposés et oraux', 'Mails', 'Posts LinkedIn', 'Lettres de motivation', 'Articles et descriptions'],
    triggers: ['humanise ce texte', 'rends-le plus naturel', 'ça fait trop IA', 'moins ChatGPT', 'est-ce que ça fait IA ?'],
    presets: ['Exposé de 3e', 'Post LinkedIn', 'Mail client'],
    prompts: [
      'Humanise ce texte pour mon exposé, il faut que ça sonne comme moi : [colle le texte]',
      'Rends ce mail de relance plus naturel, je vouvoie la cliente : [colle le mail]',
      'Est-ce que ce texte fait IA ? Dis-moi quels passages le trahissent : [colle le texte]',
    ],
  },
  {
    id: 'apple-ergo', name: 'Ergo Apple', skill: 'apple-ergo',
    color: '#0a84ff', color2: '#bf5af2',
    tagline: 'L’ergonomie et la fluidité d’un iPhone dans tes apps web : gestes, ressorts, inertie, haptique et Liquid Glass.',
    kind: 'Skill · ergonomie et animation',
    created: '2026-12-07',
    demo: 'labs/apple-ergo/',
    techniques: ['Suivi du doigt en 1:1, sans décalage', 'Ressorts façon SwiftUI (durée + rebond) qui reprennent la vitesse du doigt', 'Projection d’inertie pour choisir cran, page ou fermeture', 'Élastique aux bords (formule d’iOS)', 'Animations interruptibles à tout moment', 'Haptique : vibration Android, astuce iOS 18+', 'Liquid Glass intégré : barre d’onglets en verre, vraie réfraction qu’on attrape, lance et fusionne', 'Typo, couleurs, cibles 44 px et zones sûres d’iOS'],
    targets: ['PWA et pages web', 'Refonte d’un écran existant', 'Menus et HUD de jeu', 'SwiftUI (équivalences)'],
    triggers: ['design ergo apple', 'ergonomie Apple', 'fluide comme iOS', 'comme sur iPhone', 'plus premium façon Apple'],
    presets: ['Verre liquide', 'Feuille du bas', 'Retour par le bord', 'Mode sombre'],
    prompts: [
      'Design ergo apple sur le menu principal de Critical : boutons qui s’enfoncent, feuille du bas pour les réglages, haptique.',
      'Refais la galerie de Blourr en design ergo apple : carrousel paginé, retour par le bord, feuille d’infos qu’on tire.',
      'Rends le Lobby fluide comme iOS 26 : grand titre qui se replie, barre d’onglets en verre liquide, ressorts partout.',
    ],
  },
];

// Gros projets : fiche complète (liens, stack, notes, tâches).
export const PROJECTS = [
  {
    id: 'critical', name: 'Critical', repo: 'Critical', url: 'https://zeynzer.com/',
    domain: 'zeynzer.com', color: '#8b5cf6', color2: '#22d3ee',
    tagline: 'Fusionne les astres, de la poussière d’étoile à la galaxie.',
    kind: 'Jeu mobile · PWA hors-ligne',
    stack: ['JS natif', 'Canvas', 'Supabase', 'Realtime', 'Service Worker', 'Tests CI'],
    highlights: ['Duel 1v1 en temps réel', 'Packs, collection et deck', 'La Grande Cuve (événement)', 'Classement, rivaux, rediffusions'],
    links: [
      { label: 'Roadmap', href: 'https://github.com/ZeynZer/Critical/blob/main/ROADMAP.md' },
      { label: 'Lab', href: 'https://github.com/ZeynZer/Critical/tree/main/lab' },
    ],
    supabase: true,
  },
  {
    id: 'blourr', name: 'Blourr', repo: 'Blourr', url: `${PAGES}/Blourr/`,
    color: '#ec4899', color2: '#8b5cf6',
    tagline: 'Les souvenirs et le ciné de la famille.',
    kind: 'Plateforme familiale · PWA',
    stack: ['Supabase', 'Cloudflare R2', 'URLs signées', 'Service Worker'],
    highlights: ['Galerie photos, vidéos, fichiers', 'Espace ciné : films, séries, sagas', 'Reprise de lecture', 'Comptes famille'],
    related: [{ name: 'blourr-encoder', repo: 'blourr-encoder', note: 'privé' }],
    supabase: true,
  },
  {
    id: 'freelance', name: 'ZeynFreelance', repo: 'ZeynFreelance', url: `${PAGES}/ZeynFreelance/`,
    color: '#22d3ee', color2: '#6366f1',
    tagline: 'QG de prospection : sites web pour les commerces de Béziers.',
    kind: 'Plateforme freelance · PC et iPhone',
    stack: ['Supabase (tables zf_*)', 'Leaflet', 'OpenStreetMap', 'Prompts IA'],
    highlights: ['Actions du jour et relances', 'Prospects scorés sur 100', 'Carte des commerces', 'Clients, finances, URSSAF'],
    links: [{ label: 'Démos', href: 'https://github.com/ZeynZer/ZeynFreelance/tree/main/demos' }],
    supabase: true,
  },
  {
    id: 'calibre', name: 'Calibre', repo: 'Calibre', url: `${PAGES}/Calibre/`,
    color: '#f43f5e', color2: '#f59e0b',
    tagline: 'Adapter son CV aux logiciels de tri (ATS).',
    kind: 'Outil carrière · gratuit',
    stack: ['Edge Functions', 'API France Travail', 'Claude', 'Export PDF'],
    highlights: ['Score de compatibilité', 'Mots-clés manquants', 'Éditeur A4 et lettre', 'Offres réelles'],
    links: [{ label: 'Labo', href: `${PAGES}/Calibre/labo/` }],
    supabase: true,
  },
  {
    id: 'abysse', name: 'Abysse', repo: 'abysse-labo', url: `${PAGES}/abysse-labo/`,
    color: '#0ea5e9', color2: '#10b981',
    tagline: 'Des créatures qui apprennent à nager par sélection naturelle.',
    kind: 'Laboratoire d’évolution',
    stack: ['Neuroévolution', 'Physique de nage', 'Web Worker', 'IndexedDB'],
    highlights: ['Océan géant 9000 × 5200', 'Prédateurs et proies', 'Arène jusqu’à 15 v 15', 'Musée des fossiles'],
  },
];

// Tous les autres sites GitHub Pages actifs.
export const APPS = [
  { id: 'dodge',      name: 'Dodge Zero',     repo: 'Dodge-Z',        cat: 'jeux',   color: '#ef4444', desc: 'Esquive les balles des cyborgs, contre, achève.' },
  { id: 'emberfall',  name: 'Emberfall',      repo: 'Emberfall',      cat: 'jeux',   color: '#f59e0b', desc: 'Bâtis une mine légendaire au cœur d’un monde fantastique.' },
  { id: 'stratos',    name: 'Stratos',        repo: 'TycoonClaude-',  cat: 'jeux',   color: '#38bdf8', desc: 'L’usine à météo : nuages, éclairs, aurores à vendre.' },
  { id: 'miner',      name: 'Miner Tycoon',   repo: 'Miner_Tycoon',   cat: 'jeux',   color: '#eab308', desc: 'Charbon, or, diamants et foreuses.' },
  { id: 'family',     name: 'Jeu Tycoon',     repo: 'Family_Tycoon',  cat: 'jeux',   color: '#22c55e', desc: 'Clique, améliore, lance la roue.' },
  { id: 'maths',      name: 'Maths Première', repo: 'MathAssya',      cat: 'etudes', color: '#8b5cf6', desc: 'Cours, quiz, formules et grapheur pour le bac.' },
  { id: 'routezero',  name: 'Route Zero',     repo: 'ZeynCode',       cat: 'etudes', color: '#f97316', desc: 'Maîtrise le code de la route, passe l’exam.' },
  { id: 'mchouch',    name: 'Mchouch',        repo: 'Mchouch',        cat: 'etudes', color: '#a78bfa', desc: 'Espace de révisions : info, maths et plus.' },
  { id: 'flashcards', name: 'Flashcards',     repo: 'Flash_Card',     cat: 'etudes', color: '#3b82f6', desc: 'Cartes de révision recto-verso.' },
  { id: 'asma',       name: 'Asma al-Husna',  repo: 'AsmaaAllah',     cat: 'perso',  color: '#14b8a6', desc: 'Les 99 noms d’Allah : sens et portée.' },
  { id: 'arise',      name: 'Arise',          repo: 'Arise',          cat: 'perso',  color: '#6366f1', desc: 'Solo Leveling System : monte de rang dans la vraie vie.' },
  { id: 'zzcoin',     name: 'ZZ Coin',        repo: 'ZZCoin',         cat: 'perso',  color: '#facc15', desc: 'La monnaie qui récompense l’effort.' },
  { id: 'scorer',     name: 'Channel Scorer', repo: 'Channel-Scorer', cat: 'outils', color: '#a855f7', desc: 'Analyse et note des chaînes YouTube.' },
  { id: 'zscorer',    name: 'Channel Scorer · accès', repo: 'Zeyn-Scorer', cat: 'outils', color: '#7c3aed', desc: 'Version à code d’accès du Channel Scorer.' },
  { id: 'gesture',    name: 'GestureCode',    repo: 'SlideCode',      cat: 'outils', color: '#a3e635', desc: 'Écrire du Java en traçant des gestes.' },
  { id: 'login',      name: 'Login Page',     repo: 'Login_Page',     cat: 'labo',   color: '#94a3b8', desc: 'Maquette de page de connexion.' },
];

// Dépôts sans site Pages : rangés à part (pour ne pas les redétecter comme « nouveaux »).
export const KNOWN_NO_PAGES = ['blourr-encoder', 'EmberfallTy', 'emberfal', 'Zycoon', 'uwaze', 'Photos'];

// Instantané des dates de dernier envoi (remplacé par l’API GitHub dès qu’elle répond).
export const PUSH_SNAPSHOT = {
  Critical: '2026-12-02T13:58:11Z', Calibre: '2026-11-29T16:31:10Z', ZeynFreelance: '2026-11-28T15:53:10Z',
  'abysse-labo': '2026-11-26T20:47:36Z', Blourr: '2026-11-25T20:45:19Z', 'blourr-encoder': '2026-11-23T20:39:05Z',
  'TycoonClaude-': '2026-11-21T13:59:59Z', SlideCode: '2026-11-17T17:00:17Z', 'Dodge-Z': '2026-11-12T23:59:04Z',
  Emberfall: '2026-11-04T10:51:21Z', AsmaaAllah: '2026-07-17T22:42:15Z', ZZCoin: '2026-06-20T13:13:17Z',
  MathAssya: '2026-06-09T23:51:11Z', Arise: '2026-03-14T11:32:22Z', 'Zeyn-Scorer': '2026-03-13T20:48:59Z',
  ZeynCode: '2026-03-12T13:32:49Z', 'Channel-Scorer': '2026-03-12T09:42:38Z', Mchouch: '2025-06-21T15:46:05Z',
  Login_Page: '2025-03-24T05:35:57Z', Miner_Tycoon: '2025-03-16T14:45:00Z', Family_Tycoon: '2025-03-16T07:34:05Z',
  Flash_Card: '2025-03-14T10:13:40Z',
};

// Liste unifiée utilisée partout (projets + apps).
export function allItems() {
  const p = PROJECTS.map(x => ({ ...x, cat: 'projets', desc: x.tagline, project: true }));
  const a = APPS.map(x => ({ ...x, url: x.url || `${PAGES}/${x.repo}/` }));
  const k = SKILLS.map(x => ({ ...x, cat: 'claude', desc: x.tagline, isSkill: true, url: new URL(`../${x.demo}`, import.meta.url).href }));
  return [...p, ...a, ...k].map(x => ({ ...x, shot: `shots/${x.id}.webp` }));
}
