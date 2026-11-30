type Hero = 'archer' | 'mage' | 'guardian';
type Expression = 'ready' | 'hurt' | 'fallen';

const palette = {
  ink: '#151b26',
  deep: '#252a36',
  slate: '#394650',
  steel: '#6b7d81',
  light: '#b5b9a0',
  cream: '#eee0b8',
  gold: '#d5a75e',
  bright: '#f6d991',
  skinDeep: '#744f48',
  skinMid: '#ad7160',
  skin: '#d49a79',
  skinLight: '#f1c29a',
  hair: '#42333a',
  hairMid: '#79564a',
  hairLight: '#bc865b',
  greenDeep: '#253e39',
  green: '#426858',
  greenLight: '#91a477',
  redDeep: '#542d39',
  red: '#a34c43',
  redLight: '#d87b57',
  blueDeep: '#314752',
  blue: '#5e8391',
  blueLight: '#a2c0ba',
} as const;
type Color = keyof typeof palette;
type Shape = [Color, string];
const polygon = (color: Color, points: string): Shape => [color, `<polygon points="${points}"/>`];
const rect = (color: Color, x: number, y: number, w: number, h: number): Shape => [
  color,
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`,
];

function portraitLayers(hero: Hero, expression: Expression, equipped: boolean): Shape[] {
  const archer = hero === 'archer';
  const mage = hero === 'mage';
  const coat: Color = archer ? 'green' : mage ? 'red' : 'blue';
  const coatDeep: Color = archer ? 'greenDeep' : mage ? 'redDeep' : 'blueDeep';
  const coatLight: Color = archer ? 'greenLight' : mage ? 'redLight' : 'blueLight';
  const layers: Shape[] = [
    rect('deep', 0, 0, 96, 112),
    polygon('slate', '0,79 18,68 47,62 77,69 96,82 96,112 0,112'),
    rect('steel', 8, 14, 2, 37),
    rect('steel', 86, 14, 2, 37),
    rect('gold', 11, 11, 74, 2),
    rect('ink', 13, 14, 70, 1),
    polygon('ink', '2,112 9,83 24,76 34,72 39,66 57,66 65,73 81,78 93,88 96,112'),
    polygon(coatDeep, '6,112 12,86 28,77 38,73 58,73 72,78 87,88 93,112'),
    polygon(coat, '11,112 16,89 29,81 37,78 59,78 69,83 82,91 87,112'),
    polygon(coatLight, '15,105 20,87 29,82 34,82 24,99'),
    polygon('ink', '21,84 31,77 38,74 37,96 30,112 14,112'),
    polygon('ink', '73,82 63,75 57,74 59,95 66,112 87,112'),
    polygon(coat, '23,86 33,78 36,79 31,102 25,112 17,112'),
    polygon(coatDeep, '70,84 61,78 58,80 63,104 70,112 84,112'),
    polygon('skinDeep', '40,64 56,64 56,77 48,83 40,77'),
    polygon('skinMid', '41,65 54,65 53,75 48,79 42,74'),
    polygon('skinLight', '42,66 46,67 49,71 43,70'),
    polygon('hair', '31,20 40,14 55,15 65,22 69,35 65,58 59,69 37,68 31,56'),
    polygon('skinDeep', '35,32 42,26 57,29 63,38 60,57 54,67 41,66 34,57'),
    polygon('skinMid', '37,33 44,27 56,30 61,38 59,55 53,64 42,63 36,54'),
    polygon('skin', '39,35 45,29 54,31 59,39 57,54 52,61 43,60 38,52'),
    polygon('skinLight', '40,36 44,32 49,32 48,49 42,51 40,46'),
    rect('skinLight', 34, 46, 3, 7),
    rect('skinDeep', 61, 45, 3, 7),
    polygon(
      'hair',
      '31,35 33,25 41,19 53,18 63,23 66,35 60,31 57,26 52,30 48,26 42,31 37,29 35,40',
    ),
    polygon('hairMid', '34,29 40,22 50,20 55,22 46,24 40,29'),
    polygon('hairLight', '39,22 48,19 53,20 46,21 41,25'),
    polygon('hairMid', '60,26 64,31 64,44 61,48 60,37'),
    rect('hairLight', 62, 32, 1, 8),
    rect('skinDeep', 40, 43, 7, 2),
    rect('skinDeep', 51, 43, 7, 2),
    rect('hair', 40, 40, 7, 2),
    rect('hair', 51, 40, 7, 2),
    rect('cream', 40, 45, 7, 3),
    rect('cream', 51, 45, 7, 3),
    rect('ink', 43, 45, 2, 3),
    rect('ink', 54, 45, 2, 3),
    rect('bright', 43, 45, 1, 1),
    rect('bright', 54, 45, 1, 1),
    rect('hair', 39, 44, 2, 2),
    rect('hair', 57, 44, 2, 2),
    rect('skinDeep', 48, 49, 2, 6),
    rect('skinLight', 47, 50, 1, 4),
    rect('skinDeep', 47, 55, 5, 1),
    rect('skinLight', 43, 53, 2, 1),
    rect('skinDeep', 44, 58, 10, 2),
    rect('skinLight', 45, 58, 7, 1),
    rect('skinDeep', 43, 61, 3, 1),
    rect('skinDeep', 54, 60, 2, 1),
    polygon('cream', '38,76 42,71 48,78 55,71 59,76 48,86'),
    polygon('skinDeep', '41,72 48,78 55,72 53,76 48,81 43,76'),
    polygon('skinLight', '42,73 48,78 45,78'),
    polygon(coatDeep, '38,75 48,87 35,107 29,82'),
    polygon(coatLight, '59,75 48,87 61,107 68,82'),
    polygon('gold', '47,86 50,86 51,90 48,92 46,90'),
    rect(coatDeep, 40, 96, 17, 2),
    rect('gold', 40, 97, 17, 2),
    rect('ink', 22, 105, 5, 7),
    rect('ink', 71, 105, 5, 7),
  ];
  if (archer)
    layers.push(
      polygon('greenDeep', '30,24 40,12 58,14 68,27 64,37 58,25 49,21 41,25 35,38'),
      polygon('green', '33,25 41,15 53,15 43,22 37,32'),
      rect('greenLight', 39, 17, 9, 2),
      rect('gold', 54, 17, 4, 2),
      polygon('hair', '32,36 35,28 37,44 34,56 30,57'),
      rect('gold', 16, 76, 2, 27),
      rect('hairMid', 18, 80, 2, 20),
    );
  if (mage)
    layers.push(
      polygon('redDeep', '30,36 32,17 39,7 54,5 65,17 70,37 62,30 57,17 42,17 36,33'),
      polygon('red', '33,24 39,10 52,8 44,14 39,23'),
      polygon('redLight', '42,10 52,8 56,13 46,12'),
      polygon('redDeep', '61,23 68,41 68,67 62,75 60,53'),
      rect('gold', 70, 55, 3, 56),
      rect('bright', 69, 52, 5, 5),
    );
  if (hero === 'guardian')
    layers.push(
      polygon('steel', '28,83 34,72 39,76 34,94 20,101 16,89'),
      polygon('light', '19,88 33,75 29,84 21,92'),
      polygon('steel', '65,76 79,84 83,94 72,98 60,89'),
      polygon('light', '66,78 77,84 72,84 63,80'),
      rect('gold', 19, 94, 2, 9),
      rect('gold', 73, 92, 2, 10),
      polygon('steel', '31,27 37,18 59,18 67,27 66,39 61,38 58,27 38,27 35,40 30,38'),
      rect('light', 39, 19, 19, 2),
      rect('gold', 47, 15, 3, 13),
      rect('ink', 34, 46, 4, 2),
      rect('ink', 60, 46, 4, 2),
    );
  if (equipped) layers.push(rect('bright', 46, 94, 5, 3), rect('cream', 48, 95, 1, 1));
  if (expression === 'hurt')
    layers.push(
      rect('skinDeep', 40, 45, 7, 2),
      rect('skinDeep', 51, 45, 7, 2),
      rect('skinDeep', 47, 58, 7, 2),
    );
  if (expression === 'fallen')
    layers.push(
      rect('skinDeep', 40, 46, 7, 2),
      rect('skinDeep', 51, 46, 7, 2),
      rect('skinDeep', 45, 59, 9, 1),
    );
  return layers;
}

export function pixelPortrait(
  hero: Hero,
  expression: Expression = 'ready',
  equipped = false,
): string {
  const shapes = portraitLayers(hero, expression, equipped)
    .map(([color, shape]) => shape.replace('/>', ` fill="${palette[color]}"/>`))
    .join('');
  return `<svg class="pixel-portrait" viewBox="0 0 96 112" width="192" height="224" shape-rendering="crispEdges" aria-hidden="true">${shapes}</svg>`;
}
