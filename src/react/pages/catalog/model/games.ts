export type Game = {
  id: string;
  number: string;
  translationKey: 'clawMachine' | 'goldenTemple';
  palette: 'violet' | 'amber';
  image?: string;
  imageFit?: 'cover' | 'contain';
  path?: string;
};

export const games: Game[] = [
  {
    id: 'claw-machine',
    number: '01',
    translationKey: 'clawMachine',
    palette: 'violet',
    image: '/claw-assets/claw_machine_preview.png',
    imageFit: 'contain',
    path: '/games/claw-machine',
  },
  {
    id: 'golden-temple',
    number: '02',
    translationKey: 'goldenTemple',
    palette: 'amber',
    image: '/egypt-assets/PNG/logo/slot_logo.jpg',
    path: '/games/egypt-slot',
  },
];
