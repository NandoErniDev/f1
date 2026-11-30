import * as THREE from 'three';

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.skidCount = 1000;
    this.dummy = new THREE.Object3D();

    const skidGeo = new THREE.PlaneGeometry(0.34, 1.25);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x07080a,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4
    });
    this.skids = new THREE.InstancedMesh(skidGeo, skidMat, this.skidCount);
    this.skids.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.skids.frustumCulled = false;
    this.skids.renderOrder = 2;
    this.hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.skidCount; i++) this.skids.setMatrixAt(i, this.hiddenMatrix);
    this.skids.instanceMatrix.needsUpdate = true;
    this.skidCursor = 0;
    scene.add(this.skids);

    this.maxSparks = 320;
    this.sparkPositions = new Float32Array(this.maxSparks * 3);
    this.sparkVelocities = new Float32Array(this.maxSparks * 3);
    this.sparkLife = new Float32Array(this.maxSparks);
    for (let i = 0; i < this.maxSparks; i++) {
      this.sparkPositions[i * 3 + 1] = -9999;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xffb45c,
      size: 0.28,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.sparksMesh = new THREE.Points(sparkGeo, sparkMat);
    this.sparksMesh.frustumCulled = false;
    scene.add(this.sparksMesh);
    this.sparkCursor = 0;
  }

  addSkid(pos, heading) {
    this.dummy.position.set(pos.x, 0.048, pos.z);
    this.dummy.rotation.set(0, heading, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.skids.setMatrixAt(this.skidCursor, this.dummy.matrix);
    this.skids.instanceMatrix.needsUpdate = true;
    this.skidCursor = (this.skidCursor + 1) % this.skidCount;
  }

  sparks(pos, count = 14) {
    for (let i = 0; i < count; i++) {
      const index = this.sparkCursor;
      this.sparkCursor = (this.sparkCursor + 1) % this.maxSparks;
      const offset = index * 3;
      this.sparkPositions[offset] = pos.x + (Math.random() - 0.5) * 1.8;
      this.sparkPositions[offset + 1] = 0.18 + Math.random() * 0.6;
      this.sparkPositions[offset + 2] = pos.z + (Math.random() - 0.5) * 1.8;
      this.sparkVelocities[offset] = (Math.random() - 0.5) * 10;
      this.sparkVelocities[offset + 1] = 2 + Math.random() * 6;
      this.sparkVelocities[offset + 2] = (Math.random() - 0.5) * 10;
      this.sparkLife[index] = 0.4 + Math.random() * 0.5;
    }
    this.sparksMesh.geometry.attributes.position.needsUpdate = true;
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < this.maxSparks; i++) {
      if (this.sparkLife[i] <= 0) continue;
      const offset = i * 3;
      this.sparkLife[i] -= dt;
      this.sparkVelocities[offset + 1] -= 23 * dt;
      this.sparkPositions[offset] += this.sparkVelocities[offset] * dt;
      this.sparkPositions[offset + 1] += this.sparkVelocities[offset + 1] * dt;
      this.sparkPositions[offset + 2] += this.sparkVelocities[offset + 2] * dt;
      if (this.sparkPositions[offset + 1] < 0.04 || this.sparkLife[i] <= 0) {
        this.sparkPositions[offset + 1] = -9999;
        this.sparkLife[i] = 0;
      }
      dirty = true;
    }
    if (dirty) this.sparksMesh.geometry.attributes.position.needsUpdate = true;
  }

  reset() {
    for (let i = 0; i < this.skidCount; i++) this.skids.setMatrixAt(i, this.hiddenMatrix);
    this.skids.instanceMatrix.needsUpdate = true;
    this.skidCursor = 0;
    for (let i = 0; i < this.maxSparks; i++) {
      this.sparkLife[i] = 0;
      this.sparkPositions[i * 3 + 1] = -9999;
    }
    this.sparksMesh.geometry.attributes.position.needsUpdate = true;
    this.sparkCursor = 0;
  }
}
