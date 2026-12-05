// Sola AI · Văn phòng AI 3D (giai đoạn B)
// Dựng hoàn toàn bằng code, không dùng mô hình hay ảnh có sẵn.
// Máy không chạy được 3D, máy yếu (chỉ vẽ bằng bộ xử lý), hoặc tải thư viện lỗi thì giữ nguyên bản 12 thẻ trong #van-phong.
const LIB = "https://cdn.jsdelivr.net/npm/three@0.170.0";
const office = document.getElementById("van-phong");
const stage = document.getElementById("o3d");
const gl = office && stage && "IntersectionObserver" in window &&
  document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });

if (gl) {
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  // đổi sang khung văn phòng ngay từ đầu (ảnh chờ tĩnh), để lúc 3D tải xong trang không bị nhảy
  stage.hidden = false;
  office.classList.add("is-3d");
  stage.classList.add("is-loading");
  const back = (err) => {
    stage.hidden = true;
    office.classList.remove("is-3d");
    console.warn("Văn phòng 3D không chạy, giữ bản thẻ:", err);
  };
  // chỉ tải khi khách cuộn gần tới, không làm chậm Hero
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    start().catch(back);
  }, { rootMargin: "900px 0px" });
  io.observe(office);
}

// 12 nhân sự AI theo 5 phòng (NOTES §5d mục 6).
// Trạng thái: 6 dòng lấy nguyên từ màn hình Đội Sola AI; 6 dòng còn lại rút gọn từ lời đã duyệt của
// AI Livestream, Zalo Agent OS và phần khép. "Việc" lấy từ ROLES trong main.js (lời 12 thẻ đã duyệt).
const TEAM = [
  { name: "Nhân viên thiết kế", status: "Đang tạo 4 mẫu sale 12.12", color: 0x3d95ff, kind: "design", room: 0, x: -5, z: -3.4, href: "#khoi-1", go: "AI Thiết kế" },
  { name: "Editor video", status: "Đang dựng video 30 giây", color: 0x1ed6c4, kind: "video", room: 0, x: -7.5, z: -3.4, href: "#khoi-2", go: "AI Dựng video" },
  { name: "Nhân viên content & SEO", status: "Đang xếp lịch đăng tuần", color: 0x7d7cff, kind: "content", room: 0, x: -10, z: -3.4, href: "#khoi-3", go: "AI Content & SEO" },
  { name: "Host livestream", status: "Đang live, trả lời bình luận", color: 0xff7d5c, kind: "live", room: 1, x: 6.2, z: -3.3, stand: true, href: "#khoi-6", go: "AI Livestream" },
  { name: "Nhân viên quảng cáo", status: "Đề xuất tắt 1 nhóm lỗ", wait: true, color: 0xf5b942, kind: "ads", room: 1, x: 10, z: -3.4, href: "#khoi-7", go: "AI Quảng cáo" },
  { name: "CSKH", status: "Vừa chốt 1 đơn trên Shopee", color: 0x3fcf9a, kind: "chat", room: 2, x: -10.6, z: 5.9, href: "#khoi-4", go: "AI Tư vấn & chốt đơn" },
  { name: "Chuyên viên vận hành sàn", status: "Chờ bạn duyệt khuyến mãi", wait: true, color: 0x4cc3ff, kind: "store", room: 2, x: -8.6, z: 5.9, href: "#khoi-5", go: "AI Vận hành đa sàn" },
  { name: "Account", status: "Đang nhắc khách trước giờ hẹn", color: 0x3d95ff, kind: "account", room: 2, x: -6.6, z: 5.9, href: "#khoi-8", go: "Zalo Agent OS" },
  { name: "Chuyên viên tư vấn", status: "Đang trả lời theo tài liệu", color: 0x8f7cff, kind: "consult", room: 2, x: -4.6, z: 5.9, href: "#khoi-8", go: "Zalo Agent OS" },
  { name: "Admin", status: "Đang cập nhật tiến độ sáng nay", color: 0x5b6cff, kind: "admin", room: 3, x: 4.2, z: 5.9, href: "#khoi-8", go: "Zalo Agent OS" },
  { name: "QA/QC", status: "Đang theo dõi lỗi đến khi xử lý xong", color: 0x1ed6c4, kind: "qa", room: 3, x: 6.3, z: 5.9, href: "#khoi-8", go: "Zalo Agent OS" },
  { name: "Trợ lý giám đốc", status: "Đang soạn bản tóm tắt sáng nay", color: 0x2f8cff, kind: "boss", room: 4, x: 11.1, z: 5.2, stand: true, turn: 0.55, href: "#lam-viec", go: "bản tóm tắt mỗi sáng" },
];
const BRAIN = { name: "Bộ não doanh nghiệp", where: "Giữa văn phòng", job: "Cả đội dùng chung một bộ não của doanh nghiệp bạn", go: "bộ não doanh nghiệp" };

// Mặt bằng (đơn vị mét): 5 phòng quanh khu giữa, bộ não ở tâm (0, 0).
const ROOMS = [
  { name: "Phòng nội dung", short: "Nội dung", x0: -12, x1: -3, z0: -8, z1: -1.5 },
  { name: "Phòng kênh bán & quảng cáo", short: "Kênh bán & quảng cáo", x0: 3, x1: 12, z0: -8, z1: -1.5 },
  { name: "Phòng bán hàng & CSKH", short: "Bán hàng & CSKH", x0: -12, x1: -3, z0: 1.5, z1: 8 },
  { name: "Phòng vận hành", short: "Vận hành", x0: 3, x1: 7.4, z0: 1.5, z1: 8 },
  { name: "Phòng giám đốc", short: "Giám đốc", x0: 7.4, x1: 12, z0: 1.5, z1: 8 },
];
// vách kính trong: [điểm đầu, điểm cuối, tâm cửa]
const WALLS = [
  [[-3, -8], [-3, -1.5], -4.75], [[-12, -1.5], [-3, -1.5]],
  [[3, -8], [3, -1.5], -4.75], [[3, -1.5], [12, -1.5]],
  [[-3, 1.5], [-3, 8], 4.75], [[-12, 1.5], [-3, 1.5]],
  [[3, 1.5], [3, 8], 4.75], [[3, 1.5], [12, 1.5], 9.7], [[7.4, 1.5], [7.4, 8]],
];
// tường gỗ sau lưng nhân sự (các bảng làm việc gắn lên, quay về phía người xem): [x0, x1, z]
const FEATURE = [[-11.7, -3.3, -1.95], [3.3, 11.7, -1.95], [-11.7, -3.3, 7.75], [3.3, 7.1, 7.75], [7.7, 11.7, 7.75]];
// đường sáng từ bộ não tới cửa từng phòng
const PATHS = [
  [[0, 0], [0, -4.75], [-3, -4.75]], [[0, 0], [0, -4.75], [3, -4.75]],
  [[0, 0], [0, 4.75], [-3, 4.75]], [[0, 0], [0, 4.75], [3, 4.75]],
  [[0, 0], [9.7, 0], [9.7, 1.5]],
];

async function start() {
  const [THREE, { RoundedBoxGeometry }, { mergeGeometries }] = await Promise.all([
    import(`${LIB}/+esm`),
    import(`${LIB}/examples/jsm/geometries/RoundedBoxGeometry.js/+esm`),
    import(`${LIB}/examples/jsm/utils/BufferGeometryUtils.js/+esm`),
  ]);
  if (document.fonts) await document.fonts.ready;

  const canvas = stage.querySelector("canvas");
  const small = matchMedia("(max-width: 760px)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // cảnh gần như đứng yên: tính bóng một lần

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 200);

  // ---------- vật liệu, hình khối dùng chung ----------
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const tex = (c, rx = 1, ry = 1) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    return t;
  };
  const glowMat = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
  const M = {
    base: std(0xf3f1ec, { roughness: 0.9 }),
    stone: std(0xeceae5, { roughness: 0.85 }),
    frame: std(0xf8f8f6, { roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, depthWrite: false }),
    oak: std(0xe7cfa6, { roughness: 0.6 }),
    walnut: std(0x9a6b45, { roughness: 0.5 }),
    white: std(0xf4f6fa, { roughness: 0.45 }),
    body: new THREE.MeshPhysicalMaterial({ color: 0xf1f4fa, roughness: 0.35, clearcoat: 0.6 }),
    dark: std(0x061436, { roughness: 0.3 }),
    ink: std(0x26303f, { roughness: 0.4 }),
    grey: std(0x8a94a6, { roughness: 0.5, metalness: 0.3 }),
    chair: std(0xdfe5ee, { roughness: 0.6 }),
    leather: std(0x2b3548, { roughness: 0.45 }),
    rug: std(0xc9d6e6, { roughness: 0.95 }),
    box: std(0xd8b48a, { roughness: 0.85 }),
    pot: std(0xf2efe9, { roughness: 0.8 }),
    soil: std(0x6b5440),
    stem: std(0x7a5b3a),
    leaf1: std(0x4f9d5d, { flatShading: true }),
    leaf2: std(0x6fb46a, { flatShading: true }),
    teal: glowMat(0x1ed6c4),
    light: new THREE.MeshBasicMaterial({ color: 0xfff6e8 }),
    white1: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    hidden: new THREE.MeshBasicMaterial({ visible: false }),
  };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
  const memo = {};
  const G = (key, make) => memo[key] || (memo[key] = make()); // dùng lại hình khối giống nhau

  function add(geo, mat, x, y, z, parent = scene, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ---------- ánh sáng ban ngày ----------
  scene.add(new THREE.HemisphereLight(0xeef6ff, 0xd8c7aa, 1.7));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sun.position.set(14, 26, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // ---------- sàn, tường ----------
  const wood = woodCanvas();
  add(RB(25.2, 0.6, 17.2, 0.2), M.base, 0, -0.3, 0, scene, false);
  add(B(24.6, 0.02, 16.6), M.stone, 0, 0.0, 0, scene, false);
  for (const r of ROOMS) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0;
    add(B(w - 0.1, 0.02, d - 0.1), std(0xffffff, { map: tex(wood, w / 4, d / 4), roughness: 0.55 }), (r.x0 + r.x1) / 2, 0.012, (r.z0 + r.z1) / 2, scene, false);
  }

  function wall([x0, z0], [x1, z1], door = null, { h = 2.1, base = 0.08, gap = 1.6 } = {}) {
    const alongX = z0 === z1;
    const s0 = alongX ? x0 : z0, s1 = alongX ? x1 : z1;
    const segs = door == null ? [[s0, s1]] : [[s0, door - gap / 2], [door + gap / 2, s1]];
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      const piece = (y, hh, d, mat, cast) =>
        add(alongX ? B(len, hh, d) : B(d, hh, len), mat, alongX ? mid : x0, y, alongX ? z0 : mid, scene, cast);
      piece(base / 2, base, 0.12, M.frame, true);
      const g = piece(base + (h - base) / 2, h - base - 0.04, 0.03, M.glass, false);
      g.receiveShadow = false;
      g.renderOrder = 2;
      piece(h, 0.05, 0.08, M.frame, true);
      const n = Math.max(1, Math.round(len / 2.2));
      for (let i = 0; i <= n; i++) {
        const p = a + (len * i) / n;
        add(G("post" + h, () => B(0.06, h, 0.06)), M.frame, alongX ? p : x0, h / 2, alongX ? z0 : p);
      }
    }
  }
  // tường ngoài: chân tường thấp, kính phía trên; cửa chính ở mặt gần người xem (bot CEO bước vào từ đây)
  const ext = { h: 1.7, base: 0.45 };
  wall([-12.3, -8.3], [12.3, -8.3], 0, { ...ext, gap: 2.6 });
  wall([-12.3, 8.3], [12.3, 8.3], null, ext);
  wall([-12.3, -8.3], [-12.3, 8.3], null, ext);
  wall([12.3, -8.3], [12.3, 8.3], null, ext);
  for (const [a, b, door] of WALLS) wall(a, b, door);

  // ---------- cây xanh ----------
  function plant(x, z, s = 1, tall = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
    add(G("pot", () => new THREE.CylinderGeometry(0.24, 0.18, 0.42, 20)), M.pot, 0, 0.21, 0, g);
    add(G("soil", () => new THREE.CylinderGeometry(0.21, 0.21, 0.02, 20)), M.soil, 0, 0.41, 0, g, false);
    const leaves = tall
      ? [[0, 1.5, 0, 0.36], [0.17, 1.15, 0.08, 0.3], [-0.16, 1.25, -0.06, 0.32], [0.06, 1.8, -0.05, 0.26], [-0.1, 0.9, 0.12, 0.24]]
      : [[0, 0.68, 0, 0.34], [0.2, 0.58, 0.1, 0.25], [-0.18, 0.6, -0.08, 0.27], [0.04, 0.86, -0.12, 0.22]];
    if (tall) add(G("stem", () => new THREE.CylinderGeometry(0.025, 0.03, 1.3, 8)), M.stem, 0, 1.0, 0, g);
    leaves.forEach(([lx, ly, lz, r], i) => {
      const m = add(G("leaf" + r, () => new THREE.IcosahedronGeometry(r, 1)), i % 2 ? M.leaf1 : M.leaf2, lx, ly, lz, g);
      m.scale.y = 0.85;
    });
  }
  plant(-2.3, -7.4, 1, true); plant(2.3, -7.4, 1, true);
  plant(-2.2, 7.3, 0.9); plant(2.2, 7.3, 0.9);
  plant(-11.3, -7.4, 0.9); plant(-4.2, -7.4, 0.8);
  plant(11.4, -7.5, 0.9, true); plant(3.7, -7.4, 0.8);
  plant(-11.4, 2.1, 0.85); plant(-3.7, 2.1, 0.8, true);
  plant(3.7, 2.1, 0.8); plant(11.5, 2.1, 0.9, true); plant(7.9, 2.1, 0.8);

  // ---------- bộ não doanh nghiệp ----------
  const brain = new THREE.Group();
  scene.add(brain);
  add(new THREE.CylinderGeometry(1.5, 1.5, 0.02, 64), std(0xdde8f5, { roughness: 0.8 }), 0, 0.022, 0, brain, false);
  add(new THREE.CylinderGeometry(0.95, 1.1, 0.32, 48), M.white, 0, 0.16, 0, brain);
  add(new THREE.TorusGeometry(0.97, 0.03, 8, 64), M.teal, 0, 0.32, 0, brain, false).rotation.x = Math.PI / 2;
  const core = new THREE.Group();
  core.position.y = 1.55;
  brain.add(core);
  add(new THREE.SphereGeometry(0.42, 32, 24), new THREE.MeshStandardMaterial({ color: 0x9fd0ff, emissive: 0x2f8cff, emissiveIntensity: 1.6, roughness: 0.3 }), 0, 0, 0, core, false);
  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.78, 1)),
    new THREE.LineBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.85 })
  );
  core.add(shell);
  const ringA = add(new THREE.TorusGeometry(0.98, 0.022, 8, 80), M.teal, 0, 0, 0, core, false);
  const ringB = add(new THREE.TorusGeometry(1.08, 0.016, 8, 80), glowMat(0x5b8cff), 0, 0, 0, core, false);
  ringA.rotation.set(1.2, 0.3, 0);
  ringB.rotation.set(-0.9, 0.8, 0);
  const glowTex = tex(glowCanvas());
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x5aaeff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(3.6, 3.6, 1);
  core.add(halo);
  const brainLight = new THREE.PointLight(0x4aa3ff, 6, 7, 1.6);
  brainLight.position.y = 1.4;
  brain.add(brainLight);

  // đường sáng trên sàn
  const flows = [];
  const dash = dashCanvas();
  for (const pts of PATHS) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      const g = new THREE.Group();
      g.position.set((ax + bx) / 2, 0.03, (az + bz) / 2);
      g.rotation.y = Math.atan2(-dz, dx);
      scene.add(g);
      const baseStrip = new THREE.Mesh(new THREE.PlaneGeometry(len + 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0x2f8cff, transparent: true, opacity: 0.28, depthWrite: false }));
      baseStrip.rotation.x = -Math.PI / 2;
      g.add(baseStrip);
      const t = tex(dash, len / 1.4, 1);
      const pulse = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.08), new THREE.MeshBasicMaterial({ map: t, color: 0x6fd8ff, transparent: true, depthWrite: false, toneMapped: false }));
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.y = 0.002;
      g.add(pulse);
      flows.push(t);
    }
  }

  // ---------- tường gỗ và bảng làm việc ----------
  const slat = std(0xffffff, { map: tex(slatCanvas(), 4, 1), roughness: 0.6 });
  for (const [x0, x1, z] of FEATURE) add(RB(x1 - x0, 2.0, 0.14, 0.04), slat, (x0 + x1) / 2, 1.0, z);
  const DRAW = { design: moodCanvas, video: videoCanvas, content: calendarCanvas, live: liveCanvas, ads: chartCanvas, chat: chatCanvas, store: storeCanvas, account: scheduleCanvas, consult: docCanvas, admin: tasksCanvas, qa: issuesCanvas, boss: summaryCanvas };
  const screens = {};
  for (const k in DRAW) screens[k] = new THREE.MeshBasicMaterial({ map: tex(DRAW[k]()), toneMapped: false });
  function board(x, z, kind, w = 1.9) {
    const h = w * 0.6;
    add(RB(w + 0.1, h + 0.1, 0.06, 0.03), M.dark, x, 1.3, z - 0.1);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screens[kind]);
    sc.position.set(x, 1.3, z - 0.135);
    sc.rotation.y = Math.PI;
    scene.add(sc);
  }
  for (const p of TEAM) {
    const z = FEATURE.find(([x0, x1, fz]) => p.x > x0 && p.x < x1 && Math.abs(fz - p.z) < 4)[2];
    if (p.kind === "boss") board(9.6, z, "boss", 2.4);
    else board(p.x, z, p.kind, p.kind === "live" ? 2.3 : p.room >= 2 ? 1.6 : 1.9);
  }

  // ---------- phòng kênh bán: góc livestream ----------
  const stand = (x, z) => { add(G("tripod", () => new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8)), M.ink, x, 0.65, z); add(G("tbase", () => new THREE.CylinderGeometry(0.22, 0.22, 0.03, 16)), M.ink, x, 0.02, z); };
  stand(6.2, -5.3);
  add(RB(0.28, 0.5, 0.05, 0.03), M.ink, 6.2, 1.45, -5.3).rotation.y = 0; // điện thoại quay live
  stand(5.2, -4.9);
  const ring = add(new THREE.TorusGeometry(0.34, 0.045, 10, 40), M.light, 5.2, 1.55, -4.9, scene, false);
  ring.rotation.y = -0.4;
  add(RB(0.8, 0.06, 0.5, 0.02), M.white, 7.4, 0.78, -3.5); // bàn sản phẩm
  add(B(0.05, 0.76, 0.05), M.grey, 7.4, 0.38, -3.5);
  add(RB(0.22, 0.26, 0.22, 0.03), std(0xffb3a1), 7.2, 0.94, -3.45);
  add(RB(0.18, 0.34, 0.18, 0.05), std(0xfff1d6), 7.45, 0.98, -3.55);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 16), std(0x9fd0ff), 7.65, 0.96, -3.4);

  // ---------- phòng giám đốc: bàn của bạn (ghế trống) ----------
  add(new THREE.CylinderGeometry(1.5, 1.5, 0.015, 48), M.rug, 9.5, 0.02, 5.2, scene, false);
  add(RB(2.0, 0.07, 0.9, 0.03), M.walnut, 9.5, 0.78, 4.9);
  for (const sx of [-0.92, 0.92]) add(B(0.05, 0.76, 0.8), M.ink, 9.5 + sx, 0.38, 4.9);
  add(RB(0.5, 0.02, 0.34, 0.01), M.grey, 9.5, 0.825, 4.75); // máy tính xách tay
  const lidB = new THREE.Group(); lidB.position.set(9.5, 0.83, 4.58); lidB.rotation.x = -0.28; scene.add(lidB);
  add(RB(0.5, 0.32, 0.015, 0.01), M.grey, 0, 0.16, 0, lidB);
  add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 14), M.white, 10.2, 0.87, 4.8);
  add(RB(0.78, 0.14, 0.72, 0.05), M.leather, 9.5, 0.52, 5.75); // ghế
  add(RB(0.78, 0.8, 0.12, 0.05), M.leather, 9.5, 1.0, 6.1);
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), M.grey, 9.5, 0.25, 5.75);
  add(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 20), M.grey, 9.5, 0.03, 5.75);

  // ---------- nhân sự AI ----------
  const bots = TEAM.map((p, i) => makeBot(p, i));
  // nhãn của người ngồi cạnh nhau đặt so le cao thấp để ít đè nhau
  const seat = {};
  for (const b of bots) { seat[b.p.room] = (seat[b.p.room] ?? -1) + 1; b.tagY += (seat[b.p.room] % 2) * 0.85; }

  function makeBot(p, i) {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.PI + (p.turn || 0); // quay mặt về phía người xem (góc nhìn mặc định)
    scene.add(g);
    const accent = new THREE.MeshPhysicalMaterial({ color: p.color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
    const accentDark = std(new THREE.Color(p.color).multiplyScalar(0.55), { roughness: 0.4 });
    const glow = glowMat(p.color, 1.4);
    const dy = p.stand ? 0.16 : 0; // đứng thì thân cao hơn

    if (!p.stand) {
      add(G("cbase", () => new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20)), M.grey, 0, 0.03, 0, g);
      add(G("cstem", () => new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8)), M.grey, 0, 0.25, 0, g);
      add(G("cseat", () => RB(0.66, 0.1, 0.62, 0.04)), M.chair, 0, 0.5, 0, g);
      add(G("cback", () => RB(0.66, 0.62, 0.08, 0.04)), M.chair, 0, 0.86, -0.31, g);
    }

    // thân, chân
    add(G("torso", () => new THREE.CapsuleGeometry(0.27, 0.2, 6, 16)), M.body, 0, 0.86 + dy, 0, g);
    add(G("chest", () => new THREE.CircleGeometry(0.06, 20)), glow, 0, 0.92 + dy, 0.268, g, false);
    const legs = [];
    for (const sx of [-0.13, 0.13]) {
      if (p.stand) legs.push(add(G("legS", () => new THREE.CapsuleGeometry(0.09, 0.4, 4, 10)), M.body, sx, 0.33, 0, g));
      else {
        add(G("thigh", () => new THREE.CapsuleGeometry(0.085, 0.24, 4, 10)), M.body, sx, 0.6, 0.2, g).rotation.x = Math.PI / 2;
        add(G("shin", () => new THREE.CapsuleGeometry(0.08, 0.22, 4, 10)), M.body, sx, 0.34, 0.36, g);
      }
    }
    // tay: xoay quanh vai
    const arms = [-0.34, 0.34].map((sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx, 1.06 + dy, 0.02);
      g.add(pivot);
      add(G("arm", () => new THREE.CapsuleGeometry(0.07, 0.26, 4, 10)), M.body, 0, -0.2, 0, pivot);
      add(G("hand", () => new THREE.SphereGeometry(0.085, 14, 10)), accent, 0, -0.4, 0, pivot);
      pivot.rotation.x = -1.15;
      return pivot;
    });

    // đầu, cùng họ với bot Sola ở Hero
    const head = new THREE.Group();
    head.position.set(0, 1.52 + dy, 0.02);
    g.add(head);
    add(G("head", () => RB(0.76, 0.64, 0.64, 0.24)), accent, 0, 0, 0, head);
    for (const sx of [-1, 1]) add(G("ear", () => new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16)), accentDark, sx * 0.4, 0, 0, head).rotation.z = Math.PI / 2;
    add(G("ant", () => new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8)), M.grey, 0, 0.4, 0, head);
    const bulb = add(G("bulb", () => new THREE.SphereGeometry(0.065, 16, 12)), p.wait ? glowMat(0xffc24b, 1.3) : M.teal, 0, 0.5, 0, head, false);
    const eyes = new THREE.Group();
    eyes.position.set(0, 0.02, 0.318);
    head.add(eyes);
    for (const sx of [-0.15, 0.15]) {
      add(G("eye", () => new THREE.SphereGeometry(0.06, 16, 12)), M.dark, sx, 0, 0, eyes, false).scale.set(1, 1.45, 0.45);
      add(G("hl", () => new THREE.SphereGeometry(0.02, 8, 6)), M.white1, sx + 0.022, 0.035, 0.02, eyes, false);
    }
    add(G("smile", () => new THREE.TorusGeometry(0.07, 0.015, 6, 18, Math.PI)), M.dark, 0, -0.11, 0.318, head, false).rotation.z = Math.PI;
    if (p.kind === "video" || p.kind === "chat") { // tai nghe; CSKH có thêm mic
      const hp = add(G("hp", () => new THREE.TorusGeometry(0.42, 0.035, 8, 32, Math.PI)), M.dark, 0, 0.02, 0, head);
      hp.rotation.y = Math.PI / 2;
      for (const sx of [-1, 1]) add(G("cup", () => new THREE.CylinderGeometry(0.12, 0.12, 0.07, 18)), M.dark, sx * 0.43, 0, 0, head).rotation.z = Math.PI / 2;
      if (p.kind === "chat") {
        const mic = add(G("mic", () => new THREE.CapsuleGeometry(0.018, 0.3, 4, 8)), M.dark, 0.36, -0.16, 0.18, head);
        mic.rotation.set(Math.PI / 2, 0, -0.5);
      }
    }

    // bàn làm việc và đồ trên bàn
    const screen = screens[p.kind];
    const monitor = (x, w, hgt, ry = 0) => {
      const m = new THREE.Group();
      m.position.set(x, 0, 0.86);
      m.rotation.y = ry;
      g.add(m);
      add(RB(w, hgt, 0.04, 0.015), M.white, 0, 0.86 + hgt / 2, 0, m);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, hgt - 0.05), screen);
      s.position.set(0, 0.86 + hgt / 2, -0.022);
      s.rotation.y = Math.PI;
      m.add(s);
      add(G("mstem", () => B(0.05, 0.1, 0.04)), M.white, 0, 0.82, 0.03, m);
      add(G("mfoot", () => RB(0.24, 0.02, 0.16, 0.008)), M.white, 0, 0.79, 0.02, m);
    };
    const laptop = () => {
      add(G("lbase", () => RB(0.5, 0.02, 0.34, 0.01)), M.grey, 0, 0.795, 0.52, g);
      const lid = new THREE.Group();
      lid.position.set(0, 0.8, 0.69);
      lid.rotation.x = 0.28;
      g.add(lid);
      add(G("lid", () => RB(0.5, 0.32, 0.015, 0.01)), M.grey, 0, 0.16, 0, lid);
      const ls = new THREE.Mesh(G("lscr", () => new THREE.PlaneGeometry(0.46, 0.28)), screen);
      ls.position.set(0, 0.16, -0.009);
      ls.rotation.y = Math.PI;
      lid.add(ls);
    };
    const cup = (x, z) => add(G("cupm", () => new THREE.CylinderGeometry(0.06, 0.05, 0.12, 14)), M.white, x, 0.84, z, g);
    const books = (x, z) => {
      add(G("book1", () => RB(0.3, 0.05, 0.22, 0.01)), std(0x2f8cff), x, 0.81, z, g);
      add(G("book2", () => RB(0.28, 0.05, 0.2, 0.01)), std(0xf2b84b), x, 0.86, z, g);
    };
    if (!p.stand) {
      add(G("desk", () => RB(1.5, 0.05, 0.78, 0.02)), M.oak, 0, 0.76, 0.62, g);
      for (const sx of [-0.69, 0.69]) add(G("dleg", () => B(0.04, 0.74, 0.66)), M.white, sx, 0.37, 0.62, g);
    }
    if (p.kind === "design") {
      monitor(0, 0.9, 0.52);
      add(RB(0.34, 0.015, 0.24, 0.01), M.dark, 0.46, 0.795, 0.42, g); // bảng vẽ
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), M.dark, 0.46, 0.81, 0.4, g).rotation.z = Math.PI / 2.4;
    } else if (p.kind === "video" || p.kind === "store") {
      monitor(-0.34, 0.6, 0.38, 0.22);
      monitor(0.34, 0.6, 0.38, -0.22);
      if (p.kind === "store") { // thùng hàng
        add(G("box1", () => RB(0.3, 0.22, 0.26, 0.02)), M.box, -0.55, 0.9, 0.4, g);
        add(G("box2", () => RB(0.22, 0.16, 0.2, 0.02)), M.box, -0.55, 1.09, 0.4, g);
      }
    } else if (p.kind === "content" || p.kind === "admin") {
      laptop();
      cup(0.55, 0.45);
      if (p.kind === "content") books(-0.52, 0.6);
      else add(G("paper", () => B(0.26, 0.04, 0.34)), M.white, -0.5, 0.8, 0.55, g);
    } else if (p.kind === "live" || p.kind === "ceo") {
      // đứng nói trước điện thoại quay live; bot CEO đi lại, không có bàn
    } else if (p.kind === "boss") {
      const tab = new THREE.Group(); // máy tính bảng cầm trên tay
      tab.position.set(0, 1.12 + dy * 0.2, 0.42);
      tab.rotation.x = -0.9;
      g.add(tab);
      add(RB(0.42, 0.02, 0.3, 0.02), M.ink, 0, 0, 0, tab);
      const ts = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.26), screen);
      ts.rotation.x = -Math.PI / 2;
      ts.position.y = 0.012;
      tab.add(ts);
    } else {
      monitor(0, p.kind === "ads" ? 1.0 : 0.8, p.kind === "ads" ? 0.5 : 0.46);
      if (p.kind === "account") add(G("phone", () => RB(0.2, 0.06, 0.16, 0.02)), M.ink, 0.5, 0.81, 0.45, g);
      if (p.kind === "consult") books(-0.5, 0.5);
      if (p.kind === "qa") add(G("clip", () => B(0.24, 0.02, 0.32)), M.white, 0.5, 0.79, 0.45, g);
    }

    // vùng bấm (vô hình) và vòng sáng khi được chọn
    const hit = add(G("hit", () => B(1.2, 2.3, 1.4)), M.hidden, 0, 1.15, 0.3, g, false);
    hit.userData.pick = i;
    return { g, head, arms, legs, eyes, bulb, phase: i * 1.7, p, tagY: 2.35 + dy, hit };
  }

  const brainHit = add(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 12), M.hidden, 0, 1.3, 0, scene, false);
  brainHit.userData.pick = "brain";
  const picks = [...bots.map((b) => b.hit), brainHit];
  const selRing = add(new THREE.TorusGeometry(0.62, 0.035, 8, 48), M.teal, 0, 0.04, 0, scene, false);
  selRing.rotation.x = Math.PI / 2;
  selRing.visible = false;

  // ---------- nhãn (chữ HTML, không vẽ vào 3D để luôn sắc nét) ----------
  const tagsEl = stage.querySelector(".o3d-tags");
  const tags = [];
  const tag = (el, pos, kind) => {
    tagsEl.appendChild(el);
    tags.push({ el, pos, kind, w: 0, h: 0, dot: null });
    return el;
  };
  for (const r of ROOMS) {
    const el = document.createElement("div");
    el.className = "o3d-room";
    el.setAttribute("aria-hidden", "true");
    el.textContent = r.name;
    tag(el, new THREE.Vector3((r.x0 + r.x1) / 2, 0.05, r.z0 + 0.55), "room"); // mép gần người xem, không đè bàn làm việc
  }
  const tagBtn = (html, label, onClick) => {
    const el = document.createElement("button");
    el.type = "button";
    el.innerHTML = html;
    el.setAttribute("aria-label", label);
    el.addEventListener("click", (e) => onClick(e.detail === 0));
    return el;
  };
  // đã vào văn phòng: bấm nhãn thì bot CEO đi tới gặp; chưa vào: mở thẻ ngay
  const meet = (i, kb) => (mode === "out" ? select(i, kb) : goTo(i, kb));
  const brainTag = tagBtn(`<b>${BRAIN.name}</b>`, BRAIN.name, (kb) => meet("brain", kb));
  brainTag.className = "o3d-tag is-brain";
  tag(brainTag, new THREE.Vector3(0, 2.75, 0), "brain");
  bots.forEach((b, i) => {
    const el = tagBtn(`<i class="dot"></i><b>${b.p.name}</b><small><i${b.p.wait ? ' class="wait"' : ""}></i>${b.p.status}</small>`, `${b.p.name}: ${b.p.status}`, (kb) => meet(i, kb));
    el.className = "o3d-tag is-bot" + (b.p.wait ? " wait" : "");
    b.tag = tag(el, new THREE.Vector3(b.p.x, b.tagY, b.p.z), "bot");
  });

  // ---------- thẻ thông tin khi bấm một nhân sự ----------
  const card = stage.querySelector(".o3d-card");
  const jobOf = (name) => (typeof ROLES !== "undefined" && ROLES.find((r) => r[2] === name)?.[3]) || "";
  const arrow = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  card.innerHTML = `
    <div class="top">
      <span class="k"></span>
      <span class="nav"><button type="button" class="prev" aria-label="Nhân sự trước">‹</button><button type="button" class="next" aria-label="Nhân sự tiếp theo">›</button></span>
      <button type="button" class="o3d-x" aria-label="Đóng">×</button>
    </div>
    <h4></h4>
    <p class="job"></p>
    <p class="st"><i></i><span></span></p>
    <a class="btn btn-primary go" href="#"><span></span>${arrow}</a>`;
  const $ = (s) => card.querySelector(s);
  let sel = null;
  let mode = "out"; // out: chưa vào văn phòng; ceo: Theo CEO; all: Toàn cảnh (đã vào)
  function fillCard(i) {
    const isBrain = i === "brain";
    const p = isBrain ? null : TEAM[i];
    $(".k").textContent = isBrain ? BRAIN.where : ROOMS[p.room].name;
    $("h4").textContent = isBrain ? BRAIN.name : p.name;
    $(".job").textContent = isBrain ? BRAIN.job : jobOf(p.name);
    $(".st").hidden = isBrain;
    if (!isBrain) { $(".st span").textContent = p.status; $(".st i").className = p.wait ? "wait" : ""; }
    $(".go span").textContent = "Xem " + (isBrain ? BRAIN.go : p.go);
    $(".go").setAttribute("href", isBrain ? "#bo-may" : p.href);
    $(".go").dataset.brain = isBrain ? "1" : "";
    $(".nav").hidden = isBrain;
  }
  $(".go").addEventListener("click", (e) => {
    if (spacer) leave(true); // điện thoại toàn màn hình: ra khỏi văn phòng rồi mới cuộn tới mục cần xem
    if (!e.currentTarget.dataset.brain) return; // các agent: liên kết #khoi-N có sẵn
    e.preventDefault();
    document.querySelector(".brain")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  });
  $(".o3d-x").addEventListener("click", () => select(null));
  // đã vào văn phòng: ‹ › đổi thẻ ngay và bot CEO đi tới người đó
  const step = (d) => { const n = (sel + TEAM.length + d) % TEAM.length; mode === "out" ? select(n) : goTo(n, false, true); };
  $(".prev").addEventListener("click", () => step(-1));
  $(".next").addEventListener("click", () => step(1));
  stage.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (sel !== null) { select(null); stage.focus(); } else if (mode !== "out") leave();
  });

  // ---------- góc nhìn, xoay, phóng to ----------
  // khung dọc (điện thoại): nhìn dọc theo chiều dài văn phòng cho đầy khung
  const ALL = { x0: -12.6, x1: 12.6, z0: -8.6, z1: 8.6 };
  const MID = { x0: -3, x1: 3, z0: -3, z1: 3 };
  // điện thoại: toàn cảnh nhìn dọc văn phòng cho đầy khung; vào phòng thì lướt sang góc thấy mặt nhân sự
  const AZ_ROOM = Math.PI + 0.55, AZ_ALL = small ? Math.PI + 1.3 : AZ_ROOM;
  const view = { az: AZ_ALL, polar: small ? 0.78 : 0.9, target: new THREE.Vector3(), R: 40, box: ALL, ins: { t: 0, b: 0, l: 0, r: 0 } };
  const goal = { az: AZ_ALL, target: new THREE.Vector3(), R: 40, ins: { t: 0, b: 0, l: 0, r: 0 } };
  const turn = (a, b) => ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI; // góc quay ngắn nhất
  const v = new THREE.Vector3();
  const chips = stage.querySelector(".o3d-rooms");

  // phần khung bị hàng nút phía trên và thẻ thông tin che: dời hình vào giữa phần còn lại
  function insets() {
    const w = stage.clientWidth, h = stage.clientHeight, open = sel !== null && !card.hidden;
    const bottom = open && w < 761;
    const top = mode !== "out" ? where.offsetTop + where.offsetHeight + 6 : bottom ? 0 : chips.offsetHeight;
    return { t: top, b: bottom ? card.offsetHeight + 12 : bar.offsetHeight + 22, l: open && !bottom ? card.offsetWidth + 16 : 0, r: 0 };
  }
  function lens(ins) {
    const w = stage.clientWidth, h = stage.clientHeight;
    camera.setViewOffset(w, h, (ins.r - ins.l) / 2, (ins.b - ins.t) / 2, w, h);
  }
  function place() {
    const sp = Math.sin(view.polar), t = view.target, R = view.R;
    camera.position.set(t.x + R * sp * Math.sin(view.az), t.y + R * Math.cos(view.polar), t.z + R * sp * Math.cos(view.az));
    camera.lookAt(t);
    camera.updateMatrixWorld();
  }
  // khoảng cách camera vừa đủ để thấy trọn một vùng trong phần khung không bị che
  function fitR(box, t, ins, az = view.az) {
    const w = stage.clientWidth, h = stage.clientHeight;
    const lim = { x0: -1 + (2 * ins.l) / w + 0.04, x1: 1 - (2 * ins.r) / w - 0.04, y0: -1 + (2 * ins.b) / h + 0.06, y1: 1 - (2 * ins.t) / h - 0.04 };
    const pts = [];
    for (const x of [box.x0, box.x1]) for (const y of [0, 2.3]) for (const z of [box.z0, box.z1]) pts.push(new THREE.Vector3(x, y, z));
    const keepT = view.target.clone(), keepR = view.R, keepAz = view.az;
    lens(ins);
    view.target.copy(t);
    view.az = az;
    let lo = 4, hi = 160;
    for (let k = 0; k < 22; k++) {
      view.R = (lo + hi) / 2;
      place();
      const ok = pts.every((c) => { v.copy(c).project(camera); return v.x > lim.x0 && v.x < lim.x1 && v.y > lim.y0 && v.y < lim.y1; });
      if (ok) hi = view.R; else lo = view.R;
    }
    view.target.copy(keepT); view.R = keepR; view.az = keepAz;
    lens(view.ins);
    return hi;
  }
  function frame(box, jump, keepAngle) {
    view.box = box;
    if (!keepAngle) goal.az = view.az + turn(view.az, box === ALL ? AZ_ALL : AZ_ROOM);
    goal.ins = insets();
    goal.target.set((box.x0 + box.x1) / 2, 0.5, (box.z0 + box.z1) / 2);
    goal.R = fitR(box, goal.target, goal.ins, goal.az);
    if (jump || reduced) { view.target.copy(goal.target); view.R = goal.R; view.ins = { ...goal.ins }; view.az = goal.az; }
    kick();
  }
  const press = (box) => chips.querySelectorAll("button").forEach((x) => {
    x.setAttribute("aria-pressed", x._box === box);
    if (x._box === box) chips.scrollTo({ left: x.offsetLeft - 14, behavior: reduced ? "auto" : "smooth" }); // điện thoại: kéo nút đang chọn vào khung
  });

  // nút xem theo phòng ban
  [["Toàn cảnh", ALL], ...ROOMS.map((r) => [r.short, r])].forEach(([label, box]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b._box = box;
    b.addEventListener("click", () => {
      if (sel !== null) closeCard();
      if (mode === "ceo" && box !== ALL) { press(box); walkTo((box.x0 + box.x1) / 2, box.z0 < 0 ? -5.8 : 3.2, () => (yaw = 0)); } // Theo CEO: đi tới phòng, nhìn về dãy bàn
      else if (mode === "ceo") setMode("all");
      else { press(box); frame(box); }
    });
    chips.appendChild(b);
  });
  press(ALL);

  function closeCard() {
    sel = null;
    card.hidden = true;
    stage.classList.remove("has-card");
    selRing.visible = false;
    for (const b of bots) b.tag.classList.remove("on");
    brainTag.classList.remove("on");
  }
  function select(i, keyboard = false) {
    if (i === null || i === sel) { closeCard(); mode === "ceo" ? kick() : frame(view.box.room || view.box); return; }
    sel = i;
    fillCard(i);
    card.hidden = false;
    stage.classList.add("has-card");
    for (const b of bots) b.tag.classList.toggle("on", b === bots[i]);
    brainTag.classList.toggle("on", i === "brain");
    const p = TEAM[i];
    // điện thoại: phóng gần vào đúng nhân sự; máy tính: thấy cả phòng
    const box = i === "brain" ? MID : small ? { x0: p.x - 1.6, x1: p.x + 1.6, z0: p.z - 1.4, z1: p.z + 1.2, room: ROOMS[p.room] } : ROOMS[p.room];
    if (i === "brain") selRing.visible = false;
    else { selRing.visible = true; selRing.position.set(TEAM[i].x, 0.04, TEAM[i].z); }
    if (mode === "out") { press(i === "brain" ? null : box.room || box); frame(box); }
    else if (mode === "all") frame(view.box, false, true); // giữ góc nhìn, chỉ dời hình tránh thẻ
    else kick(); // Theo CEO: camera vẫn bám bot CEO
    if (keyboard) $(".go").focus({ preventScroll: true });
  }

  // ---------- con trỏ, chạm: xoay, chụm hai ngón, bấm nhân vật ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function aim(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  function pickAt(x, y) {
    aim(x, y);
    const hit = ray.intersectObjects(picks, false)[0];
    return hit ? hit.object.userData.pick : undefined;
  }
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const floorAt = (x, y) => { aim(x, y); return ray.ray.intersectPlane(floor, new THREE.Vector3()); };
  const pts = new Map();
  let drag = null, pinch = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || e.target.closest("button, a, .o3d-card")) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stage.setPointerCapture(e.pointerId);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), R: goal.R };
      drag = null;
    } else {
      drag = { x: e.clientX, y: e.clientY, az: view.az, polar: view.polar, mouse: e.pointerType === "mouse", moved: false };
    }
  });
  stage.addEventListener("pointermove", (e) => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      setR(pinch.R * (pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))), true);
      return;
    }
    if (!drag) {
      if (e.pointerType === "mouse") stage.classList.toggle("can-pick", pickAt(e.clientX, e.clientY) !== undefined);
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    stage.classList.add("drag");
    view.az = goal.az = drag.az - (dx / stage.clientWidth) * Math.PI * 1.4;
    if (drag.mouse) view.polar = Math.min(1.12, Math.max(0.5, drag.polar - (dy / stage.clientHeight) * 1.2));
    kick();
  });
  const end = (e) => {
    const tap = drag && !drag.moved && e.type === "pointerup";
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (tap) {
      const k = pickAt(e.clientX, e.clientY);
      if (k !== undefined) meet(k);
      else if (mode !== "out") { // đã vào văn phòng: bấm sàn thì bot CEO đi tới đó
        const f = floorAt(e.clientX, e.clientY);
        if (f) { closeCard(); if (mode === "ceo") press(null); walkTo(f.x, f.z); }
      }
    }
    if (!pts.size) { drag = null; stage.classList.remove("drag"); }
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  function setR(R, instant) {
    const full = fitR(ALL, goal.target, goal.ins);
    goal.R = Math.min(full * 1.1, Math.max(full * 0.28, R));
    if (mode === "ceo") zoomK = goal.R / followBase; // giữ mức phóng khi mở thẻ, đổi khung
    if (instant || reduced) view.R = goal.R;
    kick();
  }
  stage.querySelectorAll("[data-zoom]").forEach((btn) =>
    btn.addEventListener("click", () => setR(goal.R * (btn.dataset.zoom === "in" ? 0.78 : 1.28)))
  );

  // Nhãn không được đè nhau, không đè hàng nút và thẻ thông tin: nhãn nhân sự gần người xem hiện đủ,
  // nhãn bị đè thu thành chấm sáng; nhãn phòng bị đè thì ẩn. Nhãn đang chọn luôn hiện đủ.
  function placeTags() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const ins = view.ins;
    for (const t of tags) {
      if (t.el.hidden) continue;
      if (!t.w) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; } // đo một lần, lúc nhãn còn đủ chữ
      v.copy(t.pos).project(camera);
      t.x = ((v.x + 1) / 2) * w;
      t.y = ((1 - v.y) / 2) * h;
      t.off = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
    }
    const placed = [];
    const box = (t, dot) => {
      const bw = dot ? 16 : t.w, bh = dot ? 16 : t.h, mid = t.kind === "room";
      return { x0: t.x - bw / 2, x1: t.x + bw / 2, y0: mid ? t.y - bh / 2 : t.y - bh, y1: mid ? t.y + bh / 2 : t.y };
    };
    const hit = (r, q, m = 4) => r.x0 < q.x1 + m && r.x1 > q.x0 - m && r.y0 < q.y1 + 3 && r.y1 > q.y0 - 3;
    // chấm sáng của mọi nhân sự: nhãn đầy đủ không được che lên (trừ nhãn đang chọn và nhãn "Bạn")
    const pinned = (t) => t.kind === "ceo" || t.el.classList.contains("on");
    const anchors = tags.filter((t) => t.kind === "bot" && !t.off).map((t) => [t, box(t, true)]);
    const blocked = (r, self) => r.y0 < ins.t || r.x0 < ins.l + 4 || r.x1 > w - 4 || r.y1 > h - ins.b ||
      placed.some((q) => hit(r, q)) || (!pinned(self) && anchors.some(([t, q]) => t !== self && hit(r, q, 0)));
    const rank = (t) => (t.el.classList.contains("on") ? 4 : t.kind === "ceo" ? 3 : t.kind === "bot" ? 2 : t.kind === "brain" ? 1 : 0); // người đang gặp > "Bạn" > nhân sự
    const order = tags.filter((t) => !t.el.hidden).sort((a, b) => rank(b) - rank(a) || b.y - a.y); // gần người xem trước
    const outside = (r) => r.y0 < ins.t || r.x0 < ins.l || r.x1 > w || r.y1 > h - ins.b;
    // điện thoại: toàn cảnh, hoặc đang mở thẻ thông tin, thì nhãn nhân sự (trừ người đang chọn) chỉ là chấm sáng
    const onlyDots = small && (sel !== null || view.box === ALL);
    for (const t of order) {
      let show = !t.off, dot = false;
      if (show) {
        const r = box(t, false);
        if (!blocked(r, t) && !(onlyDots && t.kind === "bot" && !t.el.classList.contains("on"))) placed.push(r);
        else if (t.kind === "bot") { // chấm sáng luôn hiện để còn bấm được (trừ khi nằm dưới nhãn đang chọn)
          const d = box(t, true);
          dot = true;
          show = !outside(d) && !placed.some((q) => hit(d, q, 0));
        }
        else show = false;
      }
      if (t.dot !== dot) { t.el.classList.toggle("is-dot", dot); t.dot = dot; }
      t.el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0)`;
      t.el.style.visibility = show ? "" : "hidden";
    }
  }
  function render(dt = 1) {
    // lướt mượt tới góc nhìn đích, theo thời gian thật (máy chậm cũng tới nơi đúng lúc); giảm chuyển động: đã nhảy thẳng trong frame()
    const f = 1 - Math.exp(-dt * 7);
    view.target.lerp(goal.target, f);
    view.R += (goal.R - view.R) * f;
    view.az += turn(view.az, goal.az) * f;
    for (const k in view.ins) view.ins[k] += (goal.ins[k] - view.ins[k]) * f;
    lens(view.ins);
    place();
    renderer.render(scene, camera);
    placeTags();
  }
  // Gộp các vật đứng yên cùng chất liệu thành một khối: từ khoảng 690 xuống vài trăm lần vẽ mỗi hình, điện thoại nhẹ hơn.
  // Bỏ qua phần chuyển động (đầu, tay, mắt, bộ não, vòng chọn) và vùng bấm vô hình.
  function merge(root, skip) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), groups = new Map();
    const walk = (o) => {
      for (const c of o.children) {
        if (skip.has(c)) continue;
        if (c.isMesh && c.material.visible && c.userData.pick === undefined) {
          const g = c.geometry, key = [c.material.uuid, c.castShadow, c.receiveShadow, c.renderOrder, !!g.index, Object.keys(g.attributes)].join();
          groups.has(key) ? groups.get(key).push(c) : groups.set(key, [c]);
        }
        walk(c);
      }
    };
    walk(root);
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const one = new THREE.Mesh(mergeGeometries(list.map((m) => m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)))), list[0].material);
      Object.assign(one, { castShadow: list[0].castShadow, receiveShadow: list[0].receiveShadow, renderOrder: list[0].renderOrder });
      for (const m of list) m.removeFromParent();
      root.add(one);
    }
  }
  // ---------- bản đồ đi lại cho bot CEO (lưới 25 cm) ----------
  // Ô nào có vật cao từ 15 cm tới 1 m (tường, vách kính, bàn ghế, cây, nhân sự, bộ não) thì không đi qua; cửa phòng để trống.
  const CELL = 0.25, X0 = -12.2, Z0 = -8.2, NX = 98, NZ = 66;
  const free = new Uint8Array(NX * NZ).fill(1);
  {
    const bb = new THREE.Box3(), m = 0.3; // m: nửa bề ngang bot CEO
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.material.visible || o.userData.pick !== undefined) return;
      bb.setFromObject(o);
      if (bb.min.y > 1 || bb.max.y < 0.15) return;
      for (let cz = Math.max(0, Math.ceil((bb.min.z - m - Z0) / CELL)); cz <= Math.min(NZ - 1, Math.floor((bb.max.z + m - Z0) / CELL)); cz++)
        for (let cx = Math.max(0, Math.ceil((bb.min.x - m - X0) / CELL)); cx <= Math.min(NX - 1, Math.floor((bb.max.x + m - X0) / CELL)); cx++) free[cz * NX + cx] = 0;
    });
  }
  const cellAt = (x, z) => [Math.min(NX - 1, Math.max(0, Math.round((x - X0) / CELL))), Math.min(NZ - 1, Math.max(0, Math.round((z - Z0) / CELL)))];
  const open = (x, z) => { const [cx, cz] = cellAt(x, z); return free[cz * NX + cx] === 1; };
  const sight = (a, b) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1);
    for (let k = 1; k <= n; k++) if (!open(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)) return false;
    return true;
  };
  // tìm đường: loang từ chỗ đang đứng tới ô đi được gần điểm đến nhất, rồi nắn thành vài đoạn thẳng
  function route(from, to) {
    const prev = new Int32Array(NX * NZ).fill(-2), [sx, sz] = cellAt(...from), [tx, tz] = cellAt(...to);
    let best = sz * NX + sx, bestD = Infinity;
    const q = [best];
    prev[best] = -1;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], cx = c % NX, cz = (c - cx) / NX, d = (cx - tx) ** 2 + (cz - tz) ** 2;
      if (d < bestD) { bestD = d; best = c; if (!d) break; }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, nz = cz + dz, n = nz * NX + nx;
        if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= NX || nz >= NZ || prev[n] !== -2 || !free[n]) continue;
        if (dx && dz && !(free[cz * NX + nx] && free[nz * NX + cx])) continue; // không lách chéo qua góc tường
        prev[n] = c;
        q.push(n);
      }
    }
    const pts = [];
    for (let c = best; c !== -1; c = prev[c]) pts.unshift([X0 + (c % NX) * CELL, Z0 + Math.floor(c / NX) * CELL]);
    if (!bestD && open(...to)) pts[pts.length - 1] = [...to];
    const out = [];
    for (let a = from, k = 1; k < pts.length; ) {
      let j = pts.length - 1;
      while (j > k && !sight(a, pts[j])) j--;
      out.push(pts[j]);
      a = pts[j];
      k = j + 1;
    }
    return out;
  }

  merge(scene, new Set([core, selRing, ...bots.flatMap((b) => [b.head, ...b.arms])]));
  for (const b of bots) { merge(b.head, new Set([b.eyes, b.bulb])); merge(b.eyes, new Set()); }

  // ---------- bot CEO: chính bạn, chủ doanh nghiệp, bước vào văn phòng ----------
  const DOOR = [0, -7.7]; // ngay trong cửa chính
  const ceo = makeBot({ name: "Bạn", color: 0x1ed6c4, kind: "ceo", stand: true, x: DOOR[0], z: DOOR[1] }, "ceo");
  ceo.g.scale.setScalar(1.12);
  ceo.g.visible = false;
  for (const a of ceo.arms) a.rotation.x = 0; // tay buông
  { // đầu chuyển màu xanh ngọc sang xanh dương như màu thương hiệu
    const hm = ceo.head.children[0], geo = hm.geometry.clone(), pos = geo.attributes.position, col = [];
    const c = new THREE.Color(), a = new THREE.Color(0x1ed6c4), b = new THREE.Color(0x2f8cff);
    for (let k = 0; k < pos.count; k++) { c.lerpColors(a, b, Math.min(1, Math.max(0, 0.5 + pos.getX(k) * 0.8 - pos.getY(k) * 0.6))); col.push(c.r, c.g, c.b); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    hm.geometry = geo;
    hm.material = hm.material.clone();
    hm.material.color.set(0xffffff);
    hm.material.vertexColors = true;
  }
  // bóng mềm dưới chân (bóng thật chỉ tính một lần cho vật đứng yên) và vòng sáng
  const blob = add(G("blob", () => new THREE.PlaneGeometry(1.3, 1.3)), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x0a1a33, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.03, 0, ceo.g, false);
  blob.rotation.x = -Math.PI / 2;
  add(G("ceoRing", () => new THREE.TorusGeometry(0.42, 0.03, 8, 40)), M.teal, 0, 0.04, 0, ceo.g, false).rotation.x = Math.PI / 2;
  const mark = add(G("mark", () => new THREE.TorusGeometry(0.26, 0.03, 8, 32)), M.teal, 0, 0.04, 0, scene, false); // điểm đến
  mark.rotation.x = Math.PI / 2;
  mark.visible = false;
  const ceoPos = new THREE.Vector3(DOOR[0], 2.75, DOOR[1]);
  const ceoTag = document.createElement("div");
  ceoTag.className = "o3d-tag is-ceo";
  ceoTag.setAttribute("aria-hidden", "true");
  ceoTag.textContent = "Bạn";
  ceoTag.hidden = true;
  tag(ceoTag, ceoPos, "ceo");

  // nút: Vào văn phòng; khi đã vào: Theo CEO / Toàn cảnh, Ra ngoài, dòng "Bạn đang ở"
  const bar = document.createElement("div");
  bar.className = "o3d-bar";
  bar.innerHTML = `<button type="button" class="btn btn-primary o3d-enter">Vào văn phòng${arrow}</button>
    <div class="o3d-modes" role="group" aria-label="Góc nhìn" hidden><button type="button" data-mode="ceo">Theo CEO</button><button type="button" data-mode="all">Toàn cảnh</button></div>`;
  const exitBtn = document.createElement("button");
  exitBtn.type = "button";
  exitBtn.className = "o3d-exit";
  exitBtn.textContent = "Ra ngoài";
  exitBtn.hidden = true;
  const where = document.createElement("div");
  where.className = "o3d-where";
  where.setAttribute("aria-live", "polite");
  where.hidden = true;
  stage.append(bar, exitBtn, where);
  const enterBtn = bar.querySelector(".o3d-enter"), modesEl = bar.querySelector(".o3d-modes");
  enterBtn.addEventListener("click", (e) => { enter(); if (e.detail === 0) modesEl.querySelector("button").focus({ preventScroll: true }); });
  modesEl.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  exitBtn.addEventListener("click", () => leave());

  let path = [], onArrive = null, yaw = Math.PI, walkT = 0, amp = 0, zoomK = 1, followBase = 1, spacer = null, here = "";
  const NEAR = {}; // khung nhìn khi đi theo bot CEO (không phải toàn cảnh)
  function showMode() {
    const out = mode === "out";
    enterBtn.hidden = !out;
    modesEl.hidden = exitBtn.hidden = where.hidden = ceoTag.hidden = out;
    ceo.g.visible = !out;
    stage.classList.toggle("is-in", !out);
    modesEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  }
  function setHere() {
    const c = ceo.g.position, r = ROOMS.find((r) => c.x > r.x0 && c.x < r.x1 && c.z > r.z0 && c.z < r.z1);
    const name = r ? r.name : "Hành lang";
    if (name !== here) { here = name; where.innerHTML = `Bạn đang ở: <b>${name}</b>`; }
  }
  // Theo CEO: camera bám bot CEO, thấy khoảng một phòng quanh bot
  function follow(jump) {
    const c = ceo.g.position, s = small ? 2.6 : 3.6;
    view.box = NEAR;
    goal.ins = insets();
    goal.target.set(c.x, 0.5, c.z);
    followBase = fitR({ x0: c.x - s, x1: c.x + s, z0: c.z - s, z1: c.z + s }, goal.target, goal.ins, goal.az);
    goal.R = followBase * zoomK;
    if (jump || reduced) { view.target.copy(goal.target); view.R = goal.R; view.ins = { ...goal.ins }; view.az = goal.az; }
    kick();
  }
  function enter() {
    closeCard();
    mode = "ceo";
    zoomK = 1;
    path = [];
    ceo.g.position.set(DOOR[0], 0, DOOR[1]);
    yaw = ceo.g.rotation.y = 0; // nhìn vào trong văn phòng
    if (innerWidth <= 760) goFull();
    showMode();
    press(null);
    setHere();
    goal.az = view.az + turn(view.az, AZ_ROOM);
    follow();
    walkTo(DOOR[0], DOOR[1] + 2.4); // bước vào vài bước
  }
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    showMode();
    if (m === "ceo") { press(null); follow(); } else { press(ALL); frame(ALL); }
  }
  function leave(fromHistory = false) {
    closeCard();
    path = [];
    mark.visible = false;
    mode = "out";
    showMode();
    if (spacer) unfull(fromHistory);
    press(ALL);
    frame(ALL);
  }
  // điện thoại: vào văn phòng thì mở toàn màn hình; nút quay lại của điện thoại cũng là "Ra ngoài"
  function goFull() {
    spacer = document.createElement("div");
    spacer.style.height = stage.offsetHeight + "px"; // giữ chỗ để trang không dịch
    stage.before(spacer);
    stage.classList.add("is-full");
    document.documentElement.classList.add("o3d-lock");
    history.pushState({ o3d: 1 }, "");
  }
  function unfull(fromHistory) {
    stage.classList.remove("is-full");
    document.documentElement.classList.remove("o3d-lock");
    spacer.remove();
    spacer = null;
    if (!fromHistory && history.state?.o3d) history.back();
  }
  addEventListener("popstate", () => { if (spacer) leave(true); });

  function walkTo(x, z, then = null) {
    const c = ceo.g.position;
    path = route([c.x, c.z], [x, z]);
    onArrive = then;
    const end = path[path.length - 1];
    mark.visible = !!end;
    if (end) mark.position.set(end[0], 0.04, end[1]);
    else arrive();
    kick();
  }
  function arrive() {
    mark.visible = false;
    const f = onArrive;
    onArrive = null;
    f?.();
  }
  // đi tới đứng chếch phía trước một nhân sự (hoặc bộ não) rồi mở thẻ; now: mở thẻ ngay (nút ‹ ›)
  function goTo(i, kb = false, now = false) {
    const p = i === "brain" ? { x: 0, z: 0 } : TEAM[i];
    const r = ROOMS[p.room], side = !r || p.x < (r.x0 + r.x1) / 2 ? 1 : -1; // đứng lệch về phía giữa phòng, không che người đó
    const [ox, oz] = i === "brain" ? [1.6, -1.6] : [side * 1.1, -1.25];
    if (now) select(i, kb);
    else {
      closeCard();
      selRing.visible = i !== "brain";
      selRing.position.set(p.x, 0.04, p.z);
      for (const b of bots) b.tag.classList.toggle("on", b === bots[i]);
      brainTag.classList.toggle("on", i === "brain");
    }
    if (mode === "ceo") press(null);
    walkTo(p.x + ox, p.z + oz, () => {
      yaw = Math.atan2(p.x - ceo.g.position.x, p.z - ceo.g.position.z);
      if (!now && sel !== i) select(i, kb);
    });
  }
  // bước đi: theo đường đã tìm, quay mặt theo hướng đi, vung tay bước chân; camera bám theo khi ở chế độ Theo CEO
  function stepCeo(dt) {
    const g = ceo.g, c = g.position;
    if (path.length) {
      const [tx, tz] = path[0], dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), s = 4.2 * dt;
      if (d > 0.001) yaw = Math.atan2(dx, dz);
      if (d <= s) { c.x = tx; c.z = tz; path.shift(); if (!path.length) arrive(); }
      else { c.x += (dx / d) * s; c.z += (dz / d) * s; }
      setHere();
    }
    g.rotation.y += turn(g.rotation.y, yaw) * (1 - Math.exp(-dt * 12));
    amp += ((path.length ? 1 : 0) - amp) * Math.min(1, dt * 10);
    walkT += dt * 12;
    const sw = Math.sin(walkT) * amp;
    ceo.legs[0].position.z = sw * 0.12;
    ceo.legs[1].position.z = -sw * 0.12;
    ceo.arms[0].rotation.x = -sw * 0.5;
    ceo.arms[1].rotation.x = sw * 0.5;
    c.y = Math.abs(sw) * 0.035;
    ceoPos.set(c.x, 2.75, c.z);
    mark.scale.setScalar(1 + Math.sin(walkT * 0.6) * 0.15);
    if (mode === "ceo") { goal.target.set(c.x, 0.5, c.z); goal.ins = insets(); }
  }
  const ceoBusy = () => mode !== "out" && (path.length > 0 || amp > 0.01 || Math.abs(turn(ceo.g.rotation.y, yaw)) > 0.01);
  showMode();

  const settling = () => view.target.distanceTo(goal.target) > 0.01 || Math.abs(goal.R - view.R) > 0.01 || Math.abs(turn(view.az, goal.az)) > 0.002 ||
    Object.keys(view.ins).some((k) => Math.abs(goal.ins[k] - view.ins[k]) > 0.5);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (mode === "ceo") follow(true);
    else frame(view.box, true, true);
    render();
  }

  // ---------- chuyển động ----------
  const clock = new THREE.Clock();
  let visible = true, raf = 0, odd = false;
  // máy chậm (dưới khoảng 20 hình/giây ở 60 hình đầu): đứng yên như chế độ giảm chuyển động, chỉ vẽ khi xoay, bấm
  let still = reduced, frames = 0, spent = 0;
  function animate(t, dt) {
    core.position.y = 1.55 + Math.sin(t * 1.4) * 0.07;
    shell.rotation.y = t * 0.35;
    shell.rotation.x = t * 0.12;
    ringA.rotation.z = t * 0.6;
    ringB.rotation.z = -t * 0.45;
    halo.material.opacity = 0.62 + Math.sin(t * 2) * 0.12;
    for (const f of flows) f.offset.x -= dt * 0.55;
    const s0 = 1 + Math.sin(t * 3) * 0.08;
    selRing.scale.set(s0, s0, 1);
    for (const b of bots) {
      const s = t + b.phase, k = b.p.kind;
      if (k === "live") { // nói và đưa tay giới thiệu sản phẩm
        b.arms[0].rotation.x = -0.35 + Math.sin(s * 1.8) * 0.25;
        b.arms[1].rotation.x = -0.9 + Math.sin(s * 1.8 + 1.2) * 0.35;
        b.head.rotation.y = Math.sin(s * 0.7) * 0.25;
      } else if (k === "boss") { // cầm máy tính bảng, nhìn xuống
        b.arms[0].rotation.x = b.arms[1].rotation.x = -1.05;
        b.head.rotation.x = 0.28 + Math.sin(s * 0.6) * 0.05;
        b.head.rotation.y = Math.sin(s * 0.35) * 0.15;
      } else { // gõ phím
        b.arms[0].rotation.x = -1.15 + Math.sin(s * 11) * 0.07;
        b.arms[1].rotation.x = -1.15 + Math.sin(s * 11 + 1.6) * 0.07;
        b.head.rotation.y = Math.sin(s * 0.45) * 0.28;
        b.head.rotation.x = 0.06 + Math.sin(s * 0.8) * 0.04;
      }
      b.eyes.scale.y = s % 4.3 < 0.12 ? 0.15 : 1;
      b.bulb.scale.setScalar(1 + Math.sin(s * 3) * 0.12);
    }
  }
  function loop() {
    raf = 0;
    // điện thoại: vẽ 30 hình/giây cho mát máy (trừ lúc đang xoay, lướt camera)
    if (!(small && (odd = !odd) && !drag?.moved && !pinch && !settling() && !ceoBusy())) {
      const dt = Math.min(clock.getDelta(), 0.1);
      if (!still) {
        animate(clock.elapsedTime, dt);
        spent += dt;
        if (++frames === 60 && spent / 60 > 0.05) still = true;
      }
      if (mode !== "out") stepCeo(dt); // bot CEO đi khi khách bấm, kể cả máy chậm, giảm chuyển động
      render(dt);
    }
    if ((!still || settling() || ceoBusy()) && visible && !document.hidden) raf = requestAnimationFrame(loop);
  }
  function kick() {
    if (!raf) raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(stage);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });

  // vẽ hình đầu tiên rồi mới bỏ ảnh chờ
  animate(0, 0); // tư thế đứng yên khi giảm chuyển động
  renderer.shadowMap.needsUpdate = true;
  new ResizeObserver(resize).observe(stage);
  resize();
  stage.classList.remove("is-loading");
  kick();

  // ---------- hình vẽ bằng canvas (không có chữ, trừ nhãn ngày, LIVE, 12.12) ----------
  function cv(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    return c;
  }
  function rr(g, x, y, w, h, r, fill) {
    g.beginPath();
    g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
    if (fill) { g.fillStyle = fill; g.fill(); }
  }
  function lines(g, x, y, ws, gap = 16, c = "rgba(20,40,80,.16)") { ws.forEach((w, i) => rr(g, x, y + i * gap, w, 7, 3, c)); }
  function woodCanvas() {
    return cv(512, 512, (g) => {
      const rows = 8, rh = 64;
      for (let r = 0; r < rows; r++) {
        let x = -((r * 97) % 220);
        while (x < 512) {
          const w = 170 + ((r * 53 + x * 7) % 150);
          g.fillStyle = `hsl(33, 44%, ${76 + ((r * 7 + w) % 7) - 3}%)`;
          g.fillRect(x, r * rh, w, rh);
          g.fillStyle = "rgba(120,80,40,.2)";
          g.fillRect(x, r * rh, 2, rh);
          x += w;
        }
        g.fillStyle = "rgba(120,80,40,.24)";
        g.fillRect(0, r * rh, 512, 2);
      }
      for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(140,95,50,${Math.random() * 0.06})`;
        g.fillRect(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 70, 1);
      }
    });
  }
  function slatCanvas() {
    return cv(256, 64, (g, w, h) => {
      g.fillStyle = "#ead8bb"; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { g.fillStyle = "rgba(110,75,40,.28)"; g.fillRect(x, 0, 3, h); }
    });
  }
  function glowCanvas() {
    return cv(128, 128, (g, w) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.35, "rgba(255,255,255,.35)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r; g.fillRect(0, 0, w, w);
    });
  }
  function dashCanvas() {
    return cv(64, 8, (g) => {
      const l = g.createLinearGradient(0, 0, 64, 0);
      l.addColorStop(0, "rgba(255,255,255,0)");
      l.addColorStop(0.7, "rgba(255,255,255,.9)");
      l.addColorStop(0.78, "rgba(255,255,255,0)");
      g.fillStyle = l; g.fillRect(0, 0, 64, 8);
    });
  }
  function moodCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#f6f8fc"; g.fillRect(0, 0, w, h);
      [["#ff7a59", "#ffb36b"], ["#2f8cff", "#5bd0ff"], ["#1ed6c4", "#8ff0d8"], ["#7d7cff", "#c3b8ff"]].forEach(([a, b], i) => {
        const x = 20 + i * 123, y = 34;
        const l = g.createLinearGradient(x, y, x + 110, y + 230);
        l.addColorStop(0, a); l.addColorStop(1, b);
        rr(g, x, y, 108, 232, 10, l);
        g.fillStyle = "rgba(255,255,255,.9)";
        g.font = "700 34px 'Barlow Condensed', sans-serif";
        g.fillText("12.12", x + 14, y + 58);
        rr(g, x + 14, y + 150, 80, 50, 8, "rgba(255,255,255,.55)");
        g.fillRect(x + 14, y + 74, 60, 8);
      });
    });
  }
  function videoCanvas() {
    return cv(512, 300, (g, w) => {
      g.fillStyle = "#0c1424"; g.fillRect(0, 0, w, 300);
      const l = g.createLinearGradient(0, 0, w, 180);
      l.addColorStop(0, "#1b3a6b"); l.addColorStop(1, "#1ed6c4");
      rr(g, 96, 18, 320, 170, 8, l);
      g.fillStyle = "rgba(255,255,255,.9)";
      g.beginPath(); g.moveTo(240, 80); g.lineTo(240, 126); g.lineTo(280, 103); g.fill();
      [["#2f8cff", [[20, 120], [150, 90], [250, 140], [400, 90]]], ["#1ed6c4", [[20, 80], [110, 160], [280, 100], [390, 100]]], ["#f2b84b", [[60, 200], [300, 150]]]].forEach(([col, clips], r) => {
        for (const [x, cw] of clips) rr(g, x, 206 + r * 28, cw - 6, 20, 4, col);
      });
      g.fillStyle = "#fff"; g.fillRect(232, 198, 3, 96);
    });
  }
  function calendarCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#2f8cff"; g.fillRect(0, 0, w, 44);
      g.font = "600 20px 'Be Vietnam Pro', sans-serif";
      ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].forEach((d, i) => { g.fillStyle = "#fff"; g.fillText(d, 22 + i * 70, 29); });
      const notes = ["#ffd166", "#8ff0d8", "#c3b8ff", "#ffb3a1", "#9fd0ff"];
      for (let c = 0; c < 7; c++) {
        g.fillStyle = "rgba(20,40,80,.08)"; g.fillRect(70 * c + 69, 44, 1, h);
        for (let r = 0; r < 3; r++) {
          if ((c * 3 + r) % 4 === 3) continue;
          rr(g, 10 + c * 70, 58 + r * 78, 52, 62, 6, notes[(c + r * 2) % notes.length]);
          g.fillStyle = "rgba(0,0,0,.18)";
          g.fillRect(18 + c * 70, 72 + r * 78, 34, 5);
          g.fillRect(18 + c * 70, 84 + r * 78, 24, 5);
        }
      }
    });
  }
  function liveCanvas() {
    return cv(512, 300, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, w, h);
      l.addColorStop(0, "#2a1a3d"); l.addColorStop(1, "#ff7d5c");
      g.fillStyle = l; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.85)";
      g.beginPath(); g.arc(150, 170, 60, Math.PI, 0); g.fill();
      g.beginPath(); g.arc(150, 92, 38, 0, Math.PI * 2); g.fill();
      rr(g, 20, 18, 84, 34, 8, "#ff3b4e");
      g.fillStyle = "#fff"; g.font = "700 22px 'Be Vietnam Pro', sans-serif"; g.fillText("LIVE", 36, 43);
      for (let i = 0; i < 4; i++) { rr(g, 300, 70 + i * 52, 180 - (i % 2) * 40, 38, 12, "rgba(255,255,255,.22)"); rr(g, 314, 84 + i * 52, 90 - (i % 2) * 20, 9, 4, "rgba(255,255,255,.7)"); }
      rr(g, 20, 230, 230, 52, 12, "rgba(255,255,255,.9)");
      rr(g, 32, 242, 28, 28, 6, "#ffb3a1");
      lines(g, 72, 246, [120, 80], 16, "rgba(40,20,60,.35)");
    });
  }
  function chartCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h);
      [["#3fcf9a", 20], ["#3fcf9a", 140], ["#ff6b6b", 260], ["#f5b942", 380]].forEach(([c, x]) => {
        rr(g, x, 18, 110, 56, 10, "#fff");
        rr(g, x + 12, 30, 12, 12, 6, c);
        lines(g, x + 12, 50, [70], 0);
      });
      g.strokeStyle = "rgba(20,40,80,.08)";
      for (let y = 100; y < 290; y += 38) { g.beginPath(); g.moveTo(20, y); g.lineTo(492, y); g.stroke(); }
      [60, 90, 75, 120, 105, 140, 130, 160].forEach((v2, i) => rr(g, 34 + i * 58, 280 - v2, 30, v2, 5, i === 5 ? "#ff6b6b" : "#9fd0ff"));
      g.strokeStyle = "#2f8cff"; g.lineWidth = 4; g.beginPath();
      [200, 185, 192, 160, 168, 140, 128, 110].forEach((y, i) => (i ? g.lineTo(49 + i * 58, y) : g.moveTo(49, y)));
      g.stroke();
    });
  }
  function chatCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#eef3f8"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#3fcf9a"; g.fillRect(0, 0, w, 40);
      g.fillStyle = "#fff"; g.beginPath(); g.arc(26, 20, 11, 0, Math.PI * 2); g.fill();
      rr(g, 48, 15, 120, 10, 5, "rgba(255,255,255,.8)");
      rr(g, 20, 56, 230, 44, 14, "#fff"); lines(g, 34, 68, [180, 120]);
      rr(g, 262, 112, 230, 44, 14, "#2f8cff"); lines(g, 276, 124, [190, 110], 16, "rgba(255,255,255,.75)");
      rr(g, 20, 168, 250, 90, 14, "#fff");
      rr(g, 32, 180, 66, 66, 10, "#ffd166");
      lines(g, 110, 188, [130, 90], 18);
      rr(g, 110, 226, 90, 22, 11, "#3fcf9a");
      rr(g, 340, 262, 152, 28, 14, "#3fcf9a");
    });
  }
  function storeCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#0e1a2e"; g.fillRect(0, 0, w, h);
      ["#ff7d5c", "#1ed6c4", "#4cc3ff"].forEach((c, i) => {
        rr(g, 20 + i * 162, 20, 148, 80, 10, "#16243d");
        rr(g, 34 + i * 162, 34, 40, 10, 5, c);
        rr(g, 34 + i * 162, 58, 90, 22, 6, "rgba(255,255,255,.85)");
      });
      rr(g, 20, 116, 300, 164, 10, "#16243d");
      [50, 80, 64, 110, 96, 130, 120].forEach((v2, i) => rr(g, 40 + i * 40, 262 - v2, 24, v2, 4, "#4cc3ff"));
      rr(g, 334, 116, 158, 164, 10, "#16243d");
      for (let i = 0; i < 4; i++) { rr(g, 348, 132 + i * 36, 22, 22, 5, i === 1 ? "#ffc24b" : "#1ed6c4"); rr(g, 380, 139 + i * 36, 96, 8, 4, "rgba(255,255,255,.35)"); }
    });
  }
  function scheduleCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const y = 20 + i * 68;
        rr(g, 20, y, 472, 56, 12, "#fff");
        rr(g, 34, y + 14, 62, 28, 8, i === 0 ? "#2f8cff" : "#dce8f8");
        g.fillStyle = ["#ffb3a1", "#8ff0d8", "#c3b8ff", "#ffd166"][i]; g.beginPath(); g.arc(130, y + 28, 15, 0, Math.PI * 2); g.fill();
        lines(g, 156, y + 16, [200, 130]);
        if (i === 0) rr(g, 400, y + 16, 76, 24, 12, "#3fcf9a");
      }
    });
  }
  function docCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
      rr(g, 24, 22, 260, 16, 6, "#8f7cff");
      lines(g, 24, 58, [440, 460, 410, 300], 18);
      rr(g, 24, 140, 464, 82, 10, "#f1eeff");
      rr(g, 24, 140, 6, 82, 3, "#8f7cff");
      lines(g, 44, 156, [380, 400, 260], 18, "rgba(60,40,140,.25)");
      rr(g, 24, 240, 140, 28, 14, "#e6f1fb");
      rr(g, 38, 250, 100, 8, 4, "#2f8cff");
    });
  }
  function tasksCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const y = 18 + i * 54, done = i < 2;
        rr(g, 20, y, 472, 44, 10, "#fff");
        rr(g, 34, y + 11, 22, 22, 6, done ? "#3fcf9a" : "#e3e8f0");
        if (done) { g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(39, y + 22); g.lineTo(44, y + 27); g.lineTo(51, y + 17); g.stroke(); }
        lines(g, 70, y + 18, [180 - i * 12], 0);
        rr(g, 330, y + 17, 140, 10, 5, "#e3e8f0");
        rr(g, 330, y + 17, 140 * [1, 1, 0.6, 0.35, 0.1][i], 10, 5, "#5b6cff");
      }
    });
  }
  function issuesCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#0e1a2e"; g.fillRect(0, 0, w, h);
      ["#ff6b6b", "#ffc24b", "#1ed6c4"].forEach((c, col) => {
        const x = 18 + col * 164;
        rr(g, x, 16, 148, 268, 10, "#16243d");
        rr(g, x + 12, 28, 60, 10, 5, c);
        for (let i = 0; i < 3 - (col === 0 ? 1 : 0); i++) {
          rr(g, x + 10, 52 + i * 74, 128, 62, 8, "#20304d");
          rr(g, x + 20, 64 + i * 74, 90, 8, 4, "rgba(255,255,255,.45)");
          rr(g, x + 20, 80 + i * 74, 60, 8, 4, "rgba(255,255,255,.25)");
          g.fillStyle = c; g.beginPath(); g.arc(x + 122, 98 + i * 74, 7, 0, Math.PI * 2); g.fill();
        }
      });
    });
  }
  function summaryCanvas() {
    return cv(512, 300, (g, w, h) => {
      g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h);
      rr(g, 20, 18, 472, 40, 10, "#2f8cff");
      rr(g, 36, 32, 150, 12, 6, "rgba(255,255,255,.85)");
      const rows = [["#3fcf9a", 1], ["#ffc24b", 0], ["#ff6b6b", 0], ["#4cc3ff", 1], ["#8f7cff", 0]];
      rows.forEach(([c, ok], i) => {
        const y = 70 + i * 44;
        rr(g, 20, y, 472, 36, 9, "#fff");
        rr(g, 32, y + 9, 18, 18, 9, c);
        lines(g, 62, y + 14, [220 - i * 15], 0);
        rr(g, 400, y + 8, 78, 20, 10, ok ? "#e5f8f0" : "#fff4dc");
      });
    });
  }
}
