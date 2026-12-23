import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const MODES = {
  TREE: 'TREE',
  SCATTER: 'SCATTER',
  FOCUS: 'FOCUS',
};

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const TREE_HEIGHT = 14.4;
const TREE_BASE_Y = -8.2;
const TREE_MAX_RADIUS = 5.9;

export class LuxuryTreeScene {
  constructor(container, initialPhotos = []) {
    this.container = container;
    this.mode = MODES.TREE;
    this.focusedPhotoIndex = 0;

    // Rotation & camera control state
    this.targetYaw = 0;
    this.currentYaw = 0;
    this.targetPitch = 0.05;
    this.currentPitch = 0.05;
    this.targetZoom = 25.5;
    this.currentZoom = 25.5;
    this.autoRotateSpeed = 0.22;
    this.handRotateInfluence = { yawVel: 0, pitchTarget: 0.05, active: false };

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.tempObj = new THREE.Object3D();
    this.tempVec = new THREE.Vector3();
    this.tempVec2 = new THREE.Vector3();
    this.tempQuat = new THREE.Quaternion();

    this._initRenderer();
    this._initScene();
    this._initPostProcessing();
    this._createBackgroundStars();
    this._createSnowDust();
    this._createTopStar();
    this._createOrnaments();
    this._createPhotoFrames(initialPhotos);

    this._bindResize();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02040a);
    this.scene.fog = new THREE.FogExp2(0x02040a, 0.011);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.camera.position.set(0, 1.2, this.currentZoom);

    // Metallic reflections environment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.75;
    pmrem.dispose();

    // Lighting
    const ambient = new THREE.AmbientLight(0x1f2847, 0.9);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe7b3, 2.2);
    keyLight.position.set(10, 16, 14);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4c78d8, 1.1);
    rimLight.position.set(-14, 6, -12);
    this.scene.add(rimLight);

    this.starLight = new THREE.PointLight(0xffcf5c, 4.5, 28, 1.5);
    this.starLight.position.set(0, TREE_BASE_Y + TREE_HEIGHT + 0.9, 0);
    this.scene.add(this.starLight);

    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.photoGroup = new THREE.Group();
    this.treeGroup.add(this.photoGroup);
  }

  _initPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.42, // strength
      0.42, // radius
      0.88  // threshold so crisp photos stay clean while lights & gold gleam
    );
    this.composer.addPass(this.bloomPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  _createBackgroundStars() {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const gold = new THREE.Color(0xffe59e);
    const white = new THREE.Color(0xeef4ff);
    const blue = new THREE.Color(0x9fc2ff);

    for (let i = 0; i < count; i++) {
      const r = 38 + Math.random() * 58;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      const c = pick < 0.45 ? gold : pick < 0.85 ? white : blue;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.24,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.bgStars = new THREE.Points(geo, mat);
    this.scene.add(this.bgStars);
  }

  _createSnowDust() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    this.snowVelocities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      this.snowVelocities[i] = 0.35 + Math.random() * 0.75;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.14,
      color: 0xffe4a0,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.snowDust = new THREE.Points(geo, mat);
    this.scene.add(this.snowDust);
  }

  _createTopStar() {
    const starShape = new THREE.Shape();
    const outerR = 1.05;
    const innerR = 0.45;
    const points = 5;

    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = -Math.sin(angle) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.09,
      bevelThickness: 0.09,
    });
    extrudeGeo.center();

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf7a,
      emissive: 0xffb833,
      emissiveIntensity: 1.9,
      metalness: 0.8,
      roughness: 0.18,
      toneMapped: false,
    });

    this.topStar = new THREE.Mesh(extrudeGeo, starMat);
    this.topStarTreePos = new THREE.Vector3(0, TREE_BASE_Y + TREE_HEIGHT + 0.75, 0);
    this.topStarScatterPos = new THREE.Vector3(0, 8.8, -2);
    this.topStar.position.copy(this.topStarTreePos);
    this.treeGroup.add(this.topStar);
  }

  _buildOrnamentParticle(index, total, scaleRange) {
    const t = Math.pow(index / total, 0.86); // denser toward base like a real tree
    const y = TREE_BASE_Y + t * TREE_HEIGHT;
    const coneRadius = (1 - t * 0.94) * TREE_MAX_RADIUS;
    const radialJitter = 0.45 + Math.random() * 0.62;
    const angle = index * GOLDEN_ANGLE + (Math.random() - 0.5) * 0.4;
    const r = coneRadius * radialJitter;

    const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);

    // Galaxy / Scatter position
    const sr = 6.8 + Math.random() * 11.5;
    const sTheta = Math.random() * Math.PI * 2;
    const sPhi = Math.acos(2 * Math.random() - 1);
    const scatterPos = new THREE.Vector3(
      sr * Math.sin(sPhi) * Math.cos(sTheta),
      sr * Math.cos(sPhi) * 0.68,
      sr * Math.sin(sPhi) * Math.sin(sTheta)
    );

    const baseScale = scaleRange[0] + Math.random() * (scaleRange[1] - scaleRange[0]);
    return {
      treePos,
      scatterPos,
      currentPos: treePos.clone(),
      baseScale,
      phase: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() - 0.5) * 1.4,
      rot: new THREE.Euler(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      ),
    };
  }

  _createOrnaments() {
    this.ornamentGroups = [];

    const sphereGeo = new THREE.SphereGeometry(1, 18, 14);
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    const configs = [
      {
        name: 'goldBalls',
        count: 640,
        geo: sphereGeo,
        scaleRange: [0.11, 0.31],
        mat: new THREE.MeshStandardMaterial({
          color: 0xf4c95d,
          metalness: 0.94,
          roughness: 0.14,
          emissive: 0x3b2604,
          emissiveIntensity: 0.35,
        }),
      },
      {
        name: 'redBalls',
        count: 280,
        geo: sphereGeo,
        scaleRange: [0.12, 0.29],
        mat: new THREE.MeshStandardMaterial({
          color: 0xc81f2f,
          metalness: 0.65,
          roughness: 0.18,
          emissive: 0x2e0408,
          emissiveIntensity: 0.4,
        }),
      },
      {
        name: 'emeraldGifts',
        count: 240,
        geo: boxGeo,
        scaleRange: [0.18, 0.36],
        mat: new THREE.MeshStandardMaterial({
          color: 0x165b3a,
          metalness: 0.45,
          roughness: 0.3,
          emissive: 0x052414,
          emissiveIntensity: 0.45,
        }),
      },
      {
        name: 'fairyLights',
        count: 460,
        geo: sphereGeo,
        scaleRange: [0.055, 0.115],
        isLight: true,
        mat: new THREE.MeshStandardMaterial({
          color: 0xfff4c2,
          emissive: 0xffc64d,
          emissiveIntensity: 2.3,
          roughness: 0.2,
          toneMapped: false,
        }),
      },
    ];

    for (const cfg of configs) {
      const mesh = new THREE.InstancedMesh(cfg.geo, cfg.mat, cfg.count);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const items = [];
      for (let i = 0; i < cfg.count; i++) {
        const p = this._buildOrnamentParticle(i, cfg.count, cfg.scaleRange);
        items.push(p);
        this.tempObj.position.copy(p.currentPos);
        this.tempObj.rotation.copy(p.rot);
        this.tempObj.scale.setScalar(p.baseScale);
        this.tempObj.updateMatrix();
        mesh.setMatrixAt(i, this.tempObj.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      this.treeGroup.add(mesh);
      this.ornamentGroups.push({ mesh, items, isLight: !!cfg.isLight });
    }
  }

  _createPhotoFrames(photoItems) {
    // Dispose existing photo groups
    for (const frame of this.photoFrames || []) {
      this.photoGroup.remove(frame.group);
    }
    this.photoFrames = [];

    if (!photoItems.length) return;

    // Duplicate up to 12 frames if user uploads fewer photos so tree looks lush
    const targetSlots = Math.max(photoItems.length, 10);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xe6be6a,
      metalness: 0.92,
      roughness: 0.18,
      emissive: 0x473006,
      emissiveIntensity: 0.35,
    });

    for (let i = 0; i < targetSlots; i++) {
      const item = photoItems[i % photoItems.length];
      const group = new THREE.Group();

      const h = 1.45;
      const w = h * item.aspect;
      const border = 0.085;

      // Gold backing / frame
      const borderGeo = new THREE.BoxGeometry(w + border * 2, h + border * 2, 0.06);
      const borderMesh = new THREE.Mesh(borderGeo, frameMat);
      group.add(borderMesh);

      // Front & Back crisp photo plane (brightness clamped below bloom threshold)
      const photoGeo = new THREE.PlaneGeometry(w, h);
      const photoMat = new THREE.MeshBasicMaterial({
        map: item.texture,
        color: 0xe6e6e6,
        toneMapped: true,
      });

      const frontPhoto = new THREE.Mesh(photoGeo, photoMat);
      frontPhoto.position.z = 0.034;
      frontPhoto.userData.photoIndex = i;
      group.add(frontPhoto);

      const backPhoto = new THREE.Mesh(photoGeo, photoMat);
      backPhoto.rotation.y = Math.PI;
      backPhoto.position.z = -0.034;
      backPhoto.userData.photoIndex = i;
      group.add(backPhoto);

      // Tree position along spiral
      const t = 0.14 + (i / targetSlots) * 0.68;
      const y = TREE_BASE_Y + t * TREE_HEIGHT;
      const radius = (1 - t * 0.92) * TREE_MAX_RADIUS + 0.52;
      const angle = i * GOLDEN_ANGLE * 1.65;
      const treePos = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);

      const treeRot = new THREE.Euler(
        (Math.random() - 0.5) * 0.18,
        Math.atan2(treePos.x, treePos.z),
        (Math.random() - 0.5) * 0.12
      );

      // Scatter position
      const sAngle = (i / targetSlots) * Math.PI * 2 + 0.4;
      const sRad = 6.2 + (i % 3) * 3.1;
      const scatterPos = new THREE.Vector3(
        Math.cos(sAngle) * sRad,
        ((i % 5) - 2) * 2.1,
        Math.sin(sAngle) * sRad
      );

      group.position.copy(treePos);
      group.rotation.copy(treeRot);
      group.userData.photoIndex = i;
      this.photoGroup.add(group);

      this.photoFrames.push({
        group,
        label: item.label,
        aspect: item.aspect,
        treePos,
        treeQuat: new THREE.Quaternion().setFromEuler(treeRot),
        scatterPos,
        phase: i * 0.85,
        currentScale: 1,
      });
    }

    this.focusedPhotoIndex = 0;
  }

  setPhotos(photoItems) {
    this._createPhotoFrames(photoItems);
  }

  setMode(newMode) {
    if (!Object.values(MODES).includes(newMode)) return;
    this.mode = newMode;
  }

  nextPhoto() {
    if (!this.photoFrames.length) return 0;
    this.focusedPhotoIndex = (this.focusedPhotoIndex + 1) % this.photoFrames.length;
    return this.focusedPhotoIndex;
  }

  prevPhoto() {
    if (!this.photoFrames.length) return 0;
    this.focusedPhotoIndex =
      (this.focusedPhotoIndex - 1 + this.photoFrames.length) % this.photoFrames.length;
    return this.focusedPhotoIndex;
  }

  getPhotoCount() {
    return this.photoFrames.length;
  }

  setHandRotation(yawVel, pitchTarget, active) {
    this.handRotateInfluence.yawVel = yawVel;
    this.handRotateInfluence.pitchTarget = pitchTarget;
    this.handRotateInfluence.active = active;
  }

  addDragRotation(deltaX, deltaY) {
    this.targetYaw += deltaX * 0.0075;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + deltaY * 0.0045, -0.45, 0.55);
  }

  addZoom(delta) {
    this.targetZoom = THREE.MathUtils.clamp(this.targetZoom + delta * 0.015, 13, 34);
  }

  resetView() {
    this.targetYaw = 0;
    this.targetPitch = 0.05;
    this.targetZoom = 25.5;
    this.mode = MODES.TREE;
  }

  pickPhotoAtClientPos(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const meshes = [];
    for (const f of this.photoFrames) {
      meshes.push(f.group);
    }
    const hits = this.raycaster.intersectObjects(meshes, true);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.photoIndex;
      if (typeof idx === 'number') {
        this.focusedPhotoIndex = idx;
        this.mode = MODES.FOCUS;
        return idx;
      }
    }
    return -1;
  }

  _bindResize() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      this.bloomPass.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Rotation & camera damping
    if (this.mode === MODES.FOCUS) {
      this.targetYaw += dt * 0.08;
    } else if (this.handRotateInfluence.active) {
      this.targetYaw += this.handRotateInfluence.yawVel * dt;
      this.targetPitch = THREE.MathUtils.lerp(
        this.targetPitch,
        this.handRotateInfluence.pitchTarget,
        1 - Math.exp(-4 * dt)
      );
    } else {
      this.targetYaw += this.autoRotateSpeed * dt;
    }

    const rotDamp = 1 - Math.exp(-6 * dt);
    this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, this.targetYaw, rotDamp);
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, this.targetPitch, rotDamp);
    this.currentZoom = THREE.MathUtils.lerp(this.currentZoom, this.targetZoom, rotDamp);

    this.treeGroup.rotation.y = this.currentYaw;
    this.treeGroup.rotation.x = this.currentPitch;

    this.camera.position.z = this.currentZoom;
    this.camera.position.y = 1.2 - this.currentPitch * 2.2;
    this.camera.lookAt(0, 0.75, 0);

    // Slowly drift background stars
    this.bgStars.rotation.y = elapsed * 0.014;

    // Snow dust falling
    const snowArr = this.snowDust.geometry.attributes.position.array;
    for (let i = 0; i < this.snowVelocities.length; i++) {
      const yIdx = i * 3 + 1;
      snowArr[yIdx] -= this.snowVelocities[i] * dt;
      snowArr[i * 3] += Math.sin(elapsed * 0.6 + i) * 0.004;
      if (snowArr[yIdx] < -13) {
        snowArr[yIdx] = 13;
      }
    }
    this.snowDust.geometry.attributes.position.needsUpdate = true;

    // Top star animation
    const starTarget =
      this.mode === MODES.TREE ? this.topStarTreePos : this.topStarScatterPos;
    this.topStar.position.lerp(starTarget, 1 - Math.exp(-4.5 * dt));
    this.topStar.rotation.y = elapsed * 0.9;
    this.topStar.scale.setScalar(
      this.mode === MODES.FOCUS ? 0.55 : 1 + Math.sin(elapsed * 2.5) * 0.06
    );
    this.starLight.position.copy(this.topStar.position);

    // Ornaments update
    const posLerp = 1 - Math.exp((this.mode === MODES.TREE ? -5.0 : -3.6) * dt);
    const isScattered = this.mode !== MODES.TREE;

    for (const group of this.ornamentGroups) {
      const { mesh, items, isLight } = group;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const target = isScattered ? item.scatterPos : item.treePos;

        this.tempVec.copy(target);
        if (isScattered) {
          this.tempVec.y += Math.sin(elapsed * 1.1 + item.phase) * 0.35;
          this.tempVec.x += Math.cos(elapsed * 0.8 + item.phase) * 0.25;
        }
        item.currentPos.lerp(this.tempVec, posLerp);

        item.rot.y += item.spinSpeed * dt;
        let s = item.baseScale;
        if (isLight) {
          s *= 0.78 + 0.38 * Math.sin(elapsed * 3.4 + item.phase);
        }
        if (this.mode === MODES.FOCUS) {
          s *= 0.72;
        }

        this.tempObj.position.copy(item.currentPos);
        this.tempObj.rotation.copy(item.rot);
        this.tempObj.scale.setScalar(s);
        this.tempObj.updateMatrix();
        mesh.setMatrixAt(i, this.tempObj.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Photo frames update
    this.treeGroup.updateMatrixWorld();
    const invTreeQuat = this.treeGroup.quaternion.clone().invert();
    const camWorldPos = this.camera.position.clone();
    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const focusWorldTarget = camWorldPos.clone().addScaledVector(camForward, 6.8);
    const focusLocalTarget = this.treeGroup.worldToLocal(focusWorldTarget.clone());

    const focusScale = Math.min(window.innerWidth / window.innerHeight, 1.35) * 1.44;

    for (let i = 0; i < this.photoFrames.length; i++) {
      const f = this.photoFrames[i];
      const isFocused = this.mode === MODES.FOCUS && i === this.focusedPhotoIndex;

      if (isFocused) {
        f.group.position.lerp(focusLocalTarget, 1 - Math.exp(-7.5 * dt));
        this.tempQuat.copy(invTreeQuat).multiply(this.camera.quaternion);
        f.group.quaternion.slerp(this.tempQuat, 1 - Math.exp(-7.5 * dt));
        f.currentScale = THREE.MathUtils.lerp(f.currentScale, focusScale, 1 - Math.exp(-7.5 * dt));
      } else if (this.mode === MODES.TREE) {
        this.tempVec.copy(f.treePos);
        this.tempVec.y += Math.sin(elapsed * 1.4 + f.phase) * 0.08;
        f.group.position.lerp(this.tempVec, 1 - Math.exp(-5.0 * dt));
        f.group.quaternion.slerp(f.treeQuat, 1 - Math.exp(-5.0 * dt));
        f.currentScale = THREE.MathUtils.lerp(f.currentScale, 0.88, 1 - Math.exp(-5.0 * dt));
      } else {
        // SCATTER or background during FOCUS
        this.tempVec.copy(f.scatterPos);
        this.tempVec.y += Math.sin(elapsed * 1.1 + f.phase) * 0.4;
        f.group.position.lerp(this.tempVec, 1 - Math.exp(-4.0 * dt));

        // Gently face outward/camera
        this.tempQuat.copy(invTreeQuat).multiply(this.camera.quaternion);
        f.group.quaternion.slerp(this.tempQuat, 1 - Math.exp(-2.8 * dt));
        const bgScale = this.mode === MODES.FOCUS ? 0.62 : 1.08;
        f.currentScale = THREE.MathUtils.lerp(f.currentScale, bgScale, 1 - Math.exp(-4.5 * dt));
      }

      f.group.scale.setScalar(f.currentScale);
    }

    this.composer.render();
  }
}
