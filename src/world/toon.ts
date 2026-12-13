import * as THREE from 'three';

let sharedGradientMap: THREE.DataTexture | null = null;
const outlineMaterials = new Map<string, THREE.ShaderMaterial>();
const skinnedOutlineMaterials = new Map<string, THREE.ShaderMaterial>();

/**
 * Shared 3-band crisp cel-shading gradient map (deep shadow, midtone, bright lit).
 * Uses NearestFilter for sharp Street Generals / Crows Zero comic bands.
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  const bands = new Uint8Array([78, 168, 255]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

/**
 * Fast MeshToonMaterial factory — zero PBR/PMREM/bumpMap overhead!
 */
export function createToonMaterial(params: THREE.MeshToonMaterialParameters): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    gradientMap: getToonGradientMap(),
    ...params,
  });
}

/**
 * Ultra-cheap vertex-normal extruded inverted-hull ink outline shader (static & instanced).
 */
export function getInkOutlineMaterial(thickness = 0.012, colorHex = 0x0d0e12): THREE.ShaderMaterial {
  const key = `${thickness.toFixed(4)}_${colorHex}`;
  const existing = outlineMaterials.get(key);
  if (existing) return existing;

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 extruded = position + normalize(normal) * uThickness;
        #ifdef USE_INSTANCING
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(extruded, 1.0);
        #else
          gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
        #endif
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });

  outlineMaterials.set(key, mat);
  return mat;
}

/**
 * Skinned inverted-hull ink outline shader for rigged Blender .glb SkinnedMeshes!
 * Deforms smoothly in lockstep with skeletal bones.
 */
export function getSkinnedInkOutlineMaterial(
  thickness = 0.011,
  colorHex = 0x0b0c10
): THREE.ShaderMaterial {
  const key = `skin_${thickness.toFixed(4)}_${colorHex}`;
  const existing = skinnedOutlineMaterials.get(key);
  if (existing) return existing;

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform float uThickness;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        transformed += normalize(objectNormal) * uThickness;
        #include <skinning_vertex>
        #include <project_vertex>
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });

  skinnedOutlineMaterials.set(key, mat);
  return mat;
}

/**
 * Adds a lightweight BackSide ink outline child mesh sharing the exact same BufferGeometry.
 */
export function attachInkOutline(
  mesh: THREE.Mesh,
  thickness = 0.011,
  colorHex = 0x0d0e12
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMaterial(thickness, colorHex));
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.matrixAutoUpdate = false;
  outline.updateMatrix();
  mesh.add(outline);
  return outline;
}
