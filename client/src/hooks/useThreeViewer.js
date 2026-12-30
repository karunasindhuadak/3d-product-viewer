import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  applyMaterialOverrides,
  cacheOriginalMaterials,
  centerAndScaleModel,
  disposeObject3D,
  toggleModelWireframe,
} from "../lib/threeHelpers.js";

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(2.8, 1.85, 3.6);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);
const MODEL_TARGET_SIZE = 2.4;
const CLICK_DRAG_THRESHOLD_PX = 5;

const roundCoord = (value) => Math.round(value * 1000) / 1000;

export function useThreeViewer(
  containerRef,
  {
    initialModelUrl = "/models/sample-product.glb",
    initialBackgroundColor = "#0f172a",
    initialWireframe = false,
    initialEnvironmentMode = "minimal",
    initialMaterialOptions = null,
    onHotspotPlace,
  } = {},
) {
  const [isLoading, setIsLoading] = useState(Boolean(initialModelUrl));
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const rendererRef = useRef(null);
  const loaderRef = useRef(null);
  const lightsRef = useRef(null);
  const studioEnvRTRef = useRef(null);
  const currentModelRef = useRef(null);
  const originalMaterialsRef = useRef(new Map());

  const defaultCameraPosRef = useRef(DEFAULT_CAMERA_POSITION.clone());
  const defaultTargetRef = useRef(DEFAULT_CAMERA_TARGET.clone());
  const viewportSizeRef = useRef({ width: 1, height: 1 });

  const backgroundColorRef = useRef(initialBackgroundColor);
  const wireframeRef = useRef(initialWireframe);
  const environmentModeRef = useRef(initialEnvironmentMode);
  const materialOptionsRef = useRef(initialMaterialOptions);

  const hotspotsRef = useRef([]);
  const showHotspotsRef = useRef(true);
  const isAddingHotspotRef = useRef(false);
  const hotspotElementsRef = useRef(new Map());
  const onHotspotPlaceRef = useRef(onHotspotPlace);

  const loadRequestIdRef = useRef(0);
  const isDisposedRef = useRef(false);

  useEffect(() => {
    onHotspotPlaceRef.current = onHotspotPlace;
  }, [onHotspotPlace]);

  const resetCamera = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) {
      return;
    }

    camera.position.copy(defaultCameraPosRef.current);
    controls.target.copy(defaultTargetRef.current);

    const prevDamping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = prevDamping;
  }, []);

  const setBackgroundColor = useCallback((hex) => {
    if (typeof hex !== "string" || !hex.trim()) {
      return;
    }
    try {
      const color = new THREE.Color(hex.trim());
      backgroundColorRef.current = hex.trim();
      if (sceneRef.current) {
        sceneRef.current.background = color;
      }
    } catch {
      // Ignore invalid color strings
    }
  }, []);

  const setWireframe = useCallback((enabled) => {
    const next = Boolean(enabled);
    wireframeRef.current = next;
    if (currentModelRef.current) {
      toggleModelWireframe(currentModelRef.current, next);
    }
  }, []);

  const setMaterialOptions = useCallback((options) => {
    materialOptionsRef.current = options || null;
    if (currentModelRef.current && originalMaterialsRef.current.size > 0) {
      applyMaterialOverrides(
        currentModelRef.current,
        materialOptionsRef.current,
        originalMaterialsRef.current,
      );
    }
  }, []);

  const setEnvironmentMode = useCallback((mode) => {
    const nextMode = mode === "studio" ? "studio" : "minimal";
    environmentModeRef.current = nextMode;

    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    if (!scene || !renderer || !lights) {
      return;
    }

    if (nextMode === "studio") {
      if (!studioEnvRTRef.current) {
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        pmremGenerator.compileEquirectangularShader();
        const roomEnv = new RoomEnvironment();
        studioEnvRTRef.current = pmremGenerator.fromScene(roomEnv, 0.04);
        roomEnv.dispose();
        pmremGenerator.dispose();
      }
      scene.environment = studioEnvRTRef.current.texture;
      scene.environmentIntensity = 0.9;
      lights.ambientLight.intensity = 0.25;
      lights.keyLight.intensity = 1.8;
      lights.fillLight.intensity = 0.35;
      renderer.toneMappingExposure = 1.05;
    } else {
      scene.environment = null;
      lights.ambientLight.intensity = 0.65;
      lights.keyLight.intensity = 2.2;
      lights.fillLight.intensity = 0.85;
      renderer.toneMappingExposure = 1.0;
    }
  }, []);

  const setHotspots = useCallback((list) => {
    hotspotsRef.current = Array.isArray(list) ? list : [];
  }, []);

  const setShowHotspots = useCallback((visible) => {
    showHotspotsRef.current = Boolean(visible);
  }, []);

  const setHotspotPlacementMode = useCallback((enabled) => {
    const next = Boolean(enabled);
    isAddingHotspotRef.current = next;
    if (rendererRef.current?.domElement) {
      rendererRef.current.domElement.style.cursor = next ? "crosshair" : "";
    }
  }, []);

  const registerHotspotElement = useCallback((id, element) => {
    if (!id) return;
    if (element) {
      hotspotElementsRef.current.set(id, element);
    } else {
      hotspotElementsRef.current.delete(id);
    }
  }, []);

  const loadModel = useCallback(
    (url) => {
      const loader = loaderRef.current;
      const scene = sceneRef.current;
      if (!loader || !scene || isDisposedRef.current) {
        return;
      }

      if (typeof url !== "string" || !url.trim()) {
        setIsLoading(false);
        setProgress(null);
        setError("No valid 3D model URL was provided.");
        return;
      }

      const requestId = ++loadRequestIdRef.current;
      setIsLoading(true);
      setProgress(0);
      setError(null);

      loader.load(
        url,
        (gltf) => {
          const loadedModel = gltf?.scene;
          if (!loadedModel) {
            if (
              requestId === loadRequestIdRef.current &&
              !isDisposedRef.current
            ) {
              setIsLoading(false);
              setProgress(null);
              setError("Loaded file did not contain a valid 3D scene.");
            }
            return;
          }

          if (requestId !== loadRequestIdRef.current || isDisposedRef.current) {
            disposeObject3D(loadedModel);
            return;
          }

          if (currentModelRef.current) {
            scene.remove(currentModelRef.current);
            disposeObject3D(currentModelRef.current);
            currentModelRef.current = null;
          }
          originalMaterialsRef.current.clear();

          const bounds = centerAndScaleModel(loadedModel, MODEL_TARGET_SIZE);
          originalMaterialsRef.current = cacheOriginalMaterials(loadedModel);
          applyMaterialOverrides(
            loadedModel,
            materialOptionsRef.current,
            originalMaterialsRef.current,
          );
          toggleModelWireframe(loadedModel, wireframeRef.current);

          scene.add(loadedModel);
          currentModelRef.current = loadedModel;

          if (bounds) {
            const maxDim = Math.max(bounds.size.x, bounds.size.y, bounds.size.z);
            const distance = Math.max(maxDim * 1.9, 3.2);
            defaultCameraPosRef.current.set(
              distance * 0.62,
              distance * 0.42,
              distance * 0.82,
            );
            defaultTargetRef.current.set(0, 0, 0);
            resetCamera();
          }

          setProgress(100);
          setIsLoading(false);
          setError(null);
        },
        (event) => {
          if (requestId !== loadRequestIdRef.current || isDisposedRef.current) {
            return;
          }
          if (event.lengthComputable && event.total > 0) {
            setProgress(
              Math.min(100, Math.round((event.loaded / event.total) * 100)),
            );
          } else {
            setProgress(null);
          }
        },
        (err) => {
          if (requestId !== loadRequestIdRef.current || isDisposedRef.current) {
            return;
          }
          console.error("Failed to load 3D model:", err);
          setIsLoading(false);
          setProgress(null);
          setError(
            "Could not load the 3D model. Verify the file is a valid .glb or .gltf asset.",
          );
        },
      );
    },
    [resetCamera],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    isDisposedRef.current = false;

    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    viewportSizeRef.current = { width, height };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundColorRef.current);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.copy(defaultCameraPosRef.current);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    if (isAddingHotspotRef.current) {
      canvas.style.cursor = "crosshair";
    }
    container.replaceChildren(canvas);
    rendererRef.current = renderer;

    const handleContextLost = (event) => {
      event.preventDefault();
      if (!isDisposedRef.current) {
        setIsLoading(false);
        setError("WebGL context was lost. Please reload the viewer.");
      }
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);

    // Raycast hotspot placement (ignore orbit drags > 5px)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = null;

    const handlePointerDown = (event) => {
      if (event.button !== 0) return;
      pointerDownPos = { x: event.clientX, y: event.clientY };
    };

    const handlePointerUp = (event) => {
      if (event.button !== 0 || !pointerDownPos) return;
      const dx = event.clientX - pointerDownPos.x;
      const dy = event.clientY - pointerDownPos.y;
      pointerDownPos = null;

      if (!isAddingHotspotRef.current || !currentModelRef.current) return;
      if (Math.hypot(dx, dy) > CLICK_DRAG_THRESHOLD_PX) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(currentModelRef.current, true);
      const meshHit = hits.find((hit) => hit.object?.isMesh);

      if (meshHit) {
        onHotspotPlaceRef.current?.({
          x: roundCoord(meshHit.point.x),
          y: roundCoord(meshHit.point.y),
          z: roundCoord(meshHit.point.z),
        });
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointerup", handlePointerUp);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minDistance = 1.1;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.95;
    controls.target.copy(defaultTargetRef.current);
    controls.update();
    controlsRef.current = controls;

    // Minimal lighting rig: ambient + key directional + subtle fill
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc7d2fe, 0.85);
    fillLight.position.set(-4, 2.5, -3);
    scene.add(fillLight);

    lightsRef.current = { ambientLight, keyLight, fillLight };

    // Apply initial environment mode if Studio was set before mount
    if (environmentModeRef.current === "studio") {
      setEnvironmentMode("studio");
    }

    const loader = new GLTFLoader();
    loaderRef.current = loader;

    const resizeObserver = new ResizeObserver((entries) => {
      if (isDisposedRef.current) {
        return;
      }
      const entry = entries[0];
      const nextWidth = Math.floor(
        entry?.contentRect?.width ?? container.clientWidth,
      );
      const nextHeight = Math.floor(
        entry?.contentRect?.height ?? container.clientHeight,
      );
      if (nextWidth <= 0 || nextHeight <= 0) {
        return;
      }

      viewportSizeRef.current = { width: nextWidth, height: nextHeight };
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    });
    resizeObserver.observe(container);

    const projectedVec = new THREE.Vector3();
    const hotspotElements = hotspotElementsRef.current;
    let frameId = 0;

    const animate = () => {
      if (isDisposedRef.current) {
        return;
      }
      frameId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);

      // Project 3D hotspot anchors directly onto DOM elements (no React re-render per frame)
      const { width: vw, height: vh } = viewportSizeRef.current;
      const list = hotspotsRef.current;
      const show = showHotspotsRef.current;

      for (let i = 0; i < list.length; i += 1) {
        const hotspot = list[i];
        const el = hotspotElementsRef.current.get(hotspot.id);
        if (!el) continue;

        if (!show || !hotspot.position) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        projectedVec
          .set(hotspot.position.x, hotspot.position.y, hotspot.position.z)
          .project(camera);

        const isBehind = projectedVec.z < -1 || projectedVec.z > 1;
        const x = (projectedVec.x * 0.5 + 0.5) * vw;
        const y = (-projectedVec.y * 0.5 + 0.5) * vh;
        const isOutside = x < -40 || x > vw + 40 || y < -40 || y > vh + 40;

        if (isBehind || isOutside) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        } else {
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = "1";
          el.style.pointerEvents = "auto";
        }
      }
    };
    animate();

    return () => {
      isDisposedRef.current = true;
      loadRequestIdRef.current += 1;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointerup", handlePointerUp);
      controls.dispose();

      if (currentModelRef.current) {
        scene.remove(currentModelRef.current);
        disposeObject3D(currentModelRef.current);
        currentModelRef.current = null;
      }
      originalMaterialsRef.current.clear();

      if (studioEnvRTRef.current) {
        studioEnvRTRef.current.dispose();
        studioEnvRTRef.current = null;
      }

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }

      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      rendererRef.current = null;
      loaderRef.current = null;
      lightsRef.current = null;
      hotspotElements.clear();
    };
  }, [containerRef, setEnvironmentMode]);

  return {
    isLoading,
    progress,
    error,
    resetCamera,
    setBackgroundColor,
    setWireframe,
    setMaterialOptions,
    setEnvironmentMode,
    setHotspots,
    setShowHotspots,
    setHotspotPlacementMode,
    registerHotspotElement,
    loadModel,
  };
}
