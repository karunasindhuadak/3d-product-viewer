import * as THREE from "three";

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const TINT_BLEND_FACTOR = 0.55;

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

/**
 * Captures cloned color, metalness, and roughness values for every unique
 * mesh material before any runtime overrides are applied.
 */
export function cacheOriginalMaterials(object) {
  const snapshots = new Map();
  if (!object) {
    return snapshots;
  }

  object.traverse((child) => {
    if (!child.isMesh || !child.material) {
      return;
    }

    const matList = Array.isArray(child.material)
      ? child.material
      : [child.material];

    for (const material of matList) {
      if (!material || snapshots.has(material)) {
        continue;
      }

      snapshots.set(material, {
        color: material.color ? material.color.clone() : null,
        metalness:
          typeof material.metalness === "number" ? material.metalness : null,
        roughness:
          typeof material.roughness === "number" ? material.roughness : null,
      });
    }
  });

  return snapshots;
}

/**
 * Applies optional tint, metalness, and roughness overrides using cached
 * original snapshots so clearing any field restores exact original values.
 */
export function applyMaterialOverrides(
  object,
  materialOptions,
  originalMaterials,
) {
  if (!object || !originalMaterials || originalMaterials.size === 0) {
    return;
  }

  const tintHex =
    typeof materialOptions?.tint === "string" &&
    HEX_COLOR_REGEX.test(materialOptions.tint.trim())
      ? materialOptions.tint.trim()
      : null;
  const tintColor = tintHex ? new THREE.Color(tintHex) : null;

  const metalnessOverride =
    typeof materialOptions?.metalness === "number" &&
    Number.isFinite(materialOptions.metalness)
      ? THREE.MathUtils.clamp(materialOptions.metalness, 0, 1)
      : null;

  const roughnessOverride =
    typeof materialOptions?.roughness === "number" &&
    Number.isFinite(materialOptions.roughness)
      ? THREE.MathUtils.clamp(materialOptions.roughness, 0, 1)
      : null;

  for (const [material, original] of originalMaterials.entries()) {
    if (material.color && original.color) {
      if (tintColor) {
        material.color.copy(original.color).lerp(tintColor, TINT_BLEND_FACTOR);
      } else {
        material.color.copy(original.color);
      }
    }

    if (typeof material.metalness === "number" && original.metalness !== null) {
      material.metalness =
        metalnessOverride !== null ? metalnessOverride : original.metalness;
    }

    if (typeof material.roughness === "number" && original.roughness !== null) {
      material.roughness =
        roughnessOverride !== null ? roughnessOverride : original.roughness;
    }

    material.needsUpdate = true;
  }
}
