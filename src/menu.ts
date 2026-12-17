export interface Item {
  name: string;
  price: number;
  img: string;
}

const six = (): Item[] => [
  { name: 'Pistachio', price: 319, img: 'pistachio.png' },
  { name: 'Nutella', price: 319, img: 'nutella-special.png' },
  { name: 'Pistachio Nutella', price: 319, img: 'pistachio-nutella.webp' },
  { name: 'Kinder Nutella', price: 319, img: 'kinder-nutella.webp' },
  { name: 'Trio', price: 319, img: 'koshari-trio.webp' },
  { name: 'Pistachio Lotus', price: 319, img: 'pistachio-lotus.webp' },
];

export const MENU: Record<string, Item[]> = {
  Koshari: six(),
  Salankatia: six(),

  Louah: [
    { name: 'Trio', price: 349, img: 'louah trio.png' },
    { name: 'Chocolate Kinder', price: 349, img: 'chocolate-kinder.png' },
    { name: 'Creme De La Creme', price: 349, img: 'creme de la creme.png' },
  ],

  'Heba Cake': [
    { name: 'Triple Chocolate', price: 279, img: 'triple chocolate cake.png' },
    { name: 'Double Kinder Heba Cake', price: 279, img: 'double kinder heba.png' },
  ],

  'New Arrivals': [
    { name: 'De Paris', price: 379, img: 'deparis.png' },
    { name: 'Fazea Chocola Cake', price: 379, img: 'fazea chocolate cake.png' },
  ],

  'House Specials': [
    { name: 'Kabsa', price: 349, img: 'kabsa.png' },
    { name: 'Cheese Bomb', price: 290, img: 'cheese bombs.png' },
  ],

  'Milk Shakes': [
    { name: 'Strawberry', price: 199, img: 'strawberry mikshake.png' },
    { name: 'Kit Kat', price: 199, img: 'kitkat milkshake.png' },
    { name: 'Biscoff', price: 199, img: 'biscoff milkshake.png' },
    { name: 'Oreo', price: 199, img: 'oreo milkshake.png' },
    { name: 'Nutella Brownie', price: 199, img: 'nutella brownie milkshake.png' },
  ],
};

export const ORDER_LINK = '';
