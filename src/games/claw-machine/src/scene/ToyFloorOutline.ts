import { Graphics } from 'pixi.js';

// Координаты дна относительно корпуса автомата: обход справа оставляет место для лотка.
const FLOOR_OUTLINE = [
  -240,
  180, // дальний левый угол
  225,
  170, // дальний правый угол
  250,
  194, // выступ у правой стенки
  140,
  194, // вырез перед лотком
  175,
  237, // ближний правый угол
  -120,
  250, // ближний левый угол
];

export class ToyFloorOutline extends Graphics {
  constructor() {
    super();

    this.poly(FLOOR_OUTLINE).stroke({
      color: 0xffffff,
      width: 2,
      alpha: 0.9,
    });
  }
}
