(() => {
  const $ = (selector) => document.querySelector(selector);
  const menu = $(".menu");
  const setMenu = (open) => menu.setAttribute("aria-expanded", String(open));
  menu.hidden = false;
  matchMedia("(max-width: 740px)").addEventListener("change", () => setMenu(false));
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    setMenu(open);
    if (open) $(".nav a").focus();
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest(".bar")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });

  if (!$(".hero")) return;

  const clock = $(".clock");
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Makassar",
    timeStyle: "medium",
  });
  function tick() {
    clock.textContent = format.format(new Date());
    setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  tick();
  $("#year").textContent = new Date().getFullYear();

  const filters = $(".filters");
  const projects = document.querySelectorAll(".project");
  filters.hidden = false;
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-pressed") === "true") return;
    const category = button.textContent.trim();
    filters.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    let count = 0;
    for (const project of projects) {
      project.hidden =
        category !== "All" && !project.dataset.category.split(" ").includes(category);
      if (!project.hidden) count++;
    }
    $(".also").hidden = category !== "All";
    $("#projects-label sup").textContent = String(count).padStart(2, "0");
    $("#result-count").textContent = count + " projects shown";
  });

  // A podium link can point to a collapsed project hidden by a filter.
  function openProject(project) {
    if (project.hidden) filters.querySelector("button").click();
    project.open = true;
  }
  $("#podiums").addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      openProject(document.getElementById(link.hash.slice(1)));
    }
  });

  // Old finding bookmarks still lead to the audit record.
  function revealEntry() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches(".project")) {
      openProject(target);
      target.querySelector("summary").focus({ preventScroll: true });
    } else if (/^#(?:rf-0[12]|xrpl-0[1-4]|cf-01)$/.test(location.hash)) {
      $("#findings").scrollIntoView({ behavior: "instant" });
    }
  }
  window.addEventListener("hashchange", revealEntry);
  revealEntry();

  const copy = $(".email button");
  if (navigator.clipboard) {
    copy.hidden = false;
    let timer;
    copy.addEventListener("click", async () => {
      const status = $(".email span");
      try {
        await navigator.clipboard.writeText($(".email a").textContent);
        status.textContent = "Email copied";
      } catch {
        status.textContent = "Copy unavailable. Select the address to copy.";
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        status.textContent = "";
      }, 3000);
    });
  }

  const plates = [
    ["Heart", "An engraved heart with red arteries branching into printed circuits"],
    ["Brain", "An engraved brain with red circuit traces following its folds"],
    ["Eye", "An engraved eye with red circuits alongside the optic nerve"],
  ];
  const plate = $(".plate");
  const image = $(".plate img");
  const zoom = $(".zoom");
  const lens = $(".lens");
  const turn = $(".turn");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let magnified = false;
  let x = 0.5,
    y = 0.5;

  // Coordinates are relative to the plate, with the print centered inside it.
  function positionLens() {
    const width = plate.clientWidth;
    const height = plate.clientHeight;
    const diameter = lens.offsetWidth;
    const size = image.offsetWidth * 2.4;
    const half = diameter / 2;
    const cx = Math.max(half, Math.min(x * width, width - half));
    const cy = Math.max(half, Math.min(y * height, height - half));
    lens.style.transform = `translate(${cx - half}px,${cy - half}px)`;
    lens.style.backgroundSize = size + "px";
    lens.style.backgroundPosition = `${half - size / 2 - (x - 0.5) * width * 2.4}px ${half - size / 2 - (y - 0.5) * height * 2.4}px`;
  }
  function magnify(active) {
    magnified = active;
    zoom.setAttribute("aria-pressed", String(active));
    lens.hidden = !active;
    if (active) {
      lens.style.backgroundImage = `url("${image.src}")`;
      positionLens();
    }
  }
  function point(event) {
    const bounds = plate.getBoundingClientRect();
    x = Math.min(0.84, Math.max(0.16, (event.clientX - bounds.left) / bounds.width));
    y = Math.min(0.92, Math.max(0.08, (event.clientY - bounds.top) / bounds.height));
  }
  zoom.hidden = turn.hidden = false;
  function toggleLens(event) {
    const icon = zoom.querySelector("svg").getBoundingClientRect();
    const nearIcon = event.clientX >= icon.left - 14 && event.clientY <= icon.bottom + 14;
    if (nearIcon || (event.type === "click" && !event.detail)) x = y = 0.5;
    else point(event);
    magnify(!magnified);
  }

  // Touch browsers may suppress a click immediately after a swipe.
  let start,
    handledTouch = false;
  zoom.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    start = event.clientX;
    handledTouch = false;
  });
  zoom.addEventListener("pointercancel", () => {
    start = undefined;
  });
  zoom.addEventListener("pointerup", (event) => {
    if (!event.isPrimary || event.pointerType !== "touch" || start === undefined) return;
    const distance = event.clientX - start;
    handledTouch = true;
    start = undefined;
    if (Math.abs(distance) < 24) toggleLens(event);
    else if (!magnified) showPlate(distance > 0 ? -1 : 1);
  });
  zoom.addEventListener("click", (event) => {
    if (!event.detail || !handledTouch) toggleLens(event);
  });
  zoom.addEventListener("pointermove", (event) => {
    if (!magnified) return;
    point(event);
    positionLens();
  });
  zoom.addEventListener("blur", () => magnify(false));
  window.addEventListener("resize", () => {
    if (magnified) positionLens();
  });
  zoom.addEventListener("keydown", (event) => {
    if (event.key === "Escape") magnify(false);
    if (!magnified && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      showPlate(event.key === "ArrowRight" ? 1 : -1);
    }
    if (!magnified || !event.key.startsWith("Arrow")) return;
    event.preventDefault();
    x = Math.min(
      0.86,
      Math.max(0.14, x + ({ ArrowLeft: -0.07, ArrowRight: 0.07 }[event.key] || 0)),
    );
    y = Math.min(0.93, Math.max(0.07, y + ({ ArrowUp: -0.07, ArrowDown: 0.07 }[event.key] || 0)));
    positionLens();
  });

  let request = 0;
  async function showPlate(step) {
    const current = ++request;
    const caption = $("figcaption .micro");
    index = (index + step + plates.length) % plates.length;
    const [name, alt] = plates[index];
    const next = new Image();
    next.src = "assets/plates/" + name.toLowerCase() + ".webp";
    try {
      await next.decode();
    } catch {
      if (request === current) {
        index = plates.findIndex(([, description]) => description === image.alt);
        caption.lastChild.textContent = " Illustration unavailable";
      }
      return;
    }
    if (request !== current) return;
    magnify(false);
    image.src = next.src;
    image.alt = alt;
    caption.firstChild.textContent = "Fig. 0" + (index + 1) + " ";
    caption.lastChild.textContent = " " + name;
    if (!reduced.matches) {
      image.animate(
        [
          { opacity: 0.2, translate: step * 8 + "px" },
          { opacity: 1, translate: "0px" },
        ],
        { duration: 240, easing: "cubic-bezier(.22,1,.36,1)" },
      );
      $(".signal path").animate([{ strokeDashoffset: 170 }, { strokeDashoffset: 0 }], {
        duration: 700,
      });
    }
  }
  turn.firstElementChild.addEventListener("click", () => showPlate(-1));
  turn.lastElementChild.addEventListener("click", () => showPlate(1));

  console.log(
    "%cYOU OPENED DEVTOOLS.%c\nGood instinct. There is a flag on this site.\nStage 1 of 4: auditors start with the headers.",
    "font: 600 12px monospace; color: #171715; background: #ff8065; padding: 2px 6px",
    "font: 12px monospace; color: #8b8b84",
  );
})();
