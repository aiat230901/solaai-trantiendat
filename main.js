// Sola AI landing page · giai đoạn A

// 12 vị trí trong văn phòng AI (giai đoạn B sẽ thay bằng văn phòng 3D)
const ROLES = [
  ["palette", "Nội dung", "Nhân viên thiết kế", "Làm ảnh, ấn phẩm marketing đúng nhận diện thương hiệu"],
  ["clapperboard", "Nội dung", "Editor video", "Dựng video bán hàng từ clip bạn quay, hoặc tạo video không cần quay"],
  ["pen-line", "Nội dung", "Nhân viên content & SEO", "Viết bài, đăng đều trên các kênh và website"],
  ["message-circle", "Bán hàng", "CSKH", "Tư vấn, chốt đơn, chăm sóc lại khách trên fanpage, shop, Zalo"],
  ["store", "Bán hàng", "Chuyên viên vận hành sàn", "Theo dõi gian hàng, đơn hàng, tồn kho, lãi lỗ trên sàn"],
  ["radio", "Bán hàng", "Host livestream", "Lên live bán hàng theo lịch, trả lời bình luận ngay khi khách hỏi"],
  ["megaphone", "Bán hàng", "Nhân viên quảng cáo", "Theo dõi và tối ưu chiến dịch trong ngân sách bạn duyệt"],
  ["handshake", "Phối hợp", "Account", "Chăm sóc khách trong nhóm Zalo, nối khách với đội ngũ của bạn"],
  ["graduation-cap", "Phối hợp", "Chuyên viên tư vấn", "Trả lời câu hỏi chuyên môn theo tài liệu của doanh nghiệp"],
  ["clipboard-list", "Phối hợp", "Admin", "Chốt hạn, nhắc việc, cập nhật tiến độ trong nhóm nội bộ"],
  ["shield-check", "Phối hợp", "QA/QC", "Theo dõi lỗi từ lúc báo đến lúc xử lý xong"],
  ["briefcase", "Điều hành", "Trợ lý giám đốc", "Tóm tắt mọi việc cho bạn mỗi sáng, chờ bạn quyết định"],
];

const rolesEl = document.getElementById("roles");
rolesEl.innerHTML = ROLES.map(([icon, tag, name, job]) => `
  <div class="role">
    <div class="ic"><i data-lucide="${icon}"></i></div>
    <span class="tag">${tag}</span>
    <h4>${name}</h4>
    <p>${job}</p>
  </div>`).join("");

// Biểu tượng
if (window.lucide) window.lucide.createIcons({ attrs: { "stroke-width": 1.8, "aria-hidden": "true" } });

// Hiện dần khi cuộn; các thẻ cùng một hàng/nhóm hiện lần lượt (trễ bỏ sau khi hiện để hiệu ứng rê chuột không bị chậm)
const reveals = document.querySelectorAll(".reveal");
reveals.forEach((el) => {
  const k = [...el.parentElement.children].filter((c) => c.classList.contains("reveal")).indexOf(el);
  if (k > 0) el.style.transitionDelay = Math.min(k, 5) * 90 + "ms";
});
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in"); io.unobserve(e.target);
      setTimeout(() => { e.target.style.transitionDelay = ""; }, 1300);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("in"));
}

// Màn hình "Đội Sola AI của bạn": mỗi agent chạy một luồng làm việc minh họa, tự chuyển agent khi khách chưa bấm
const team = document.getElementById("doi-sola");
if (team) {
  const tabs = [...team.querySelectorAll(".agent")];
  const panels = [...team.querySelectorAll(".apanel")];
  const side = team.querySelector(".side");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const icons = () => window.lucide && window.lucide.createIcons({ attrs: { "stroke-width": 1.8, "aria-hidden": "true" } });
  const steps = (cmd, list, fx = []) => `<div class="cmd"><span class="me">Bạn</span><div class="bub caret" data-s="type" data-t="${cmd}"></div></div>
    <ul class="fsteps">${list.map((x, k) => `<li data-s="step"${fx[k] ? ` data-fx="${fx[k]}"` : ""}><span class="ico"></span>${x}</li>`).join("")}</ul>`;
  const ap = (t, ok) => `<div class="apbar rv" data-ok="${ok}"><span class="t"><i class="pulse wait"></i>${t}</span><span class="b"><button class="btn btn-primary" type="button">Duyệt</button><button class="btn btn-ghost" type="button">Góp ý</button></span></div>`;

  const FLOWS = {
    1: steps("Làm bộ ấn phẩm sale 12.12 cho bộ sưu tập mới",
        ["Đọc nhận diện thương hiệu trong bộ não doanh nghiệp", "Xem các mẫu quảng cáo đang hiệu quả trong ngành", "Lên ý tưởng, dàn trang đủ 4 khổ", "Tự kiểm tra bố cục, màu sắc, logo"]) +
      `<div class="out">
        <div class="bkit rv"><span class="k">Nhận diện thương hiệu</span><i style="background:#f3ede3"></i><i style="background:#6f8f6a"></i><i style="background:#c8714c"></i><span>Font tiêu đề · Logo · Khoảng thở</span></div>
        <div class="designs">
          <figure class="pzw rv" style="--ar:1"><div class="pz pz1" style="--arx:1/1"><span class="lg">● LOGO</span><b>SALE<br>12.12</b><small>Giảm đến 50%</small><i class="dot"></i></div><figcaption>Bài đăng 1:1</figcaption></figure>
          <figure class="pzw rv" style="--ar:.5625"><div class="pz pz2" style="--arx:9/16"><small>Bộ sưu tập mới</small><span class="arch"><i data-lucide="shirt"></i></span><em>Xem ngay</em></div><figcaption>Story 9:16</figcaption></figure>
          <figure class="pzw rv" style="--ar:.8"><div class="pz pz3" style="--arx:4/5"><b>-50%</b><small>Chỉ ngày 12.12</small></div><figcaption>Quảng cáo 4:5</figcaption></figure>
          <figure class="pzw wide rv" style="--ar:1.778"><div class="pz pz4" style="--arx:16/9"><div><small>Mát nhẹ cho ngày hè</small><b>SALE 12.12</b><em>Mua ngay</em></div><span class="half"><i data-lucide="shirt"></i></span></div><figcaption>Banner 16:9</figcaption></figure>
        </div>
      </div>` +
      ap("4 ấn phẩm chờ bạn duyệt", "Đã duyệt · AI chuyển ấn phẩm sang lịch đăng"),
    2: steps("Dựng video 30 giây từ 3 clip này, thêm phụ đề",
        ["Cắt chỗ vấp, ngập ngừng, im lặng", "Viết lời giới thiệu, lồng giọng AI tự nhiên", "Thêm phụ đề, nhạc, chuyển cảnh", "Làm ảnh bìa"], ["fx-cut", "fx-voice", "fx-sub", "fx-cover"]) +
      `<div class="out"><div class="editor">
        <div class="ed-top"><span>Video bán hàng · 9:16</span><span class="ed-cover">✓ Ảnh bìa</span><span class="ed-time"><span class="t1">00:47</span><span class="t2">00:30</span></span></div>
        <div class="ed-body">
          <div class="ed-lb"><span>Hình</span><span>Giọng</span><span>Phụ đề</span><span>Nhạc</span></div>
          <div class="ed-ln">
            <div class="lane"><i class="clip" style="--w:5"></i><i class="cut" style="--w:2">vấp</i><i class="clip" style="--w:6"></i><i class="cut" style="--w:2">im lặng</i><i class="clip" style="--w:5"></i><i class="cut" style="--w:1.5">ngập ngừng</i><i class="clip" style="--w:4"></i></div>
            <div class="lane wave">${Array.from({ length: 48 }, (_, k) => `<i style="--h:${20 + Math.round(70 * Math.abs(Math.sin(k * 1.7) * Math.cos(k * .45)))}%"></i>`).join("")}</div>
            <div class="lane subs"><span>Váy linen mới</span><span>Mát nhẹ cả ngày</span><span>Đặt ngay hôm nay</span></div>
            <div class="lane music"><span>♪ Nhạc nền nhẹ, đúng nhịp dựng</span></div>
            <i class="phd"></i>
          </div>
        </div>
      </div>
      <p class="vnote rv">Không cần quay cũng được: người mẫu ảo giới thiệu sản phẩm thật của bạn, hoặc bản nhân bản AI của chính bạn.</p></div>` +
      ap("Video 30 giây chờ bạn duyệt", "Đã duyệt · video vào lịch đăng"),
    3: steps("Tuần này đăng về bộ sưu tập linen mới",
        ["Lấy thông tin sản phẩm, chính sách từ bộ não doanh nghiệp", "Viết bài theo giọng thương hiệu", "Làm lại đúng khổ cho từng kênh", "Xếp vào lịch đăng tuần"]) +
      `<div class="out"><div class="pcards">
        <div class="pc rv"><div class="hd"><b>Bài đăng fanpage</b><span class="ch-chip">Facebook</span></div><p>Bộ sưu tập linen mới đã về. Mát, nhẹ, mặc cả ngày vẫn thoải mái. Freeship cho đơn đầu tiên tuần này.</p><span class="tags">#linen #thoitranghe #bosuutapmoi</span></div>
        <div class="pc rv"><div class="hd"><b>Kịch bản video ngắn</b><span class="ch-chip">TikTok</span></div><ul><li><b>Mở đầu:</b> 3 cách phối váy linen đi làm, đi chơi</li><li><b>Thân:</b> mỗi cách 5 giây, kèm phụ đề</li><li><b>Kết:</b> bấm giỏ hàng để chọn size</li></ul></div>
        <div class="pc gg rv"><div class="hd"><b>Bài website</b><span class="ch-chip">Google</span></div><div class="url">website của bạn › blog</div><div class="gt">Chọn váy linen đi làm: size, màu và cách giữ form</div><div class="sn">Câu khách hay hỏi trên fanpage được gom lại thành bài viết.</div><div class="seo"><span>Từ khóa: váy linen đi làm</span><span>✓ Chuẩn SEO</span></div></div>
      </div>
      <div class="week rv">${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d, i) => `<div><b>${d}</b>${["Facebook", "TikTok", "Website", "Facebook", "TikTok", "Facebook", "TikTok"][i]}</div>`).join("")}</div></div>` +
      ap("Lịch đăng 7 bài chờ bạn duyệt", "Đã duyệt · AI đăng đúng lịch"),
    4: `<div class="chans"><span>Fanpage</span><span>Zalo</span><span>TikTok Shop</span><span class="on">Shopee</span></div>
      <div class="chat"><div class="chat-h"><i class="pulse"></i><b>Shopee · Khách: chị Mai</b><span class="ch-chip">AI đang trực</span></div><div class="chat-b">
        <div class="msg kh rv" data-d="500">Váy linen xanh còn size M không shop?</div>
        <div class="msg ai rv" data-s="ai"><small>AI tư vấn</small>Dạ còn ạ. Chị cao và nặng khoảng bao nhiêu để em chọn size chuẩn nhé?</div>
        <div class="msg kh rv" data-d="900">1m58, 50kg em ơi</div>
        <div class="msg ai rv" data-s="ai"><small>AI tư vấn</small>Size M vừa đẹp chị ạ. Em gửi chị sản phẩm:<span class="pcard"><span class="pi"><i data-lucide="shirt"></i></span><span><b>Váy linen xanh</b><span class="sz">S · <u>M</u> · L · Còn hàng</span><span class="lnk">Xem sản phẩm →</span></span></span></div>
        <div class="msg kh rv" data-d="1000">Ok lấy 2 cái nhé</div>
        <div class="msg ai rv" data-s="ai"><small>AI tư vấn</small>Em đã lên đơn 2 váy size M cho chị, giao trong 2–3 ngày ạ.</div>
        <div class="order rv">✓ Đã lên đơn · đã đẩy sang đơn vị vận chuyển</div>
        <div class="msg kh rv" data-d="900">Có giảm thêm cho chị không em?</div>
      </div></div>` +
      ap("Khách xin giảm giá · AI chờ bạn duyệt voucher", "Đã duyệt · AI gửi voucher cho khách"),
    5: `<div class="report"><div class="rh"><i data-lucide="sun"></i>Báo cáo 8:00 sáng · 3 gian hàng</div>
      ${[["trending-down", "Doanh thu hôm qua", "Giảm so với cùng kỳ tuần trước", "18,4 triệu · ↓12%", 1],
         ["package", "Đơn chờ gửi", "5 đơn sắp trễ hạn", "23 đơn", 1],
         ["star", "Đánh giá chưa trả lời", "AI đã soạn sẵn câu trả lời", "7", 0],
         ["boxes", "Sắp hết hàng", "Áo sơ mi linen size M", "còn 6", 1],
         ["wallet", "Lãi thật sau phí sàn", "Theo từng sản phẩm", "Áo 31% · Váy 18%", 0]]
        .map(([ic, a, n, v, w]) => `<div class="rline rv${w ? " warn" : ""}" data-d="450"><i data-lucide="${ic}"></i><span>${a}<span class="n">${n}</span></span><span class="v">${v}</span></div>`).join("")}
      </div>` +
      ap("Đề xuất khuyến mãi váy linen, kèm lý do · chờ bạn duyệt", "Đã duyệt · AI cài khuyến mãi trên sàn"),
    7: steps("Quảng cáo tin nhắn, 300 nghìn mỗi ngày, nữ 25–40, Hà Nội",
        ["Chọn mục tiêu: tin nhắn", "Soạn đối tượng và 3 mẫu nội dung", "Tạo chiến dịch ở trạng thái tạm dừng để bạn xem"]) +
      `<div class="out camp">
        <div class="ccard rv"><div class="k">Chiến dịch mới <span class="paused">Tạm dừng</span></div><ul><li>Mục tiêu: <b>Tin nhắn</b></li><li>Ngân sách: <b>300.000đ/ngày</b></li><li>Đối tượng: <b>Nữ 25–40, Hà Nội</b></li><li>Mẫu nội dung: <b>3 mẫu</b></li></ul></div>
        <div class="ccard alert rv" data-d="1200"><div class="k"><i class="pulse wait"></i>Cảnh báo 14:20</div><ul><li><b>Nhóm B</b> đã tiêu 180.000đ, chưa có tin nhắn nào</li><li>Nhóm A: chi phí mỗi tin nhắn trong mục tiêu</li><li>Đề xuất: <b>tắt nhóm B</b>, giữ ngân sách cho nhóm A</li></ul></div>
      </div>` +
      ap("Bật chiến dịch và tắt nhóm B · chờ bạn duyệt", "Đã duyệt · AI theo dõi tiếp, báo lại sau 3 ngày"),
  };

  let cur = 0, run = 0, auto = true, visible = false, pending = false, timer;
  // Giảm chuyển động: vẫn hiện từng bước theo nhịp (đó là nội dung chính), chỉ bỏ hiệu ứng di chuyển trong CSS
  const wait = (ms, id) => new Promise((r) => setTimeout(() => r(id === run), ms));

  async function play(p, id) {
    for (const el of p.querySelectorAll("[data-s], .rv, .more")) {
      const s = el.dataset.s || "show", d = +(el.dataset.d || 0);
      if (s === "type") {
        const t = el.dataset.t;
        if (reduce) el.textContent = t;
        else for (const ch of t) { el.textContent += ch; if (!(await wait(26, id))) return; }
        el.classList.remove("caret");
      } else if (s === "step") {
        el.className = "doing"; if (!(await wait(d || 800, id))) return; el.className = "done";
        if (el.dataset.fx) el.closest(".stage").classList.add(el.dataset.fx);
      } else if (s === "ai") {
        const t = document.createElement("div"); t.className = "typing"; t.innerHTML = "<i></i><i></i><i></i>";
        el.before(t); if (!(await wait(reduce ? 700 : 1000, id))) return; t.remove();
        el.classList.add("show");
      } else {
        if (!(await wait(d || 220, id))) return; el.classList.add("show");
      }
    }
    await wait(1600, id);
  }

  async function select(i, focus) {
    cur = i; const id = ++run; clearTimeout(timer); pending = false;
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => p.classList.toggle("on", k === i));
    if (focus) tabs[i].focus();
    if (side.scrollWidth > side.clientWidth) side.scrollTo({ left: tabs[i].offsetLeft - side.offsetLeft - 12, behavior: reduce ? "auto" : "smooth" });
    const p = panels[i], n = p.dataset.flow, stage = p.querySelector(".stage");
    if (FLOWS[n]) { stage.className = "stage"; stage.innerHTML = FLOWS[n]; icons(); }
    p.querySelector(".more").classList.remove("show"); // chọn lại agent thì phần "làm được gì" hiện lại sau thanh duyệt
    await play(p, id);
    if (id === run && auto) timer = setTimeout(next, reduce ? 6000 : 4000);
  }
  function next() { if (!auto) return; if (!visible) { pending = true; return; } select((cur + 1) % tabs.length); }

  team.classList.add("ready");
  side.addEventListener("click", (e) => { const t = e.target.closest(".agent"); if (t) { auto = false; select(tabs.indexOf(t)); } });
  side.addEventListener("keydown", (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (step) { e.preventDefault(); auto = false; select((cur + step + tabs.length) % tabs.length, true); }
  });
  team.addEventListener("pointerdown", () => { auto = false; clearTimeout(timer); });
  team.addEventListener("click", (e) => {
    const ok = e.target.closest(".apbar .btn-primary");
    if (ok) { const bar = ok.closest(".apbar"); bar.classList.add("ok"); bar.querySelector(".t").textContent = "✓ " + bar.dataset.ok; bar.querySelector(".b").remove(); }
  });

  // #khoi-1 … #khoi-5, #khoi-7 (văn phòng 3D, liên kết ngoài) mở đúng agent; #khoi-6, #khoi-8 là mục riêng, trình duyệt tự cuộn tới
  const fromHash = () => {
    const k = panels.findIndex((p) => "#" + p.id === location.hash);
    if (k >= 0) { started = true; auto = false; select(k); team.scrollIntoView({ block: "start" }); }
  };
  let started = false; // đã chạy agent đầu tiên hay chưa; mở bằng #khoi-N thì không quay về agent 1
  window.addEventListener("hashchange", fromHash);
  fromHash();
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !started) { started = true; select(0); }
    else if (visible && pending) next();
  }, { threshold: 0.25 }).observe(team);
}

// Mục AI Livestream: 2 video tự chạy khi nằm trong khung nhìn (vẫn chạy ở chế độ giảm chuyển động vì video là dẫn chứng chính, có nút dừng);
// số doanh thu chạy lên một lần, chế độ giảm chuyển động thì hiện sẵn số cuối
const live = document.getElementById("khoi-6");
if (live && "IntersectionObserver" in window) {
  const vids = live.querySelectorAll("video");
  new IntersectionObserver(([e]) => vids.forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())), { threshold: 0.3 })
    .observe(live.querySelector(".live-vids"));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const nums = live.querySelectorAll("[data-n]");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      (function tick(t) {
        const k = Math.min(1, (t - t0) / 1600), f = 1 - Math.pow(1 - k, 3);
        nums.forEach((el) => { el.textContent = Math.round(+el.dataset.n * f).toLocaleString("vi-VN"); });
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: 0.4 });
    io.observe(live.querySelector(".lr-grid"));
  }
}

// Thẻ nổi lên, vệt sáng theo chuột (chỉ máy tính có chuột, không bật khi giảm chuyển động)
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FX = ".truth-grid .card, .approach-grid .card, .step, .close-final .card, .rule, .li, .lr";
document.querySelectorAll(FX).forEach((el) => el.classList.add("fx"));
if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest && e.target.closest(".fx");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", e.clientX - r.left + "px");
    el.style.setProperty("--my", e.clientY - r.top + "px");
  }, { passive: true });
}

// Hero: bot Sola và icon lơ lửng quanh ảnh chân dung (trôi, nghiêng là CSS). Ở đây: chớp mắt ngẫu nhiên, nghỉ khi Hero ra khỏi khung nhìn,
// và trên máy tính có chuột thì dịch nhẹ theo con trỏ (vật ở gần dịch nhiều hơn vật ở xa), mắt bot nhìn theo con trỏ.
const orbit = document.querySelector(".hero-photo");
if (orbit && orbit.querySelector(".orb")) {
  let seen = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; orbit.classList.toggle("off", !seen); }).observe(orbit);
  orbit.querySelectorAll(".eyes").forEach((eyes) => {
    (function blink() {
      setTimeout(() => {
        if (seen && eyes.animate) eyes.animate({ transform: ["scaleY(1)", "scaleY(.08)", "scaleY(1)"] }, { duration: 180, iterations: Math.random() < 0.2 ? 2 : 1 });
        blink();
      }, 1800 + Math.random() * 4200);
    })();
  });
  if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const hero = orbit.closest(".hero"), orbs = [...orbit.querySelectorAll(".orb")], faces = [...orbit.querySelectorAll(".face")];
    const lim = (v) => Math.max(-1, Math.min(1, v));
    let raf = 0;
    hero.addEventListener("pointermove", (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = orbit.getBoundingClientRect(), fr = faces.map((f) => f.ownerSVGElement.getBoundingClientRect());
        const nx = lim((e.clientX - r.left - r.width / 2) / 520), ny = lim((e.clientY - r.top - r.height / 2) / 420);
        orbs.forEach((o) => { const d = +o.dataset.d * 14; o.style.translate = `${(nx * d).toFixed(1)}px ${(ny * d).toFixed(1)}px`; });
        faces.forEach((f, i) => {
          const x = e.clientX - fr[i].left - fr[i].width / 2, y = e.clientY - fr[i].top - fr[i].height / 2, k = 4 / Math.max(120, Math.hypot(x, y));
          f.style.translate = `${(x * k).toFixed(1)}px ${(y * k).toFixed(1)}px`;
        });
      });
    }, { passive: true });
    hero.addEventListener("pointerleave", () => [...orbs, ...faces].forEach((el) => { el.style.translate = ""; }));
  }
}

// Mục 5 (nhật ký cập nhật) và mục 6 (lộ trình 5 bước): đường ray nối các mốc, thanh sáng chạy theo độ cuộn,
// mốc nào thanh sáng chạy tới thì sáng lên. Giảm chuyển động: sáng sẵn hết.
const rails = [
  { box: document.querySelector(".uwrap"), nodes: ".unode", items: ".uitem", cls: "on" },
  { box: document.querySelector(".roadmap"), nodes: ".step .no", items: ".step", cls: "lit" },
].filter((r) => r.box);
rails.forEach((r) => { r.rail = r.box.querySelector(".urail, .road"); r.box.classList.add("ready"); });
// vị trí mốc tính bằng offset (bỏ qua hiệu ứng trượt lên khi hiện, để đường ray luôn đi qua tâm mốc)
const offsetIn = (el, box) => { let x = 0, y = 0; for (let e = el; e && e !== box; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; };
function layoutRail(r) {
  const c = [...r.box.querySelectorAll(r.nodes)].map((n) => { const [x, y] = offsetIn(n, r.box); return [x + n.offsetWidth / 2, y + n.offsetHeight / 2]; });
  const [x0, y0] = c[0], [x1, y1] = c[c.length - 1];
  r.v = Math.abs(y1 - y0) > Math.abs(x1 - x0); // điện thoại, mục 5: dọc; mục 6 trên máy tính: ngang
  r.rail.classList.toggle("v", r.v);
  Object.assign(r.rail.style, r.v
    ? { left: x0 - 1 + "px", top: y0 + "px", width: "2px", height: y1 - y0 + "px" }
    : { left: x0 + "px", top: y0 - 1 + "px", height: "2px", width: x1 - x0 + "px" });
  r.stops = c.map(([x, y]) => (r.v ? (y - y0) / (y1 - y0 || 1) : (x - x0) / (x1 - x0 || 1)));
}
function paintRails() {
  railTick = false;
  rails.forEach((r) => {
    layoutRail(r);
    const q = r.rail.getBoundingClientRect(), H = innerHeight;
    // dọc: thanh sáng chạy tới vạch 70% màn hình; ngang: chạy hết khi khối đi từ 85% lên 40% màn hình
    const raw = still ? 1 : r.v ? (H * 0.7 - q.top) / (q.height || 1) : (H * 0.85 - q.top) / (H * 0.45);
    r.rail.style.setProperty("--p", Math.max(0, Math.min(1, raw)));
    r.box.querySelectorAll(r.items).forEach((el, k) => el.classList.toggle(r.cls, raw >= r.stops[k] - 0.02));
  });
}
let railTick = false;
const railQueue = () => { if (!railTick) { railTick = true; requestAnimationFrame(paintRails); } };
if (rails.length) {
  addEventListener("scroll", railQueue, { passive: true });
  addEventListener("resize", railQueue);
  addEventListener("load", railQueue);
  railQueue();
}
