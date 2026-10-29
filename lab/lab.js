(() => {
  // A constant-product pool with no fee, written for this page. It is not Revert Finance's code.
  // BigInt division truncates toward zero, exactly like Solidity's uint256 division.
  const INITIAL_IN = 100_000_000n; // 1,000,000 GUSD at 2 decimals
  const INITIAL_OUT = 10n ** 24n; // 1,000,000 DAI at 18 decimals
  const BATCH = 100;
  // The flag XOR SHA-512 of the answer's decimal string: only the right answer decrypts it.
  const CIPHERTEXT =
    "e1b13cfe2f9188e39e82c81352549ac11931b0f5c975580870674290d06f03d27770f801";
  const FLAG_SHAPE = /^kudaliar\{[a-z0-9_]+\}$/;

  const $ = (selector) => document.querySelector(selector);
  const grid = $(".lab-grid");
  const figure = $(".lab-figure");
  const amountInput = $("#amount-out");
  const amountHint = $("#amount-hint");
  const fixToggle = $("#fix-toggle");
  const readout = $("#readout");
  const answerInput = $("#answer");
  const result = $("#check-result");

  let pool;
  let roundUp = false;
  let quoteTimer;

  const resetPool = () => {
    pool = {
      reserveIn: INITIAL_IN,
      reserveOut: INITIAL_OUT,
      taken: 0n,
      paid: 0n,
      swaps: 0,
      free: 0,
    };
  };

  const getAmountIn = (amountOut) => {
    const numerator = amountOut * pool.reserveIn;
    const denominator = pool.reserveOut - amountOut;
    const exact = numerator % denominator === 0n;
    const amountIn = roundUp
      ? (numerator + denominator - 1n) / denominator
      : numerator / denominator;
    return { amountIn, exact };
  };

  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const formatUnits = (value, decimals, minFraction = 0) => {
    const base = 10n ** BigInt(decimals);
    const fraction = (value % base)
      .toString()
      .padStart(decimals, "0")
      .replace(/0+$/, "")
      .padEnd(minFraction, "0");
    return group((value / base).toString()) + (fraction ? "." + fraction : "");
  };
  const dai = (wei) => `${formatUnits(wei, 18)} DAI`;
  const gusd = (units) => `${formatUnits(units, 2, 2)} GUSD`;
  const units = (value) => `${value} ${value === 1n ? "unit" : "units"}`;
  const setText = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };

  // Digits only; spaces and Solidity-style underscores are ignored.
  const parseWei = (text) => {
    const compact = text.replace(/[\s_]/g, "");
    if (!compact) return { error: "Enter an amount in wei." };
    // The pool holds 25 digits of wei; anything far longer is a typo, and BigInt of a
    // six-figure digit string stalls or throws.
    if (/^\d{41,}$/.test(compact)) return { error: "That is more wei than exists." };
    if (/^\d+$/.test(compact)) return { value: BigInt(compact) };
    if (/^\d*\.\d*$/.test(compact))
      return {
        error:
          "Wei is a whole number, so no decimal point. 0.005 DAI is 5000000000000000 wei.",
      };
    if (/^[\d,]+$/.test(compact)) return { error: "Leave out the commas." };
    if (compact.startsWith("-")) return { error: "Amounts can’t be negative." };
    const exponent = compact.match(/^(\d{1,40})e(\d{1,2})$/i);
    if (exponent)
      return {
        error: `Write it out in full: ${compact} is ${BigInt(exponent[1]) * 10n ** BigInt(exponent[2])}.`,
      };
    return { error: "Digits only, 0 to 9." };
  };

  const setHint = (input, hint, message, isError) => {
    setText(hint, message);
    if (isError) {
      hint.dataset.tone = "error";
      input.setAttribute("aria-invalid", "true");
    } else {
      delete hint.dataset.tone;
      input.removeAttribute("aria-invalid");
    }
  };

  const readAmount = () => {
    const parsed = parseWei(amountInput.value);
    let error = parsed.error;
    if (!error && parsed.value === 0n)
      error = "amountOut must be at least 1 wei.";
    if (!error && parsed.value >= pool.reserveOut)
      error = `The pool holds ${pool.reserveOut} wei (${dai(pool.reserveOut)}). Ask for less.`;
    setHint(
      amountInput,
      amountHint,
      error ?? `= ${dai(parsed.value)}`,
      Boolean(error),
    );
    return error ? { error } : parsed;
  };

  const setReadout = (state, heading, detail) => {
    readout.dataset.state = state;
    setText($("#readout-state"), heading);
    setText($("#readout-detail"), detail);
  };
  const showCost = ({ amountIn, exact }, detail) => {
    let how = roundUp ? "paid, rounded up" : "paid, rounded down";
    if (amountIn === 0n) how = "free output";
    else if (exact) how = "paid, exact";
    setReadout(
      amountIn === 0n ? "free" : "paid",
      `amountIn = ${amountIn} GUSD ${amountIn === 1n ? "unit" : "units"} — ${how}`,
      detail,
    );
  };

  // The figure only ever shows the swap the readout reports; a fresh quote clears it.
  const setFigure = (state) => {
    figure.dataset.state = state;
    figure.classList.remove("is-lifting");
    if (state !== "free") return;
    figure.getBoundingClientRect(); // flush styles so every free swap replays the lift
    figure.classList.add("is-lifting");
  };

  const quote = (lead = "") => {
    clearTimeout(quoteTimer);
    setFigure("idle");
    const amount = readAmount();
    if (amount.error) {
      setReadout("error", "No quote", amount.error);
      return;
    }
    const out = amount.value;
    showCost(
      getAmountIn(out),
      `${lead}Quote for ${out} wei (${dai(out)}) on the current pool.`,
    );
  };

  const renderPool = () => {
    setText($("#reserve-in-raw"), `${pool.reserveIn} units`);
    setText($("#reserve-in-human"), gusd(pool.reserveIn));
    setText($("#reserve-out-raw"), `${pool.reserveOut} wei`);
    setText($("#reserve-out-human"), dai(pool.reserveOut));
    setText($("#taken-human"), dai(pool.taken));
    setText($("#taken-raw"), `${pool.taken} wei`);
    setText($("#paid-human"), gusd(pool.paid));
    setText($("#paid-raw"), units(pool.paid));
    setText($("#swap-count"), `${pool.swaps} executed · ${pool.free} free`);
  };

  const swap = (count) => {
    clearTimeout(quoteTimer);
    const amount = readAmount();
    if (amount.error) {
      setReadout("error", "No swap", amount.error);
      return;
    }
    const out = amount.value;
    let done = 0;
    let free = 0;
    let paid = 0n;
    let last;
    while (done < count && out < pool.reserveOut) {
      last = getAmountIn(out);
      pool.reserveIn += last.amountIn;
      pool.reserveOut -= out;
      pool.taken += out;
      pool.paid += last.amountIn;
      pool.swaps += 1;
      paid += last.amountIn;
      done += 1;
      if (last.amountIn === 0n) free += 1;
    }
    pool.free += free;
    const taken = out * BigInt(done);
    let detail =
      done === 1
        ? "Swapped once: "
        : `Swapped ${done} times, ${free === done ? "all free" : free === 0 ? "all paid" : `${free} free and ${done - free} paid`}: `;
    detail += `${taken} wei (${dai(taken)}) out for ${units(paid)} (${gusd(paid)}) in.`;
    if (done < count)
      detail += ` Stopped early: the pool can’t cover another ${dai(out)}.`;
    showCost(last, detail);
    setFigure(last.amountIn === 0n ? "free" : "paid");
    renderPool();
    readAmount();
  };

  $("#swap-form").addEventListener("submit", (event) => {
    event.preventDefault();
    swap(1);
  });
  $("#swap-many").addEventListener("click", () => swap(BATCH));
  amountInput.addEventListener("input", () => {
    readAmount();
    clearTimeout(quoteTimer);
    quoteTimer = setTimeout(quote, 350);
  });
  fixToggle.addEventListener("click", () => {
    roundUp = !roundUp;
    fixToggle.setAttribute("aria-pressed", String(roundUp));
    grid.dataset.fix = roundUp ? "on" : "off";
    quote(
      roundUp
        ? "Fix applied: division now rounds up. "
        : "Fix removed: division rounds down again. ",
    );
  });
  $("#reset").addEventListener("click", () => {
    resetPool();
    renderPool();
    quote("Pool reset to 1,000,000.00 GUSD and 1,000,000 DAI; totals cleared. ");
  });

  const ciphertext = Uint8Array.from(CIPHERTEXT.match(/../g), (byte) =>
    parseInt(byte, 16),
  );
  const decrypt = async (answer) => {
    const key = new Uint8Array(
      await crypto.subtle.digest("SHA-512", new TextEncoder().encode(answer)),
    );
    return new TextDecoder().decode(
      ciphertext.map((byte, index) => byte ^ key[index]),
    );
  };
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const checkIcon = () => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-check");
    svg.append(use);
    return svg;
  };

  $("#check-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const parsed = parseWei(answerInput.value);
    if (parsed.error) {
      answerInput.setAttribute("aria-invalid", "true");
      result.replaceChildren(element("p", "lab-miss", parsed.error));
      return;
    }
    if (!window.crypto?.subtle) {
      result.replaceChildren(
        element("p", "lab-miss", "The check needs this page served over https."),
      );
      return;
    }
    const flag = await decrypt(parsed.value.toString());
    if (!FLAG_SHAPE.test(flag)) {
      result.replaceChildren(
        element(
          "p",
          "lab-miss",
          "Not quite. Check whether amountOut + 1 still costs nothing.",
        ),
      );
      return;
    }
    const accepted = element("p", "lab-accepted");
    accepted.append(checkIcon(), "Accepted · Informational.");
    // Offer line breaks after underscores so a narrow chip never strands the brace.
    const chip = element("code", "lab-flag");
    flag.split("_").forEach((part, index, parts) => {
      if (index === parts.length - 1) return chip.append(part);
      chip.append(part + "_", document.createElement("wbr"));
    });
    const flagLine = element("p");
    flagLine.append(chip);
    const writeup = element("a", "", "Send a three-line writeup");
    writeup.href = "mailto:rhaikal91@gmail.com?subject=Lab%20solve";
    const thanks = element("p");
    const list = element("a");
    list.href = "/thanks.txt";
    list.append(element("code", "", "/thanks.txt"));
    thanks.append(writeup, " and I’ll add you to ", list, ".");
    result.replaceChildren(accepted, flagLine, thanks);
  });
  answerInput.addEventListener("input", () =>
    answerInput.removeAttribute("aria-invalid"),
  );

  resetPool();
  renderPool();
  quote();
  // The buttons ship disabled so a page without this script never submits into the CSP.
  for (const button of grid.querySelectorAll("button:disabled"))
    button.disabled = false;
})();
