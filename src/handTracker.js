// MediaPipe HandLandmarker wrapper with robust gesture classification & PIP skeleton drawing

const VISION_BUNDLE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs';
const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export const GESTURES = {
  NONE: 'NONE',
  FIST: 'FIST',
  PALM: 'PALM',
  PINCH: 'PINCH',
  VICTORY: 'VICTORY',
};

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class HandGestureTracker {
  constructor(videoEl, canvasEl, callbacks = {}) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.callbacks = callbacks;

    this.landmarker = null;
    this.stream = null;
    this.running = false;
    this.rafId = null;
    this.lastVideoTime = -1;

    // Temporal debouncing
    this.pendingGesture = GESTURES.NONE;
    this.pendingCount = 0;
    this.stableGesture = GESTURES.NONE;

    // Swipe detection while pinching for cycling photos
    this.pinchAnchorX = null;
    this.lastPhotoSwitchAt = 0;
    this.lastVictoryAt = 0;
  }

  async _ensureLandmarker() {
    if (this.landmarker) return;
    const vision = await import(VISION_BUNDLE_URL);
    const { FilesetResolver, HandLandmarker } = vision;
    const fileset = await FilesetResolver.forVisionTasks(WASM_BASE_URL);
    this.landmarker = await HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: HAND_MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
  }

  async start() {
    if (this.running) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('当前浏览器不支持摄像头访问');
    }

    this.callbacks.onLoading?.('正在初始化手势识别模型...');
    await this._ensureLandmarker();

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });

    this.videoEl.srcObject = this.stream;
    await this.videoEl.play();

    this.canvasEl.width = this.videoEl.videoWidth || 320;
    this.canvasEl.height = this.videoEl.videoHeight || 240;

    this.running = true;
    this.lastVideoTime = -1;
    this._loop();
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.videoEl.srcObject = null;
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this.stableGesture = GESTURES.NONE;
    this.callbacks.onHandLost?.();
  }

  _classify(lm) {
    const wrist = lm[0];
    const palmSize = Math.max(dist2D(wrist, lm[9]), 0.04);

    const isExtended = (tipIdx, pipIdx) =>
      dist2D(lm[tipIdx], wrist) > dist2D(lm[pipIdx], wrist) * 1.14;

    const indexExt = isExtended(8, 6);
    const middleExt = isExtended(12, 10);
    const ringExt = isExtended(16, 14);
    const pinkyExt = isExtended(20, 18);

    const extCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;
    const pinchRatio = dist2D(lm[4], lm[8]) / palmSize;

    // 1. Pinch / OK gesture: thumb & index close together
    if (pinchRatio < 0.35 && (middleExt || ringExt || extCount >= 1)) {
      return GESTURES.PINCH;
    }

    // 2. Closed Fist: all four fingers curled
    if (extCount === 0 && pinchRatio >= 0.25) {
      return GESTURES.FIST;
    }
    if (extCount === 0) {
      return GESTURES.FIST;
    }

    // 3. Victory / Two fingers: index & middle extended, ring & pinky curled
    if (indexExt && middleExt && !ringExt && !pinkyExt) {
      return GESTURES.VICTORY;
    }

    // 4. Open Palm: 4 fingers extended
    if (extCount >= 3) {
      return GESTURES.PALM;
    }

    return GESTURES.NONE;
  }

  _drawLandmarks(lm, gesture) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    this.ctx.clearRect(0, 0, w, h);

    const lineColor =
      gesture === GESTURES.PINCH
        ? 'rgba(94, 234, 212, 0.85)'
        : 'rgba(243, 210, 122, 0.85)';

    this.ctx.strokeStyle = lineColor;
    this.ctx.lineWidth = 2;

    for (const [a, b] of HAND_CONNECTIONS) {
      this.ctx.beginPath();
      this.ctx.moveTo(lm[a].x * w, lm[a].y * h);
      this.ctx.lineTo(lm[b].x * w, lm[b].y * h);
      this.ctx.stroke();
    }

    for (let i = 0; i < lm.length; i++) {
      const p = lm[i];
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      this.ctx.beginPath();
      this.ctx.arc(p.x * w, p.y * h, isTip ? 3.8 : 2.3, 0, Math.PI * 2);
      this.ctx.fillStyle = isTip ? '#fff6d6' : '#e6be6a';
      this.ctx.fill();
    }

    if (gesture === GESTURES.PINCH) {
      const mx = ((lm[4].x + lm[8].x) / 2) * w;
      const my = ((lm[4].y + lm[8].y) / 2) * h;
      this.ctx.beginPath();
      this.ctx.arc(mx, my, 10, 0, Math.PI * 2);
      this.ctx.strokeStyle = '#5eead4';
      this.ctx.lineWidth = 2.5;
      this.ctx.stroke();
    }
  }

  _loop() {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(() => this._loop());

    if (this.videoEl.readyState < 2) return;
    const now = performance.now();
    if (this.videoEl.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.videoEl.currentTime;

    const result = this.landmarker.detectForVideo(this.videoEl, now);
    if (!result.landmarks || result.landmarks.length === 0) {
      this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
      this.pendingGesture = GESTURES.NONE;
      this.pendingCount = 0;
      if (this.stableGesture !== GESTURES.NONE) {
        this.stableGesture = GESTURES.NONE;
        this.callbacks.onHandLost?.();
      }
      return;
    }

    const lm = result.landmarks[0];
    const detected = this._classify(lm);
    this._drawLandmarks(lm, detected);

    // Mirrored palm X in [0..1], left=0, right=1
    const palmX = 1 - lm[9].x;
    const palmY = lm[9].y;
    this.callbacks.onHandMove?.({ palmX, palmY, gesture: detected });

    // Temporal debounce
    if (detected === this.pendingGesture) {
      this.pendingCount++;
    } else {
      this.pendingGesture = detected;
      this.pendingCount = 1;
    }

    if (this.pendingCount >= 4 && detected !== this.stableGesture) {
      this.stableGesture = detected;
      this.pinchAnchorX = detected === GESTURES.PINCH ? palmX : null;
      this.callbacks.onGestureChange?.(detected);
    }

    // Pinch horizontal swipe cycles photos
    if (this.stableGesture === GESTURES.PINCH) {
      if (this.pinchAnchorX === null) this.pinchAnchorX = palmX;
      const dx = palmX - this.pinchAnchorX;
      if (Math.abs(dx) > 0.14 && now - this.lastPhotoSwitchAt > 750) {
        this.lastPhotoSwitchAt = now;
        this.pinchAnchorX = palmX;
        this.callbacks.onPhotoStep?.(dx > 0 ? 1 : -1);
      }
    }

    // Victory gesture advances photo cleanly
    if (this.stableGesture === GESTURES.VICTORY && now - this.lastVictoryAt > 900) {
      this.lastVictoryAt = now;
      this.callbacks.onPhotoStep?.(1);
    }
  }
}
