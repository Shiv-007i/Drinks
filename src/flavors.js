// One place for each flavour's words and colours, in story order. Prices live in the database.
// Can: field, deep, accent, ink (lettering), paper (back panel). Room: room, type, text. Light: wall.
export const FLAVORS = {
  citrus: { name: 'Citrus Riot', taste: 'Blood orange + yuzu', field: '#ee2a0a', deep: '#8a0716', accent: '#ffc21f', ink: '#fff0dc', paper: '#fff0dc', room: '#ff5a1c', type: '#ffd23f', text: '#3d0209', wall: '#ff9a5a' },
  mango: { name: 'Mango Volt', taste: 'Mango + passionfruit', field: '#ffa800', deep: '#c4124f', accent: '#ff5d1a', ink: '#fff6cf', paper: '#fff6cf', room: '#ffb70f', type: '#c4124f', text: '#55072c', wall: '#ffd873' },
  cherry: { name: 'Cherry Blackout', taste: 'Black cherry + cola', field: '#6d0820', deep: '#2b020c', accent: '#ff2e4d', ink: '#ffd5d9', paper: '#ffd5d9', room: '#4d0417', type: '#ff4a62', text: '#ffe1e4', wall: '#c2405a' },
  lychee: { name: 'Lychee Drift', taste: 'Lychee + white peach', field: '#ffb9c6', deep: '#b0143a', accent: '#ff7f93', ink: '#c9183f', paper: '#fff4f1', room: '#ffcad4', type: '#e0294a', text: '#5c0a1f', wall: '#ffe3e8' },
  mint: { name: 'Mint Condition', taste: 'Garden mint + lime', field: '#00935f', deep: '#00432f', accent: '#c8f04a', ink: '#eafff2', paper: '#eafff2', room: '#00a86b', type: '#dcff66', text: '#00291b', wall: '#7fe0b4' },
  berry: { name: 'Berry Static', taste: 'Blueberry + raspberry', field: '#1a12d6', deep: '#0a0560', accent: '#ff2f86', ink: '#e3ecff', paper: '#e3ecff', room: '#2320e6', type: '#ff7ab8', text: '#ffffff', wall: '#5a6cff' },
};
export const IDS = Object.keys(FLAVORS);
export const DISPLAY = '"Climate Crisis Variable"';
export const BODY = '"Familjen Grotesk Variable"';
