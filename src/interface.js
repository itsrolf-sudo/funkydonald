import * as T from "three";
import {
  chapters,
  compact,
  money,
  rewards,
  orders,
  powers,
  statuses,
  distance,
} from "./campaign.js";
import { atlas, navigatorFor } from "./atlas.js";
import { mobile, blocked } from "./touch.js";
import { height } from "./palaceFloor.js";
import { cue } from "./weather.js";
const $ = (id) => document.getElementById(id);
const keys = (text) => (mobile ? "" : "<kbd>" + text + "</kbd>");
const num = (i) => String(i).padStart(2, "0");
const text = (id, t) => {
  const n = $(id);
  if (n.textContent !== t) n.textContent = t;
};
const button = (act, word, cl = "") =>
  '<button class="' + cl + '" data-do="' + act + '">' + word + "</button>";
const descriptions = [
  "Congress overrode your veto. Take five coins through the south doors, then run south to the resort. Use the vault entrance behind the ballroom to deposit.",
  "Start trading at the Oval Office desk. Follow six rotating coins through Wall Street. Market prices move in real time. Get underground before the crash.",
  "Collect 11 bundles of 27 invitations on the resort grounds. Set the ballroom, then negotiate a deal in the VIP lounge.",
  "Alternate between the guest suite at Mar-a-Lago and the Palm Beach hotel. Bill four nights and outrun the auditors.",
  "Sign Liberation Day at the desk, then climb the cargo stacks at the port. Some containers collapse under pressure.",
  "Visit Dubai and climb the project from the west. Jump to all five letters in order to license the tower.",
  "Visit the numbered tees. Line up a putt, then hit again inside the green band. All 18 holes are on the public tab.",
  "Take the bailout at the Capitol. Collect both congressional seals on the stone bridge. Jump the failing span, then take the money home.",
];
const deals = {
  store: [
    "Foreign investment",
    "A foreign investor wants the naming rights to your hotel towels.",
    "Sell the rights · $1M",
    "Include the bathrobes · $2M",
  ],
  vip: [
    "Dinner with the President",
    "Twenty-nine investors want the table closest to the dessert cart.",
    "Reserve a table · $10M",
    "Sell the entire cart · $20M",
  ],
  offshore: [
    "Cayman Trust",
    "Offshore interest adds 25% to loose cash. It also attracts two stars of scrutiny.",
    "Transfer funds",
  ],
};
const ink = "★";
export function gameUI(game, P, avatar, camera, api) {
  const { s } = game,
    p = avatar.root.position,
    book = atlas(P),
    navigate = navigatorFor(P);
  let pin = null,
    modal = "",
    lastNote = 0,
    waypoint = null,
    newsIndex = 0,
    playing = false;
  const root = document.createElement("div");
  root.id = "campaign";
  root.hidden = true;
  document.body.append(root);
  root.innerHTML = `
 <section id="flight">
 <div id="job"><div id="serial"></div><strong id="chapter"></strong><div id="objective"></div><div id="market"></div></div>
 <aside id="wallet"><div><img src="assets/trump-coin.webp" alt=""><b id="cash"></b></div><span id="balance"></span><section><span id="lives"></span><span id="heat"></span></section><small id="state"></small></aside>
 <div id="waypoint"><i>★</i><b></b></div>
 <div id="toast" role="status" hidden><b></b><span></span></div>
 <div id="shortcuts">${button("map", keys("M") + "Map")}${button("powers", keys("Q") + "Powers")}${button("fire", "", "activate")}</div>
 <section id="prompt"><div id="meter" hidden><i></i></div>${button("act", "", "action")}</section>
 </section>
 <div id="news" hidden><div id="network">FDN <b>★</b> FICTIONAL BROADCAST</div><div id="headline"><small>BREAKING NEWS</small><b></b><span></span></div>${button("skip", "Skip ›")}</div>
 <div id="deskMenu" hidden><section><header><span>FUNKY DONALD &nbsp; / &nbsp; THE ART OF THE STEAL</span>${button("resume", "×", "close")}</header><nav></nav><article></article></section></div>
 <div id="credits" hidden><div><h1>Mission accomplished</h1><dl><dt>Personal wealth</dt><dd>$1,000,000,000,000</dd><dt>Public approval</dt><dd>3%</dd><dt>National debt</dt><dd>Unimaginable</dd><dt>Epstein files released</dt><dd>████████████████</dd><dt>America made great again</dt><dd>Pending</dd></dl>${button("restart", "Run for another term", "gold")}<p>A work of political satire. The events, schemes and financial consequences in this adventure are fictional.</p></div></div>`;
  const flight = $("flight"),
    desk = $("deskMenu"),
    page = desk.querySelector("article"),
    toast = $("toast"),
    mark = $("waypoint"),
    news = $("news");
  function notify(title, sub = "") {
    toast.firstElementChild.textContent = title;
    toast.lastElementChild.textContent = sub;
    toast.hidden = false;
    toast.getAnimations?.().forEach((a) => a.cancel());
    toast.animate?.(
      [
        { scale: ".68", opacity: 0 },
        { scale: "1.04", offset: 0.7 },
        { scale: 1 },
      ],
      { duration: 210 },
    );
    lastNote = s.time;
  }
  function help() {
    return (
      '<div class="summary"><h2>' +
      chapters[s.chapter - 1] +
      "</h2><p>" +
      descriptions[s.chapter - 1] +
      "</p><p>" +
      (mobile
        ? "Left stick to move. Right stick to turn. Tap the bar to jump."
        : "WASD to move · Shift to sprint · Mouse to look · Space to jump · E to interact · F to use a power.") +
      " Jump on a visitor’s head to stop them. Your vault balance and chapter save on deposit. Loose cash disappears when you leave.</p></div>"
    );
  }
  function open(name) {
    if (!playing || s.news > 0 || s.ending || blocked()) return;
    if (!modal) {
      avatar.release();
      api.pause();
      document.exitPointerLock?.();
    }
    modal = name;
    desk.hidden = false;
    flight.hidden = true;
    document.body.classList.add("planning");
    desk.querySelector("nav").innerHTML = [
      ["map", "Map"],
      ["term", "Campaign"],
      ["powers", "Powers"],
      ["vault", "Vault"],
      ["orders", "Orders"],
    ]
      .map(([id, label]) => button(id, label, name === id ? "selected" : ""))
      .join("");
    if (name === "map") {
      page.innerHTML =
        '<div class="mapgrid"><div class="paperMap"></div><div class="maplist"><h2>Where to?</h2><p>★ Objective &nbsp; ● You</p>' +
        button("mission", "Follow mission", "selected") +
        book.locations
          .map(([label, a], i) =>
            button(
              "loc" + i,
              label + " <small>" + Math.round(distance(p, a)) + " m</small>",
              a === pin ? "selected" : "",
            ),
          )
          .join("") +
        "</div></div>";
      book.draw(page.querySelector(".paperMap"), p, game, pin);
    } else if (name === "term") {
      page.innerHTML =
        help() +
        '<div class="list">' +
        chapters
          .map(
            (a, i) =>
              '<div class="' +
              (s.chapter === i + 1 ? "rowCurrent" : "") +
              '">' +
              (i < s.chapter - 1 ? "✓" : num(i + 1)) +
              " &nbsp; " +
              a +
              "</div>",
          )
          .join("") +
        '</div><p class="endnote">Political satire · The news, missions, fraud schemes and consequences here are fictional. No real money or cryptocurrency is involved.</p>';
    } else if (name === "orders" || name === "powers") {
      const atDesk = distance(p, P.desk) < 2.6 && !s.underground,
        o = name === "orders";
      page.innerHTML =
        "<h2>" +
        (o ? "Executive orders" : "Presidential powers") +
        "</h2><p>" +
        (o
          ? atDesk
            ? "Sign at the desk · Public approval " + game.approval() + "%"
            : "Visit the Oval Office desk to sign an order."
          : "Pick a power, then " +
            (mobile ? "tap its name" : "press F") +
            " to use it. Vault deposits unlock upgrades.") +
        '</p><div class="choices">' +
        (o ? orders : powers)
          .map(([a, b, c], i) => {
            const available = o ? atDesk : s.bank >= c && i !== 2;
            return (
              "<button " +
              (available ? "" : "disabled") +
              ' class="' +
              (!o && s.ability === i ? "selected" : "") +
              '" data-do="' +
              (o ? "order" : "power") +
              i +
              '"><b>' +
              a +
              "</b><span>" +
              b +
              "</span><small>" +
              (o
                ? atDesk
                  ? "Sign order ↗"
                  : "Oval Office"
                : s.bank < c
                  ? compact(c)
                  : i === 2
                    ? "Passive"
                    : s.ability === i
                      ? "Equipped"
                      : "Equip") +
              "</small></button>"
            );
          })
          .join("") +
        "</div>";
    } else if (name === "vault") {
      page.innerHTML =
        "<h2>" +
        money(s.bank) +
        " secured</h2><p>" +
        money(game.carried()) +
        " at risk &nbsp; · &nbsp; Approval " +
        game.approval() +
        "% &nbsp; · &nbsp; Term " +
        s.term +
        '</p><div class="list">' +
        rewards
          .map(
            ([n, a]) =>
              '<div class="' +
              (n <= s.bank ? "rowCurrent" : "") +
              '">' +
              (n <= s.bank ? "✓ " : "") +
              a +
              "<small>" +
              compact(n) +
              "</small></div>",
          )
          .join("") +
        "</div><p>Bank cash at the resort. The more you deposit, the worse the public services get. Look for the golden case at the end of the Everglades trail. Visit the gift shop for investment deals or the Cayman Islands for interest.</p>" +
        button("home", "Mark the vault", "gold");
    } else if (deals[name]) {
      const [a, b, c, d] = deals[name];
      page.innerHTML =
        '<div class="deal"><h2>' +
        a +
        "</h2><p>" +
        b +
        "</p>" +
        button("agree", c, "gold") +
        (d ? button("risk", d + " +2 ★") : "") +
        "</div>";
    }
    page.scrollTop = 0;
  }
  function close() {
    modal = "";
    desk.hidden = true;
    flight.hidden = false;
    document.body.classList.remove("planning");
    api.resume();
  }
  function skip() {
    if (!s.news) return;
    s.news = 0;
    s.paper = 28;
    news.hidden = true;
    flight.hidden = false;
    avatar.warp(P.start[0], 2, P.start[1], Math.PI, 0.16);
    $("soundtrack").dataset.hold = "";
    $("soundtrack")
      .play()
      ?.catch(() => {});
    document.body.classList.remove("planning");
  }
  function doAction(act) {
    if (blocked() || !playing) return;
    if (s.ending) {
      if (act === "restart") {
        try {
          game.newTerm();
        } catch {}
        location.reload();
      }
      return;
    }
    if (s.news) {
      if (act === "skip") skip();
      return;
    }
    if (act === "resume") {
      close();
      return;
    }
    if (act === "fire") {
      game.power();
      return;
    }
    if (act === "act") {
      game.act();
      return;
    }
    if (act === "mission" || act === "home" || act.startsWith("loc")) {
      pin =
        act === "mission"
          ? null
          : act === "home"
            ? P.vaultDoor
            : book.locations[+act.slice(3)][1];
      close();
      return;
    }
    if (act === "risk" || act === "agree") {
      game.deal(modal, act === "risk");
      close();
      return;
    }
    if (/^order\d/.test(act)) {
      game.enact(+act.slice(5));
      close();
      return;
    }
    if (/^power\d/.test(act)) {
      s.ability = +act.slice(5);
      close();
      return;
    }
    open(act);
  }
  root.addEventListener("click", (e) => {
    const tag = e.target.closest("[data-do],[data-loc]");
    if (tag) doAction(tag.dataset.do || "loc" + tag.dataset.loc);
  });
  addEventListener("keydown", (e) => {
    if (!playing || blocked() || e.repeat || e.ctrlKey || e.metaKey || e.altKey)
      return;
    if (s.news && ["Space", "Enter", "Escape"].includes(e.code)) {
      e.preventDefault();
      skip();
      return;
    }
    if (modal) {
      if (["Escape", "KeyM", "KeyQ"].includes(e.code)) {
        e.preventDefault();
        close();
      }
      return;
    }
    const cmd = {
      KeyE: "act",
      KeyF: "fire",
      KeyM: "map",
      KeyQ: "powers",
      KeyC: "term",
    }[e.code];
    if (cmd) {
      e.preventDefault();
      doAction(cmd);
    }
  });
  const tagPos = new T.Vector3();
  function update(dt) {
    if (s.ending) {
      flight.hidden = true;
      document.body.classList.add("planning");
      if (s.ending > 8 && $("credits").hidden) {
        $("credits").hidden = false;
        document.exitPointerLock?.();
      }
      return;
    }
    if (s.news > 0) {
      const second = s.news <= 3.9;
      if (second && newsIndex === 1) {
        newsIndex = 2;
        const song = $("soundtrack");
        song.dataset.hold = "1";
        song.pause();
        s.paper = 31;
        cue("alert");
        $("headline").querySelector("b").textContent =
          "Congress has overridden your veto.";
        $("headline").querySelector("span").textContent =
          "A blizzard of redactions hits D.C. Get the money out.";
      }
      if (s.news <= dt) skip();
      else s.news -= dt;
      return;
    }
    if (!playing) return;
    if (s.time - lastNote > 3.25) toast.hidden = true;
    if (pin && distance(p, pin) < 2.2) pin = null;
    const mission = game.mission(),
      to = (s.underground ? null : pin) || mission.at;
    waypoint = navigate(p, to);
    text("serial", "CHAPTER " + num(s.chapter) + "  /  08");
    text("chapter", chapters[s.chapter - 1]);
    text(
      "objective",
      pin && !s.underground
        ? "Pinned · " +
            (book.locations.find(([n, a]) => a === pin)?.[0] || "Vault")
        : mission.label,
    );
    text("cash", compact(game.carried()));
    text(
      "balance",
      s.coins +
        s.crypto +
        " " +
        (s.coins + s.crypto === 1 ? "coin" : "coins") +
        "  ·  Vault  " +
        compact(s.bank),
    );
    text(
      "lives",
      "♥".repeat(Math.ceil(s.health)) + "♡".repeat(5 - Math.ceil(s.health)),
    );
    text("heat", ink.repeat(s.scrutiny));
    text("state", s.safe || statuses[s.scrutiny]);
    const status =
      s.shield > 0
        ? "Immunity " + Math.ceil(s.shield) + "s"
        : s.deal > 0
          ? "2× fees"
          : s.boost > 0
            ? "2× coins"
            : "";
    text(
      "market",
      s.chapter === 8 && s.crash > 0
        ? "$DUCK  ▼ " +
            Math.round((1 - s.crash / 45) * 100) +
            "%  ·  Trading halted"
        : s.crypto
          ? "$DUCK " +
            compact(game.rate()) +
            " × " +
            s.crypto +
            (s.crash ? " · " + Math.ceil(s.crash) + "s" : "")
          : s.chapter === 7 && s.expense
            ? "Trip cost " + compact(s.expense)
            : s.scrutiny === 6
              ? "PUBLIC LEDGER  " + money(game.carried())
              : status,
    );
    const act = game.interaction(p),
      prompt = $("prompt");
    prompt.hidden = !act || s.shot > 0;
    if (act && prompt.dataset.action !== act[0]) {
      prompt.dataset.action = act[0];
      prompt.querySelector("button").innerHTML = keys("E") + act[0];
    }
    $("meter").hidden = !s.teed;
    if (s.teed)
      $("meter").firstElementChild.style.left =
        50 + 48 * Math.sin(2.45 * s.wind) + "%";
    const fire = $("shortcuts").lastElementChild,
      skill = s.cool > 0 ? Math.ceil(s.cool) + "s" : powers[s.ability][0];
    if (fire.dataset.skill !== skill) {
      fire.dataset.skill = skill;
      fire.innerHTML = keys("F") + skill;
      fire.disabled = s.cool > 0;
    }
    const d = distance(p, to);
    mark.hidden = d < 0.84 || s.teed || (!!act && d < 1.9);
    if (!mark.hidden) {
      tagPos.set(
        waypoint[0],
        (s.underground ? -12 : (waypoint[2] ?? height(...waypoint))) + 2.04,
        waypoint[1],
      );
      tagPos.applyMatrix4(camera.matrixWorldInverse);
      const back = tagPos.z > -0.08;
      const dx = tagPos.x;
      tagPos.applyMatrix4(camera.projectionMatrix);
      const x = back
        ? Math.sign(dx || 1) * 0.87
        : T.MathUtils.clamp(tagPos.x, -0.87, 0.87);
      const y = back ? 0 : T.MathUtils.clamp(tagPos.y, -0.32, 0.5);
      mark.style.left = 50 + x * 50 + "%";
      mark.style.top = 50 - y * 50 + "%";
      const dir = back || Math.abs(tagPos.x) > 0.88 ? Math.sign(x) : 0;
      mark.firstElementChild.textContent = dir > 0 ? "❯" : dir < 0 ? "❮" : "★";
      mark.lastElementChild.textContent = Math.ceil(d) + " m";
    }
  }
  function start() {
    root.hidden = false;
    playing = true;
    if (s.completed) {
      s.ending = 0.01;
      return;
    }
    if (!s.bank && s.chapter === 1) {
      news.hidden = false;
      flight.hidden = true;
      newsIndex = 1;
      s.news = 7.7;
      document.body.classList.add("planning");
      $("headline").querySelector("b").textContent =
        "Donald vetoes Epstein files bill";
      $("headline").querySelector("span").textContent =
        "The White House celebrates. Congress is still in session.";
    } else notify("Welcome back", money(s.bank) + " in the vault");
  }
  return {
    open,
    notify,
    start,
    skip,
    update,
    get paused() {
      return !!modal;
    },
    get goal() {
      return waypoint;
    },
  };
}
