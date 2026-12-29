import { Group, InstancedMesh, type Vector3 } from 'three';

// These batches store world coordinates in instance matrices. Neither the
// parent nor the meshes move, so no transform traversal is needed after setup.
export class StaticTiles extends Group {
  private lastX = Infinity;
  private lastZ = Infinity;
  private lastRange = 0;

  override updateMatrixWorld() {
    // All mesh and group transforms are identity, including in the mirrors.
  }

  updateRange(position: Vector3, far: number) {
    if (
      this.lastRange === far &&
      Math.hypot(position.x - this.lastX, position.z - this.lastZ) < 4
    )
      return;
    this.lastX = position.x;
    this.lastZ = position.z;
    this.lastRange = far;
    // Allow for the travel between checks and the offset to the mirrors.
    for (const child of this.children) {
      const mesh = child as InstancedMesh;
      if (!mesh.boundingSphere) mesh.computeBoundingSphere();
      const { center, radius } = mesh.boundingSphere!;
      mesh.visible =
        (position.x - center.x) ** 2 + (position.z - center.z) ** 2 <
        (far + radius + 16) ** 2;
    }
  }
}
