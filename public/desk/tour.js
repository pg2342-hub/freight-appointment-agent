// A first-visit tour of the desk. It points at the real console; two steps wait for the visitor
// to act (open a thread, open the compose drawer) instead of doing it for them.
(() => {
  const KEY = "desk.toured";
  const $ = (s) => document.querySelector(s);
  const steps = [
    {
      title: "The appointments desk",
      body: "Claude answers a freight brokerage's appointment emails. It finds the load, books the earliest dock slot the truck can make, or hands the thread to a person. This takes a minute.",
    },
    {
      hash: "#/inbox", box: "recorded", target: ".inbox .list",
      title: "Recorded test runs",
      body: "These 40 emails are the go-live gate: the threads Claude answered in testing, each graded on 3 runs. Open any one.",
      done: () => /^#\/inbox\/[fh]\d+/.test(location.hash), hint: "Open a thread",
    },
    {
      target: ".work",
      title: "What the agent did",
      body: "The outcome, every step it took to get there, and how each of its 3 runs was graded.",
    },
    {
      target: 'a[data-route="handoffs"]',
      title: "Hand-offs",
      body: "Hazmat, address changes, rate questions and anything outside the customer's window go to a person, with a note on what the agent already found.",
    },
    {
      target: "#compose-open",
      title: "Your turn",
      body: "Email the desk as a shipper or carrier. The live agent answers in about 10 seconds.",
      done: () => !$("#compose").hidden, hint: "Press Email the desk",
    },
    {
      target: "#compose-form", last: true,
      title: "Pick an example, or write your own",
      body: "Choose a sample request or type your own, then send it. Your thread appears under Yours in the inbox, kept in this browser only.",
    },
  ];

  const root = document.createElement("div");
  root.className = "tour";
  root.hidden = true;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-labelledby", "tour-t");
  root.innerHTML = `<div class="tour__dim"></div><div class="tour__spot"></div>
    <div class="tour__card"><p class="tour__n"></p><h2 id="tour-t"></h2><p class="tour__body"></p><p class="tour__do"></p>
      <div class="tour__foot"><button type="button" class="tour__skip">Skip tour</button><span><button type="button" class="btn btn--sm tour__back">Back</button><button type="button" class="btn btn--ink btn--sm tour__next">Next</button></span></div></div>`;
  document.body.append(root);
  const dim = root.querySelector(".tour__dim"), spot = root.querySelector(".tour__spot"), card = root.querySelector(".tour__card");
  let i = -1, raf = 0, armed = false;

  function setBox(v) {
    if (!v) return;
    try { localStorage.setItem("desk.box", JSON.stringify(v)); } catch { /* fine */ }
    const b = document.querySelector(`[data-seg="box"][data-v="${v}"]`);
    if (b && b.getAttribute("aria-checked") !== "true") b.click();
  }
  function show(n) {
    i = n;
    const s = steps[i];
    if (s.hash && location.hash !== s.hash) location.hash = s.hash;
    if (s.box) setTimeout(() => setBox(s.box), 60);
    armed = false;
    root.hidden = false;
    root.querySelector(".tour__n").textContent = `${i + 1} of ${steps.length}`;
    root.querySelector("#tour-t").textContent = s.title;
    root.querySelector(".tour__body").textContent = s.body;
    const doEl = root.querySelector(".tour__do");
    doEl.hidden = !s.done;
    doEl.textContent = s.hint ?? "";
    root.querySelector(".tour__back").hidden = i === 0;
    const next = root.querySelector(".tour__next");
    next.hidden = !!s.done;
    next.textContent = s.last ? "Got it" : "Next";
    root.querySelector(".tour__skip").textContent = s.last ? "Close" : "Skip tour";
    cancelAnimationFrame(raf);
    let scrolled = false;
    const tick = () => {
      const el = s.target && document.querySelector(s.target);
      const r = el && el.getClientRects().length ? el.getBoundingClientRect() : null;
      if (r && !scrolled) { scrolled = true; if (r.top < 70 || r.bottom > innerHeight - 40) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
      place(r);
      if (s.done) {
        if (!armed && !s.done()) armed = true; // only count the action once the visitor is on the step
        if (armed && s.done()) return show(i + 1);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    card.querySelector(".tour__next:not([hidden]), .tour__skip").focus({ preventScroll: true });
  }
  function place(r) {
    const W = Math.min(340, innerWidth - 32), pad = 8;
    dim.hidden = !!r;
    spot.hidden = !r;
    card.style.cssText = `width:${W}px`;
    if (!r) { Object.assign(card.style, { left: "50%", top: "50%", transform: "translate(-50%,-50%)" }); return; }
    Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const below = r.bottom + 14, above = r.top - 14, left = Math.min(Math.max(16, r.left), innerWidth - W - 16);
    if (innerHeight - below > 220) Object.assign(card.style, { left: `${left}px`, top: `${below}px` });
    else if (above > 220) Object.assign(card.style, { left: `${left}px`, bottom: `${innerHeight - above}px` });
    else {
      const top = `${Math.max(16, Math.min(Math.max(r.top, 16), innerHeight - 280))}px`;
      if (r.left - W - 14 >= 16) Object.assign(card.style, { left: `${r.left - W - 14}px`, top });
      else if (innerWidth - r.right - 14 >= W + 16) Object.assign(card.style, { left: `${r.right + 14}px`, top });
      else Object.assign(card.style, { right: "16px", bottom: "16px" });
    }
  }
  function finish() {
    cancelAnimationFrame(raf);
    root.hidden = true;
    i = -1;
    try { localStorage.setItem(KEY, "1"); } catch { /* fine */ }
  }
  root.querySelector(".tour__next").addEventListener("click", () => (steps[i].last ? finish() : show(i + 1)));
  root.querySelector(".tour__back").addEventListener("click", () => {
    const prev = steps[i - 1];
    if (steps[i].target === "#compose-form") document.querySelector("[data-close-compose]")?.click();
    if (prev.hash) location.hash = prev.hash;
    show(i - 1);
  });
  root.querySelector(".tour__skip").addEventListener("click", finish);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && i >= 0 && steps[i].target !== "#compose-form") finish(); });
  document.getElementById("tour-open")?.addEventListener("click", () => show(0));

  let seen = "1";
  try { seen = localStorage.getItem(KEY) ?? ""; } catch { /* storage blocked: no auto start */ }
  if (!seen) setTimeout(() => show(0), 400);
})();
