// Vue 3D réaliste d'un article : modèle 3D (GLB généré avec Higgsfield) + design du client appliqué en direct.
// three.js est chargé à la demande (seulement quand le client ouvre la vue 3D).
(function () {
  "use strict";
  const CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0";
  let libs = null;
  function charger() {
    if (!libs) libs = Promise.all([import(CDN + "/+esm"), import(CDN + "/examples/jsm/loaders/GLTFLoader.js/+esm")])
      .then(([THREE, G]) => ({ THREE, GLTFLoader: G.GLTFLoader }));
    return libs;
  }
  const modeles = {};

  // opts : { modele: url GLB, type: "textile" | "mug", faces: { front: url, back: url }, couleur: "#hex",
  //          boite: { front: [x0, x1, y0, y1], back: [...] } (coordonnées normalisées du modèle),
  //          cyl: { arc, y0, y1 } (mug), rotation: angle initial }
  async function ouvrir(conteneur, opts) {
    const { THREE, GLTFLoader } = await charger();
    const largeur = Math.min(340, conteneur.clientWidth || 320), hauteur = Math.round(largeur * 1.08);
    const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.capture });
    rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rendu.setSize(largeur, hauteur);
    rendu.outputColorSpace = THREE.SRGBColorSpace;
    rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.15;
    const cv = rendu.domElement; cv.style.touchAction = "none"; cv.style.cursor = "grab";
    conteneur.appendChild(cv);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, largeur / hauteur, 0.1, 50);
    camera.position.set(0, opts.type === "mug" ? 1.05 : 0.15, opts.type === "mug" ? 4.9 : 4.6); camera.lookAt(0, -0.05, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 1.35));
    const cle = new THREE.DirectionalLight(0xffffff, 1.6); cle.position.set(2.2, 3, 3.5); scene.add(cle);
    const contre = new THREE.DirectionalLight(0xffffff, 0.55); contre.position.set(-3, 1.5, -2.5); scene.add(contre);

    // Modèle (mis en cache entre deux ouvertures)
    if (!modeles[opts.modele]) modeles[opts.modele] = new Promise((ok, ko) => new GLTFLoader().load(opts.modele, g => ok(g.scene), undefined, ko));
    const source = await modeles[opts.modele];
    const racine0 = source.clone(true), racine = new THREE.Group(); racine.add(racine0);
    if (opts.orient) racine0.rotation.set(...opts.orient); // modèle couché (ex. coque) : on le redresse face à la caméra
    racine.updateMatrixWorld(true);
    // Normalisation : centré, hauteur 2
    const b = new THREE.Box3().setFromObject(racine), taille = new THREE.Vector3(), centre = new THREE.Vector3();
    b.getSize(taille); b.getCenter(centre);
    const k = 2 / Math.max(taille.x, taille.y, taille.z);
    racine.position.sub(centre.multiplyScalar(k)); racine.scale.setScalar(k);
    const pivot = new THREE.Group(); pivot.add(racine); scene.add(pivot);
    scene.updateMatrixWorld(true);

    // Textures des faces
    const tl = new THREE.TextureLoader();
    const tex = src => new Promise(ok => { if (!src) return ok(null); tl.load(src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)); });
    const [tF, tB] = await Promise.all([tex(opts.faces && opts.faces.front), tex(opts.faces && opts.faces.back)]);
    const vide = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); vide.needsUpdate = true;
    const teinte = new THREE.Color(opts.couleur || "#ffffff");
    const bn = new THREE.Box3().setFromObject(racine);
    // Cadrage automatique : l'objet remplit la vue, quelle que soit sa forme (casquette large, coque fine…)
    if (opts.type !== "mug") {
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), h = bn.max.y - bn.min.y, l = Math.max(bn.max.x - bn.min.x, bn.max.z - bn.min.z);
      const d = Math.max(h / 2 / t, l / 2 / t / camera.aspect) * 1.18 + (bn.max.z - bn.min.z) / 2;
      camera.position.set(0, 0.12 * h / 2, d); camera.lookAt(0, 0, 0);
    }
    // Zone d'impression sur le modèle : la photo du produit (cadre) et le modèle 3D ont la même silhouette,
    // on convertit donc la zone de l'éditeur (coordonnées 500 × 560) en coordonnées du modèle.
    const versModele = (cadre, z, dos) => {
      const [c0, r0, c1, r1] = cadre, xa = dos ? -bn.max.x : bn.min.x, xb = dos ? -bn.min.x : bn.max.x;
      const X = ex => xa + (ex - c0) / (c1 - c0) * (xb - xa), Y = ey => bn.max.y - (ey - r0) / (r1 - r0) * (bn.max.y - bn.min.y);
      return [X(z.x), X(z.x + z.w), Y(z.y + z.h), Y(z.y)];
    };
    const auto = v => opts.cadres && opts.cadres[v] && opts.zones && opts.zones[v] ? versModele(opts.cadres[v], opts.zones[v], v === "back") : null;
    const bf = (opts.boite && opts.boite.front) || auto("front") || [-0.3, 0.3, -0.4, 0.4], bb = (opts.boite && opts.boite.back) || auto("back") || bf;
    const cyl = opts.cyl || { arc: 1.6, y0: -0.6, y1: 0.6 };
    // Mug : l'axe du corps n'est pas au centre de la boîte (l'anse la décale) ; rayon = demi-profondeur
    const rayon = (bn.max.z - bn.min.z) / 2;
    const axe = new THREE.Vector2(opts.anse === "gauche" ? bn.max.x - rayon : bn.min.x + rayon, (bn.max.z + bn.min.z) / 2);

    racine.traverse(o => {
      if (!o.isMesh) return;
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); // certains modèles n'ont pas de normales
      const m = o.material = o.material.clone();
      // Luminance moyenne de la texture du modèle : sert de référence pour garder les plis sans assombrir le tissu
      let lumRef = 0.86;
      try {
        const im = m.map && m.map.image;
        if (im) {
          const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"); g.drawImage(im, 0, 0, 32, 32);
          const px = g.getImageData(0, 0, 32, 32).data; let t = 0, n = 0;
          for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) continue; const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255; t += Math.pow(l, 2.2); n++; }
          if (n) lumRef = Math.max(0.05, t / n * 1.08);
        }
      } catch (e) { /* texture non lisible : valeur par défaut */ }
      m.metalness = 0; // glTF met « métal » par défaut quand le modèle ne précise rien : le tissu paraîtrait gris
      if (opts.type === "mug") m.roughness = 0.28; else m.roughness = Math.max(m.roughness ?? 1, 0.85); // céramique brillante / tissu mat
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, {
          uFront: { value: tF || vide }, uBack: { value: tB || vide }, uTeinte: { value: teinte },
          uBoxF: { value: new THREE.Vector4(...bf) }, uBoxB: { value: new THREE.Vector4(...bb) },
          uMug: { value: opts.type === "mug" ? 1 : 0 }, uCyl: { value: new THREE.Vector3(cyl.arc, cyl.y0, cyl.y1) }, uAxe: { value: axe }, uRayon: { value: rayon },
          uNorm: { value: o.matrixWorld.clone() }, uLumRef: { value: lumRef }, // repère normalisé du modèle (pivot encore à l'identité)
        });
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform mat4 uNorm; varying vec3 vP; varying vec3 vN;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = (uNorm * vec4(position, 1.0)).xyz; vN = normalize(mat3(uNorm) * normal);");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>
            uniform float uLumRef; uniform sampler2D uFront; uniform sampler2D uBack; uniform vec3 uTeinte; uniform vec4 uBoxF; uniform vec4 uBoxB;
            uniform float uMug; uniform vec3 uCyl; uniform vec2 uAxe; uniform float uRayon; varying vec3 vP; varying vec3 vN;
            vec4 motif(sampler2D t, vec4 bx, float x, float y) {
              vec2 uv = vec2((x - bx.x) / (bx.y - bx.x), (y - bx.z) / (bx.w - bx.z));
              if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
              return texture2D(t, uv);
            }`)
          .replace("#include <map_fragment>", `#include <map_fragment>
            float lumTissu = clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)) / uLumRef, 0.0, 1.2);
            diffuseColor.rgb = mix(diffuseColor.rgb, uTeinte * lumTissu, 0.92);
            vec4 d = vec4(0.0);
            if (uMug > 0.5) {
              vec2 q = vP.xz - uAxe; float r = length(q);
              if (dot(normalize(vN.xz + 1e-5), normalize(q + 1e-5)) > 0.4 && r > uRayon * 0.85 && r < uRayon * 1.08) {
                float ang = atan(q.x, q.y);
                vec2 uv = vec2(ang / uCyl.x + 0.5, (vP.y - uCyl.y) / (uCyl.z - uCyl.y));
                if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) d = texture2D(uFront, uv);
              }
            } else if (vN.z > 0.1) { d = motif(uFront, uBoxF, vP.x, vP.y); d.a *= smoothstep(0.1, 0.45, vN.z); }
            else if (vN.z < -0.1) { d = motif(uBack, uBoxB, -vP.x, vP.y); d.a *= smoothstep(0.1, 0.45, -vN.z); }
            diffuseColor.rgb = mix(diffuseColor.rgb, d.rgb * mix(1.0, lumTissu, 0.85), d.a);`);
      };
      m.needsUpdate = true;
    });

    // Ombre au sol
    const ombre = document.createElement("canvas"); ombre.width = ombre.height = 128;
    const og = ombre.getContext("2d"), gr = og.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,.32)"); gr.addColorStop(1, "rgba(0,0,0,0)"); og.fillStyle = gr; og.fillRect(0, 0, 128, 128);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ombre), transparent: true, depthWrite: false }));
    sol.rotation.x = -Math.PI / 2; sol.position.y = bn.min.y - 0.02; sol.scale.set((bn.max.x - bn.min.x) * 1.1, (bn.max.z - bn.min.z) * 1.6, 1); scene.add(sol);

    // Rotation au doigt + balancement automatique au départ
    let rot = opts.rotation || 0, glisse = false, x0 = 0, vit = 0, touche = false, fini = false; const t0 = performance.now();
    cv.addEventListener("pointerdown", e => { glisse = true; touche = true; x0 = e.clientX; vit = 0; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
    cv.addEventListener("pointermove", e => { if (!glisse) return; const d = (e.clientX - x0) * 0.012; x0 = e.clientX; rot += d; vit = d; });
    const lacher = () => { glisse = false; cv.style.cursor = "grab"; };
    cv.addEventListener("pointerup", lacher); cv.addEventListener("pointercancel", lacher);
    function boucle() {
      if (fini || !cv.isConnected) { rendu.dispose(); return; }
      if (!touche) rot = (opts.rotation || 0) + 0.55 * Math.sin((performance.now() - t0) / 1500);
      else if (!glisse) { rot += vit; vit *= 0.94; }
      pivot.rotation.y = rot;
      rendu.render(scene, camera);
      requestAnimationFrame(boucle);
    }
    boucle();
    return { arreter() { fini = true; }, rendu, scene, camera, pivot, definir(a) { touche = true; rot = a; vit = 0; } };
  }
  window.SamaVue3D = { ouvrir, charger };
})();
