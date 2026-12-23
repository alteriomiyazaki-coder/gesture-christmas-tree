import { LuxuryTreeScene, MODES } from './treeScene.js';
import { createSamplePhotoTextures, loadImageFileAsTexture } from './samplePhotos.js';
import { ChristmasMusicBox } from './audio.js';
import { HandGestureTracker, GESTURES } from './handTracker.js';

const MODE_LABELS = {
  [MODES.TREE]: '✊ 握拳聚拢成树 · 拖拽/移动手掌可旋转视角',
  [MODES.SCATTER]: '🖐️ 星云散开 · 移动手掌或拖拽旋转星云',
  [MODES.FOCUS]: '🤏 照片特写 · 左右滑动/方向键切换照片',
};

const els = {
  canvasContainer: document.getElementById('canvas-container'),
  uiLayer: document.getElementById('ui-layer'),
  dropOverlay: document.getElementById('drop-overlay'),
  photoInput: document.getElementById('photo-upload-input'),
  btnCamera: document.getElementById('btn-camera'),
  btnCameraLabel: document.getElementById('btn-camera-label'),
  btnReset: document.getElementById('btn-reset'),
  btnHideUi: document.getElementById('btn-hide-ui'),
  btnShowUi: document.getElementById('btn-show-ui'),
  webcamWrapper: document.getElementById('webcam-wrapper'),
  webcamVideo: document.getElementById('webcam-video'),
  handCanvas: document.getElementById('hand-canvas'),
  webcamBadge: document.getElementById('webcam-badge'),
  btnMusic: document.getElementById('btn-music'),
  btnMelody: document.getElementById('btn-melody'),
  melodyName: document.getElementById('melody-name'),
  btnModeTree: document.getElementById('btn-mode-tree'),
  btnModeScatter: document.getElementById('btn-mode-scatter'),
  btnModeFocus: document.getElementById('btn-mode-focus'),
  photoNav: document.getElementById('photo-nav'),
  btnPrevPhoto: document.getElementById('btn-prev-photo'),
  btnNextPhoto: document.getElementById('btn-next-photo'),
  photoCounter: document.getElementById('photo-counter'),
  statusPill: document.getElementById('status-pill'),
  statusText: document.getElementById('status-text'),
  toast: document.getElementById('toast'),
};

// State
const samplePhotos = createSamplePhotoTextures();
let customPhotos = [];
const scene = new LuxuryTreeScene(els.canvasContainer, samplePhotos);
const music = new ChristmasMusicBox();
let cameraEnabled = false;
let toastTimer = null;

function showToast(msg, duration = 2600) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, duration);
}

function updatePhotoCounter() {
  const total = scene.getPhotoCount();
  const current = scene.focusedPhotoIndex + 1;
  els.photoCounter.textContent = `${current} / ${total}`;
}

function setModeUI(mode, customStatus = null) {
  scene.setMode(mode);

  const buttons = [els.btnModeTree, els.btnModeScatter, els.btnModeFocus];
  for (const btn of buttons) {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  }

  els.photoNav.classList.toggle('hidden', mode !== MODES.FOCUS);
  updatePhotoCounter();
  els.statusText.textContent = customStatus || MODE_LABELS[mode];
}

// Hand Tracker
const tracker = new HandGestureTracker(els.webcamVideo, els.handCanvas, {
  onLoading: (msg) => {
    els.webcamBadge.textContent = 'LOADING';
    showToast(msg, 3500);
  },
  onHandMove: ({ palmX, palmY, gesture }) => {
    els.webcamBadge.textContent = gesture === GESTURES.NONE ? 'HAND' : gesture;
    els.statusPill.classList.add('gesture-active');

    // Smooth yaw velocity based on hand horizontal offset from center
    const deadzone = 0.08;
    const offset = palmX - 0.5;
    let yawVel = 0;
    if (Math.abs(offset) > deadzone) {
      yawVel = (offset - Math.sign(offset) * deadzone) * 3.2;
    }
    const pitchTarget = (palmY - 0.5) * 0.65;
    scene.setHandRotation(yawVel, pitchTarget, true);
  },
  onHandLost: () => {
    els.webcamBadge.textContent = 'WAITING';
    els.statusPill.classList.remove('gesture-active');
    scene.setHandRotation(0, 0.05, false);
  },
  onGestureChange: (gesture) => {
    if (gesture === GESTURES.FIST) {
      setModeUI(MODES.TREE, '✊ 识别到握拳 · 圣诞树已聚拢');
    } else if (gesture === GESTURES.PALM) {
      setModeUI(MODES.SCATTER, '🖐️ 识别到张开手掌 · 移动手掌旋转星云');
    } else if (gesture === GESTURES.PINCH) {
      setModeUI(MODES.FOCUS, '🤏 识别到捏合手势 · 照片特写（左右挥手切图）');
    } else if (gesture === GESTURES.VICTORY) {
      setModeUI(MODES.FOCUS, '✌️ 识别到比耶手势 · 已切换到下一张照片');
    }
  },
  onPhotoStep: (dir) => {
    if (scene.mode !== MODES.FOCUS) {
      setModeUI(MODES.FOCUS);
    }
    if (dir > 0) scene.nextPhoto();
    else scene.prevPhoto();
    updatePhotoCounter();
  },
});

async function toggleCamera() {
  if (cameraEnabled) {
    tracker.stop();
    cameraEnabled = false;
    els.webcamWrapper.classList.add('hidden');
    els.btnCamera.classList.remove('active');
    els.btnCameraLabel.textContent = 'ENABLE GESTURE';
    els.statusPill.classList.remove('gesture-active');
    setModeUI(scene.mode);
    showToast('已关闭摄像头手势控制');
    return;
  }

  try {
    els.btnCamera.disabled = true;
    els.btnCameraLabel.textContent = 'STARTING...';
    els.webcamWrapper.classList.remove('hidden');
    await tracker.start();
    cameraEnabled = true;
    els.btnCamera.classList.add('active');
    els.btnCameraLabel.textContent = 'GESTURE ON';
    els.webcamBadge.textContent = 'READY';
    showToast('手势识别已开启！试试 ✊ 握拳 / 🖐️ 张开 / 🤏 捏合');
  } catch (err) {
    console.error(err);
    els.webcamWrapper.classList.add('hidden');
    els.btnCamera.classList.remove('active');
    els.btnCameraLabel.textContent = 'ENABLE GESTURE';
    showToast(`无法开启摄像头：${err.message || '请检查权限'}`, 4000);
  } finally {
    els.btnCamera.disabled = false;
  }
}

// Photo Upload & Drag-and-Drop
async function handleUploadedFiles(fileList) {
  const imageFiles = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (!imageFiles.length) return;

  showToast(`正在加载 ${imageFiles.length} 张照片...`);
  try {
    const loaded = await Promise.all(
      imageFiles.map((file, idx) => loadImageFileAsTexture(file, customPhotos.length + idx))
    );
    customPhotos = [...customPhotos, ...loaded];
    scene.setPhotos(customPhotos);
    updatePhotoCounter();
    showToast(`已成功添加 ${loaded.length} 张照片到圣诞树 ✨`);
  } catch (err) {
    console.error(err);
    showToast('部分图片加载失败，请重试');
  }
}

els.photoInput.addEventListener('change', (e) => {
  handleUploadedFiles(e.target.files);
  e.target.value = '';
});

window.addEventListener('dragover', (e) => {
  e.preventDefault();
  els.dropOverlay.classList.remove('hidden');
});

window.addEventListener('dragleave', (e) => {
  if (e.relatedTarget === null) {
    els.dropOverlay.classList.add('hidden');
  }
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  els.dropOverlay.classList.add('hidden');
  handleUploadedFiles(e.dataTransfer?.files);
});

// UI Button Handlers
els.btnCamera.addEventListener('click', toggleCamera);

els.btnModeTree.addEventListener('click', () => setModeUI(MODES.TREE));
els.btnModeScatter.addEventListener('click', () => setModeUI(MODES.SCATTER));
els.btnModeFocus.addEventListener('click', () => setModeUI(MODES.FOCUS));

els.btnPrevPhoto.addEventListener('click', () => {
  scene.prevPhoto();
  updatePhotoCounter();
});

els.btnNextPhoto.addEventListener('click', () => {
  scene.nextPhoto();
  updatePhotoCounter();
});

els.btnReset.addEventListener('click', () => {
  scene.resetView();
  if (customPhotos.length > 0) {
    customPhotos = [];
    scene.setPhotos(samplePhotos);
    showToast('已重置视角与默认示例照片');
  } else {
    showToast('已重置视角');
  }
  setModeUI(MODES.TREE);
});

function toggleUIHidden() {
  const hidden = els.uiLayer.classList.toggle('ui-hidden');
  els.btnShowUi.classList.toggle('hidden', !hidden);
}

els.btnHideUi.addEventListener('click', toggleUIHidden);
els.btnShowUi.addEventListener('click', toggleUIHidden);

// Music controls
els.btnMusic.addEventListener('click', () => {
  const playing = music.toggle();
  els.btnMusic.classList.toggle('playing', playing);
  showToast(playing ? `♪ 正在播放: ${music.getCurrentName()}` : '音乐已暂停', 1800);
});

els.btnMelody.addEventListener('click', () => {
  const name = music.switchMelody();
  els.melodyName.textContent = name;
  if (!music.isPlaying) {
    music.play();
    els.btnMusic.classList.add('playing');
  }
  showToast(`♪ 已切换曲目: ${name}`, 2000);
});

// Pointer / Mouse Orbit + Click-to-Focus Photo
let isDragging = false;
let dragMoved = 0;
let lastPointer = { x: 0, y: 0 };

const domEl = els.canvasContainer;

domEl.addEventListener('pointerdown', (e) => {
  isDragging = true;
  dragMoved = 0;
  lastPointer = { x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  lastPointer = { x: e.clientX, y: e.clientY };
  scene.addDragRotation(dx, dy);
});

window.addEventListener('pointerup', (e) => {
  if (!isDragging) return;
  isDragging = false;
  if (dragMoved < 6 && e.target.tagName === 'CANVAS') {
    const picked = scene.pickPhotoAtClientPos(e.clientX, e.clientY);
    if (picked >= 0) {
      setModeUI(MODES.FOCUS);
    } else if (scene.mode === MODES.FOCUS) {
      setModeUI(MODES.SCATTER);
    }
  }
});

domEl.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    scene.addZoom(e.deltaY);
  },
  { passive: false }
);

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.key === '1') setModeUI(MODES.TREE);
  else if (e.key === '2') setModeUI(MODES.SCATTER);
  else if (e.key === '3') setModeUI(MODES.FOCUS);
  else if (e.key === 'ArrowRight' && scene.mode === MODES.FOCUS) {
    scene.nextPhoto();
    updatePhotoCounter();
  } else if (e.key === 'ArrowLeft' && scene.mode === MODES.FOCUS) {
    scene.prevPhoto();
    updatePhotoCounter();
  } else if (e.key.toLowerCase() === 'h') {
    toggleUIHidden();
  } else if (e.key === ' ') {
    e.preventDefault();
    els.btnMusic.click();
  }
});

// Initialize counter
updatePhotoCounter();
