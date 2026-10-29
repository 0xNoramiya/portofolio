(() => {
  // Banjarmasin keeps WITA (UTC+8) all year; the markup's "UTC+8" stands in until the first tick.
  const clock = document.querySelector(".clock");
  const time = clock.querySelector(".clock-time");
  const periods = clock.querySelectorAll("[data-period]");
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  const tick = () => {
    const parts = Object.fromEntries(
      format.formatToParts(new Date()).map((part) => [part.type, part.value]),
    );
    time.textContent = `${parts.hour}:${parts.minute}:${parts.second}`;
    periods.forEach((period) =>
      period.classList.toggle(
        "is-now",
        period.dataset.period === parts.dayPeriod.toUpperCase(),
      ),
    );
  };
  tick();
  // Align to the second boundary so the display never lags the wall clock by most of a second.
  setTimeout(() => {
    tick();
    setInterval(tick, 1000);
  }, 1000 - (Date.now() % 1000));

  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const select = (tab) => {
    tabs.forEach((other) => {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      other.tabIndex = selected ? 0 : -1;
      document.getElementById(other.getAttribute("aria-controls")).hidden =
        !selected;
    });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      const next = tabs[(index + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  document.querySelector("#year").textContent = new Date().getFullYear();

  console.log(
    "%cYOU OPENED DEVTOOLS.%c\nGood instinct. There is a flag on this site.\nStage 1 of 4: auditors start with the headers.",
    "font: 600 12px monospace; color: #1c2715; background: #c6f18b; padding: 2px 6px",
    "font: 12px monospace; color: #8b8b84",
  );
})();
