import * as THREE from "three";
import { makeGlowTexture, makeLatticeTexture, makePlankTexture, makeRoofTexture } from "./textures";

export type Mats = ReturnType<typeof createMaterials>;

export function createMaterials() {
  const roofTex = makeRoofTexture();
  const latticeTex = makeLatticeTexture();
  const plankTex = makePlankTexture();
  const glowTex = makeGlowTexture();

  const tile = new THREE.MeshStandardMaterial({
    map: roofTex,
    color: 0xd6dff0,
    roughness: 0.5,
    metalness: 0.15,
    emissive: 0x1a0c1c,
    emissiveIntensity: 0.8,
    side: THREE.DoubleSide,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xe0aa48,
    emissive: 0x8a5410,
    emissiveIntensity: 0.7,
    metalness: 0.75,
    roughness: 0.32,
  });
  const goldGlow = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffb347,
    emissiveIntensity: 1.6,
  });
  const crimson = new THREE.MeshStandardMaterial({
    color: 0x7c2420,
    roughness: 0.55,
    emissive: 0x2a0707,
    emissiveIntensity: 0.8,
  });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x35170f, roughness: 0.6, emissive: 0x120505, emissiveIntensity: 0.6 });
  const column = new THREE.MeshStandardMaterial({
    color: 0x5a1c16,
    roughness: 0.32,
    metalness: 0.1,
    emissive: 0x2a0806,
    emissiveIntensity: 0.9,
  });
  const stone = new THREE.MeshStandardMaterial({ color: 0x5a4a54, roughness: 0.75, emissive: 0x1a0e14, emissiveIntensity: 0.6 });
  const stoneLight = new THREE.MeshStandardMaterial({ color: 0x9a8a92, roughness: 0.7, emissive: 0x2a1a20, emissiveIntensity: 0.6 });
  const lattice = new THREE.MeshStandardMaterial({
    map: latticeTex,
    color: 0x8a3a20,
    emissive: 0xff9a50,
    emissiveMap: latticeTex,
    emissiveIntensity: 1.1,
    transparent: true,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });
  const deck = new THREE.MeshStandardMaterial({
    map: plankTex,
    color: 0xffffff,
    roughness: 0.65,
    emissive: 0x2a0e0a,
    emissiveIntensity: 0.5,
  });
  const lanternBody = new THREE.MeshStandardMaterial({
    color: 0xffe2c0,
    emissive: 0xffc890,
    emissiveIntensity: 1.8,
    roughness: 0.7,
  });
  const lanternRed = new THREE.MeshStandardMaterial({ color: 0xa81f1f, roughness: 0.45, emissive: 0x500808, emissiveIntensity: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    emissive: 0x501426,
    emissiveIntensity: 0.9,
    flatShading: true,
  });

  return {
    roofTex,
    latticeTex,
    plankTex,
    glowTex,
    tile,
    gold,
    goldGlow,
    crimson,
    woodDark,
    column,
    stone,
    stoneLight,
    lattice,
    deck,
    lanternBody,
    lanternRed,
    leafMat,
  };
}
