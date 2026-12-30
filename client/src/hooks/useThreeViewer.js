import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  centerAndScaleModel,
  disposeObject3D,
  toggleModelWireframe,
} from "../lib/threeHelpers.js";

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(2.8, 1.85, 3.6);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);
const MODEL_TARGET_SIZE = 2.4;

export function useThreeViewer(
  containerRef,
  {
    initialModelUrl = "/models/sample-product.glb",
    initialBackgroundColor = "#0f172a",
    initialWireframe = false,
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
  const currentModelRef = useRef(null);

  const defaultCameraPosRef = useRef(DEFAULT_CAMERA_POSITION.clone());
  const defaultTargetRef = useRef(DEFAULT_CAMERA_TARGET.clone());
  const backgroundColorRef = useRef(initialBackgroundColor);
  const wireframeRef = useRef(initialWireframe);
  const loadRequestIdRef = useRef(0);
  const isDisposedRef = useRef(false);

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

          const bounds = centerAndScaleModel(loadedModel, MODEL_TARGET_SIZE);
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

      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    const animate = () => {
      if (isDisposedRef.current) {
        return;
      }
      frameId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      isDisposedRef.current = true;
      loadRequestIdRef.current += 1;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      controls.dispose();

      if (currentModelRef.current) {
        scene.remove(currentModelRef.current);
        disposeObject3D(currentModelRef.current);
        currentModelRef.current = null;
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
    };
  }, [containerRef]);

  return {
    isLoading,
    progress,
    error,
    resetCamera,
    setBackgroundColor,
    setWireframe,
    loadModel,
  };
}
