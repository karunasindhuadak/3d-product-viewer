import * as THREE from "three";

/**
 * Scales an Object3D uniformly so its largest bounding-box dimension matches
 * targetSize, and centers it at the world origin (0, 0, 0).
 */
export function centerAndScaleModel(object, targetSize = 2.4) {
  if (!object) {
    return null;
  }

  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) {
    return null;
  }

  const rawSize = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
  const scale = maxDim > 0 ? targetSize / maxDim : 1;

  object.scale.multiplyScalar(scale);
  object.updateMatrixWorld(true);

  box.setFromObject(object);
  const center = box.getCenter(new THREE.Vector3());
  object.position.sub(center);
  object.updateMatrixWorld(true);

  box.setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const finalCenter = box.getCenter(new THREE.Vector3());

  return { box, size, center: finalCenter, scale };
}

/**
 * Traverses an Object3D and disposes unique geometries, materials, and textures.
 */
export function disposeObject3D(object) {
  if (!object) {
    return;
  }

  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  object.traverse((child) => {
    if (child.geometry) {
      geometries.add(child.geometry);
    }

    if (child.material) {
      const matList = Array.isArray(child.material)
        ? child.material
        : [child.material];

      for (const material of matList) {
        if (!material) {
          continue;
        }
        materials.add(material);

        for (const value of Object.values(material)) {
          if (value && value.isTexture) {
            textures.add(value);
          }
        }
      }
    }
  });

  for (const texture of textures) {
    texture.dispose();
  }
  for (const material of materials) {
    material.dispose();
  }
  for (const geometry of geometries) {
    geometry.dispose();
  }
}

/**
 * Toggles wireframe rendering on all mesh materials inside an Object3D.
 */
export function toggleModelWireframe(object, enabled) {
  if (!object) {
    return;
  }

  const isWireframe = Boolean(enabled);

  object.traverse((child) => {
    if (!child.isMesh || !child.material) {
      return;
    }

    const matList = Array.isArray(child.material)
      ? child.material
      : [child.material];

    for (const material of matList) {
      if (material && "wireframe" in material) {
        material.wireframe = isWireframe;
        material.needsUpdate = true;
      }
    }
  });
}
