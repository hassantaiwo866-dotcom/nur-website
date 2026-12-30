const vertexShader = `
  varying vec3 vPosition;
  varying vec3 vNormal;

  void main() {
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;
  uniform float uTime;

  varying vec3 vPosition;
  varying vec3 vNormal;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;

    for (int i = 0; i < 5; i++) {
      value += noise3(p) * amplitude;
      p *= 2.03;
      amplitude *= 0.5;
    }

    return value;
  }

  void main() {
    vec3 direction = normalize(vPosition);
    vec3 normal = normalize(vNormal);

    float terrain = fbm(direction * 5.5 + vec3(1.7, 0.8, 2.1));
    float detail = fbm(direction * 15.0);

    float land = smoothstep(0.47, 0.57, terrain + detail * 0.12);
    float ridges = smoothstep(0.48, 0.78, detail);

    vec3 deepOcean = vec3(0.008, 0.055, 0.038);
    vec3 ocean = vec3(0.018, 0.19, 0.105);
    vec3 landColor = vec3(0.12, 0.43, 0.25);
    vec3 highlightColor = vec3(0.34, 0.72, 0.43);

    vec3 color = mix(deepOcean, ocean, smoothstep(-0.4, 0.8, direction.y));
    color = mix(color, landColor, land * 0.82);
    color = mix(color, highlightColor, land * ridges * 0.28);

    float longitude = sin(atan(direction.z, direction.x) * 24.0);
    float latitude = sin(asin(clamp(direction.y, -1.0, 1.0)) * 24.0);

    float grid = smoothstep(0.965, 0.995, abs(longitude))
               + smoothstep(0.975, 0.998, abs(latitude));

    color += vec3(0.035, 0.14, 0.075) * clamp(grid, 0.0, 1.0);

    // A travelling light crosses the stationary globe. The surface itself
    // never rotates; only the direction of illumination advances with uTime.
    float lightPhase = uTime * 0.32;
    float sweepX = sin(lightPhase) * 1.15;
    float sweepY = cos(lightPhase * 0.72) * 0.42;
    vec3 lightDirection = normalize(vec3(sweepX, 0.35 + sweepY, 0.72));

    float diffuse = max(dot(normal, lightDirection), 0.0);
    float fresnel = pow(1.0 - max(dot(normal, vec3(0.0, 0.0, 1.0)), 0.0), 2.2);

    color *= 0.40 + diffuse * 0.92;
    color += vec3(0.12, 0.55, 0.30) * fresnel * 0.95;

    // A narrower, brighter band gives the moving light a visible leading edge.
    float lightSweep = pow(max(dot(normal, lightDirection), 0.0), 10.0);
    vec3 atmosphereDirection = normalize(vec3(sin(lightPhase * 0.72) * 1.1, 0.2, 0.62));
    float movingAtmosphere = pow(max(dot(normal, atmosphereDirection), 0.0), 2.5);
    color += vec3(0.24, 0.78, 0.48) * lightSweep * 0.55;
    color += vec3(0.10, 0.48, 0.30) * fresnel * (0.30 + movingAtmosphere * 0.85) * 0.5;

    gl_FragColor = vec4(color, 1.0);
  }
`;

async function mountGlobe(host: HTMLElement) {
  if (
    host.dataset.globeMounted === "true" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("WebGLRenderingContext" in window)
  ) return;

  host.dataset.globeMounted = "true";

  let renderer: import("three").WebGLRenderer | undefined;
  let frame = 0;
  let inViewport = false;
  let pageVisible = !document.hidden;
  let elapsed = 0;
  let previousFrameTime = 0;
  let disposed = false;

  try {
    const {
      Scene,
      PerspectiveCamera,
      WebGLRenderer,
      Mesh,
      SphereGeometry,
      ShaderMaterial,
      LineBasicMaterial,
      Vector3,
      BufferGeometry,
      Line
    } = await import("three");

    if (disposed || !host.isConnected) return;

    const scene = new Scene();
    const camera = new PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.z = 5.1;

    renderer = new WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power"
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.className = "hero-globe-canvas";

    const globeMaterial = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 }
      },
      transparent: false
    });

    const globe = new Mesh(
      new SphereGeometry(1.48, 96, 72),
      globeMaterial
    );

    globe.rotation.z = -0.12;
    scene.add(globe);

    const orbitMaterial = new LineBasicMaterial({
      color: 0x65d9a0,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });

    const createOrbit = (radius: number, tilt: number) => {
      const points: import("three").Vector3[] = [];

      for (let i = 0; i <= 160; i++) {
        const angle = (i / 160) * Math.PI * 2;

        const point = new Vector3(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius * 0.34,
          0
        );

        point.applyAxisAngle(new Vector3(1, 0, 0), tilt);
        points.push(point);
      }

      const geometry = new BufferGeometry().setFromPoints(points);
      const orbit = new Line(geometry, orbitMaterial);
      orbit.rotation.set(0.28, 0.12, -0.25);
      scene.add(orbit);

      return orbit;
    };

    const orbitOne = createOrbit(1.95, 0.55);
    const orbitTwo = createOrbit(2.12, -0.72);

    host.appendChild(renderer.domElement);

    const resize = () => {
      if (!renderer) return;

      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);

      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const render = (timestamp: number) => {
      frame = 0;

      if (disposed || !renderer || !inViewport || !pageVisible) return;

      const deltaSeconds = previousFrameTime === 0
        ? 0
        : Math.min((timestamp - previousFrameTime) / 1000, 0.05);

      previousFrameTime = timestamp;
      elapsed += deltaSeconds;
      globe.rotation.y += deltaSeconds * 0.018;
      globeMaterial.uniforms.uTime.value = elapsed;
      orbitOne.rotation.y += deltaSeconds * 0.12;
      orbitTwo.rotation.y -= deltaSeconds * 0.09;

      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };

    const syncRendering = () => {
      if (disposed) return;

      if (inViewport && pageVisible && frame === 0) {
        frame = requestAnimationFrame(render);
      } else if ((!inViewport || !pageVisible) && frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting;
      syncRendering();
    });

    visibilityObserver.observe(host);

    const handleVisibility = () => {
      pageVisible = !document.hidden;
      syncRendering();
    };

    document.addEventListener("visibilitychange", handleVisibility);

    host.dataset.globeReady = "true";
    renderer.render(scene, camera);
    const fallback = host.querySelector<HTMLImageElement>(".hero-globe-fallback");
    if (fallback) fallback.style.opacity = "0";
    syncRendering();

    host.addEventListener("hero-globe-destroy", () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);

      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof Line) {
          object.geometry.dispose();

          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material.dispose();
        }
      });

      renderer?.dispose();
      renderer?.domElement.remove();
    }, { once: true });

  } catch (error) {
    disposed = true;
    host.dataset.globeMounted = "false";
    delete host.dataset.globeReady;
    renderer?.domElement.remove();
    const fallback = host.querySelector<HTMLImageElement>(".hero-globe-fallback");
    if (fallback) fallback.style.opacity = "1";
    renderer?.dispose();

    console.warn("Nūr hero globe unavailable; using static fallback.", error);
  }
}

export function initialiseHeroGlobe() {
  const host = document.querySelector<HTMLElement>("[data-hero-globe]");

  if (!host) return;

  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) return;

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      void mountGlobe(host);
    }
  }, { rootMargin: "160px" });

  observer.observe(host);
}