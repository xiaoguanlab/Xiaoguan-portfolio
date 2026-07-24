const terminalLines = [
  { kind: "cmd", text: "booting xiaoguan-os..." },
  { kind: "blank", text: "" },
  { kind: "output", text: "opening the jar..." },
  { kind: "output", text: "loading ideas..." },
  { kind: "output", text: "loading operation cases..." },
  { kind: "output", text: "loading ai workflows..." },
  { kind: "blank", text: "" },
  { kind: "output", text: "hi, 我是小罐。" },
  { kind: "output", text: "这里装着一些内容、项目、复盘和工作流。" },
  { kind: "blank", text: "" },
  { kind: "progress" },
  { kind: "cmd", text: "welcome to xiaoguan-os :)", cursor: true }
];

const bootScreen = document.getElementById("bootScreen");
const terminal = document.getElementById("terminalLines");
const skipBoot = document.getElementById("skipBoot");
const desktop = document.getElementById("desktop");
const windowLayer = document.getElementById("windowLayer");
const clock = document.getElementById("clock");
let zIndex = 100;
let offset = 0;
let bootDone = false;

const wallpaperImages = [
  "assets/wallpaper-xiaoguan-main.jpg"
];

function setRandomWallpaper() {
  const image = wallpaperImages[Math.floor(Math.random() * wallpaperImages.length)];
  desktop.style.setProperty("--wallpaper-image", `url("${image}")`);
}

function renderTerminal() {
  let delay = 250;
  terminalLines.forEach((line) => {
    const row = document.createElement("div");
    row.className = `term-line ${line.kind}`;
    if (line.kind === "cmd") {
      row.innerHTML = `<span class="prompt">xiaoguan@jar ~ % </span><span class="cmd">${line.text}</span>${line.cursor ? '<span class="cursor"></span>' : ""}`;
      delay += 480;
    } else if (line.kind === "progress") {
      row.innerHTML = `<span class="progress" aria-live="polite">[------------] 0%</span>`;
      const progressDelay = delay;
      setTimeout(() => animateProgress(row.querySelector(".progress")), progressDelay + 80);
      delay += 1700;
    } else if (line.kind === "blank") {
      row.innerHTML = "&nbsp;";
      delay += 160;
    } else {
      row.innerHTML = `<span class="output">${line.text}</span>`;
      delay += 320;
    }
    terminal.appendChild(row);
    setTimeout(() => row.classList.add("visible"), delay);
  });
  setTimeout(finishBoot, delay + 900);
}

function animateProgress(progressEl) {
  const totalBlocks = 12;
  const duration = 1350;
  const start = performance.now();
  function frame(now) {
    const elapsed = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - elapsed, 3);
    const percent = Math.round(eased * 100);
    const filled = Math.round((percent / 100) * totalBlocks);
    const bar = "#".repeat(filled) + "-".repeat(totalBlocks - filled);
    progressEl.textContent = `[${bar}] ${String(percent).padStart(3, " ")}%`;
    if (elapsed < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function finishBoot() {
  if (bootDone) return;
  bootDone = true;
  bootScreen.classList.add("done");
}

function updateClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function createChrome(win, key) {
  const chrome = document.createElement("div");
  chrome.className = "window-chrome";
  chrome.innerHTML = `
    <div class="traffic">
      <button class="close" aria-label="关闭窗口"></button>
      <button class="min" aria-label="最小化窗口"></button>
      <button class="max" aria-label="置顶窗口"></button>
    </div>
    <div class="window-title">${win.dataset.title || key}</div>
  `;
  win.prepend(chrome);
  chrome.querySelector(".close").addEventListener("click", () => win.remove());
  chrome.querySelector(".min").addEventListener("click", () => win.style.display = "none");
  chrome.querySelector(".max").addEventListener("click", () => win.style.zIndex = ++zIndex);
  makeDraggable(win, chrome);
}

function openWindow(key) {
  const existing = windowLayer.querySelector(`[data-window-key="${key}"]`);
  if (existing) {
    existing.style.display = "";
    existing.style.zIndex = ++zIndex;
    return;
  }
  const template = document.getElementById(`tpl-${key}`);
  if (!template) return;
  const win = template.content.firstElementChild.cloneNode(true);
  win.dataset.windowKey = key;
  win.style.zIndex = ++zIndex;
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  if (!mobile) {
    win.style.left = `${Math.min(30, 7 + offset * 3)}%`;
    win.style.top = `${Math.min(24, 7 + offset * 3)}%`;
    offset = (offset + 1) % 6;
  }
  createChrome(win, key);
  windowLayer.appendChild(win);
  setupReveal(win);
  setupJarShowcase(win);
  setupContactCard(win);
  win.querySelectorAll("[data-open]").forEach((el) => {
    el.addEventListener("click", (event) => {
      event.preventDefault();
      openWindow(el.dataset.open);
    });
  });
}

function setupContactCard(scope) {
  const copyButtons = scope.querySelectorAll("[data-copy]");
  if (!copyButtons.length) return;
  copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy || "";
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const helper = document.createElement("textarea");
        helper.value = value;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        helper.remove();
      }
      const oldText = button.textContent;
      button.textContent = "copied";
      button.classList.add("copied");
      setTimeout(() => {
        button.textContent = oldText;
        button.classList.remove("copied");
      }, 1100);
    });
  });
}

function setupJarShowcase(scope) {
  const cards = [...scope.querySelectorAll(".jar-story")];
  if (!cards.length) return;
  const track = scope.querySelector(".jar-story-list");

  function activate(card) {
    cards.forEach((item) => item.classList.toggle("active", item === card));
    const color = card.dataset.jarColor || "#F7D867";
    card.style.setProperty("--jar-card-color", color);
  }

  cards.forEach((card) => {
    card.style.setProperty("--jar-card-color", card.dataset.jarColor || "#F7D867");
    card.addEventListener("mouseenter", () => activate(card));
    card.addEventListener("focusin", () => activate(card));
  });
  activate(cards[0]);

  if (!track) return;
  let isDown = false;
  let startX = 0;
  let scrollLeft = 0;
  track.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    isDown = true;
    startX = event.clientX;
    scrollLeft = track.scrollLeft;
    track.classList.add("dragging");
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener("pointermove", (event) => {
    if (!isDown) return;
    event.preventDefault();
    track.scrollLeft = scrollLeft - (event.clientX - startX);
  });
  function stopDrag() {
    isDown = false;
    track.classList.remove("dragging");
  }
  track.addEventListener("pointerup", stopDrag);
  track.addEventListener("pointercancel", stopDrag);
}

function setupReveal(scope) {
  const revealItems = scope.querySelectorAll(".reveal-item");
  if (!revealItems.length) return;
  const scrollRoot = scope.querySelector(".window-body");
  if (!("IntersectionObserver" in window) || !scrollRoot) {
    revealItems.forEach((item) => item.classList.add("revealed"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { root: scrollRoot, threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 70, 280)}ms`;
    observer.observe(item);
  });
}

function makeDraggable(win, handle) {
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let startTop = 0;
  handle.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    if (window.matchMedia("(max-width: 760px)").matches) return;
    startX = event.clientX;
    startY = event.clientY;
    startLeft = win.offsetLeft;
    startTop = win.offsetTop;
    win.style.zIndex = ++zIndex;
    handle.setPointerCapture(event.pointerId);
    const move = (moveEvent) => {
      win.style.left = `${Math.max(8, startLeft + moveEvent.clientX - startX)}px`;
      win.style.top = `${Math.max(8, startTop + moveEvent.clientY - startY)}px`;
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
  });
}

document.querySelectorAll("[data-open]").forEach((el) => {
  el.addEventListener("click", (event) => {
    event.preventDefault();
    openWindow(el.dataset.open);
  });
});

document.addEventListener("click", (event) => {
  if (event.target.closest(".os-window") || event.target.closest(".page-tabs") || event.target.closest(".desktop-icons")) return;
  const star = document.createElement("span");
  star.className = "click-star";
  star.textContent = "*";
  star.style.left = `${event.clientX}px`;
  star.style.top = `${event.clientY}px`;
  document.body.appendChild(star);
  setTimeout(() => star.remove(), 720);
});

skipBoot.addEventListener("click", finishBoot);
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !bootDone) finishBoot();
  if (event.key === "Escape") {
    const topWindow = [...windowLayer.querySelectorAll(".os-window")]
      .filter((win) => win.style.display !== "none")
      .sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
    if (topWindow) topWindow.remove();
  }
});

setRandomWallpaper();
updateClock();
setInterval(updateClock, 1000 * 30);
renderTerminal();
