import type { ClawRig } from '../../mechanics/ClawRig';
import type { ToyField } from '../../mechanics/ToyField';
import type { ToyPhysicsWorld } from '../../mechanics/ToyPhysicsWorld';
import type { ClawSceneMotionView } from '../../scene/clawSceneTypes';
import type { ClawEffects } from './ClawEffects';
import type { ClawGrabService } from './ClawGrabService';
import type { ClawMovement } from './ClawMovement';

export class ClawScenePresenter {
  private readonly scene: ClawSceneMotionView;
  private readonly rig: ClawRig;
  private readonly field: ToyField;
  private readonly physics: ToyPhysicsWorld;
  private readonly movement: ClawMovement;
  private readonly grab: ClawGrabService;
  private readonly effects: ClawEffects;
  private readonly canMove: () => boolean;

  constructor(
    scene: ClawSceneMotionView,
    rig: ClawRig,
    field: ToyField,
    physics: ToyPhysicsWorld,
    movement: ClawMovement,
    grab: ClawGrabService,
    effects: ClawEffects,
    canMove: () => boolean,
  ) {
    this.scene = scene;
    this.rig = rig;
    this.field = field;
    this.physics = physics;
    this.movement = movement;
    this.grab = grab;
    this.effects = effects;
    this.canMove = canMove;
  }

  render(): void {
    const snapshot = this.rig.snapshot();
    const toys = this.field.listToys();
    const highlightedId = this.canMove()
      ? this.grab.findPickupTargetId(snapshot.position, toys)
      : null;

    this.scene.updateClaw({
      ...snapshot.position,
      open: snapshot.isOpen,
      swayX: this.movement.swayOffsetX,
    });
    this.scene.updateToys(
      toys.map((toy) => {
        const carried = toy.state === 'grabbed';
        const motion = this.physics.getMotion(toy.id);
        const effect = this.effects.getToyEffect(toy.id);
        let rotation = carried
          ? this.effects.carriedToyRotation
          : (motion?.rotation ?? 0) + effect.rotationOffset;
        if (effect.rotationOverride !== null) rotation = effect.rotationOverride;

        return {
          id: toy.id,
          kind: toy.kind,
          x: carried ? snapshot.position.x : toy.x,
          y: carried ? snapshot.position.y : toy.y,
          z: carried ? snapshot.position.z : 0,
          height: motion?.height ?? 0,
          rotation,
          offsetX: effect.offsetX,
          offsetY: effect.offsetY,
          visible: toy.state !== 'delivered',
          carried,
          highlighted: toy.id === highlightedId || effect.highlighted,
          inFrontOfGlass: effect.inFrontOfGlass,
        };
      }),
    );
  }
}
