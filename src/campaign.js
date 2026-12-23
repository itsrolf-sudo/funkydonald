// All financial figures are fictional in-game dollars. The save contains
// cleared funds only. Pocket cash and the live market never cross a reload.
import { refuge } from "./regions.js";
export const chapters = [
  "The Veto",
  "The Meme Coin President",
  "Dinner With the President",
  "The Government Rate",
  "The Art of the Tariff",
  "Dubai or Not Dubai",
  "A Very Productive Weekend",
  "The Final Audit",
];
export const rewards = [
  [1e6, "Golden bathroom"],
  [1e7, "Presidential pool"],
  [5e7, "Private helicopter"],
  [1e8, "Gold ballroom"],
  [5e8, "Presidential yacht"],
  [1e9, "Golden Donald"],
  [1e10, "Private island"],
  [1e11, "Solid gold resort"],
  [1e12, "United States of Donald"],
];
export const statuses = [
  "Off the record",
  "Bad press",
  "Breaking news",
  "Congressional hearing",
  "Federal investigation",
  "Constitutional crisis",
  "Full transparency",
];
export const powers = [
  ["Funky Dance", "Distract the entire press pack for 8s.", 0],
  ["Golden Dash", "Burst forward for 2s with a trail of gold.", 0],
  ["Executive Jump", "Jump in midair. Always active once unlocked.", 1e6],
  ["Fake News", "Send journalists on a 30s fact-check.", 1e6],
  ["Presidential Pardon", "Erase one star of scrutiny.", 1e7],
  ["Crypto Pump", "Double coin values and boost the market for 30s.", 5e7],
  ["The Weave", "Stun opponents with 12s of circular logic.", 1e8],
  ["Bone Spurs", "Skip one cargo, tower or golf challenge.", 5e8],
  ["Truth Social", "Send your pursuers to a decoy rally for 20s.", 1e9],
];
export const orders = [
  ["Fake News", "Suspend press access for 90 seconds."],
  ["Presidential Immunity", "Suspend damage for 90 seconds."],
  ["The Art of the Deal", "Double deal fees for 5 minutes."],
  ["Liberation Day", "Mint tariff coins. Raise prices everywhere."],
  ["National Emergency", "Mark hidden budgets on the map for 4 minutes."],
  ["Total Exoneration", "Clear the entire investigation."],
  ["Release the Files", "Rain fully redacted pages on the public."],
];
export const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
export const compact = (n) =>
  n >= 1e12
    ? "$1T"
    : n >= 1e9
      ? "$" + parseFloat((n / 1e9).toFixed(2)) + "B"
      : n >= 1e6
        ? "$" + parseFloat((n / 1e6).toFixed(2)) + "M"
        : money(n);
export const distance = (p, a) => Math.hypot(a[0] - p.x, a[1] - p.z);
const key = "funky-donald-campaign-1";
const empty = () => ({
  bank: 0,
  chapter: 1,
  guests: 0,
  term: 1,
  completed: false,
  claims: [],
  tariff: false,
});
export function campaign(points, api, storage) {
  let saved;
  try {
    saved = JSON.parse(storage?.getItem(key));
  } catch {}
  const s = {
    ...empty(),
    ...saved,
    progress: 0,
    phase: 0,
    coins: 0,
    cash: 0,
    crypto: 0,
    health: 5,
    heat: 0,
    scrutiny: 0,
    offset: 0,
    shield: 0,
    grace: 0,
    safe: "",
    underground: false,
    time: 0,
    ability: 1,
    cool: 0,
    flash: 0,
    dance: 0,
    dash: 0,
    stun: 0,
    mute: 0,
    boost: 0,
    deal: 0,
    radar: 0,
    decoy: 0,
    paper: 0,
    slow: 0,
    crash: 0,
    ending: 0,
    teed: false,
    shot: 0,
    wind: 0,
    news: 0,
    checkpoint: 0,
  };
  let current = null;
  const note = (title, sub = "") => api.notify(title, sub);
  function save() {
    const data = Object.fromEntries(Object.keys(empty()).map((k) => [k, s[k]]));
    if (s.chapter === 1)
      data.claims = data.claims.filter((id) => !id.startsWith("avenue"));
    try {
      storage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }
  const rate = () =>
    Math.round(
      5e5 *
        (1 + 0.19 * Math.sin(s.time * 0.68) + 0.09 * Math.sin(s.time * 0.23)) *
        (s.boost > 0 ? 2 : 1) *
        (s.crash > 0 ? Math.min(1, s.crash / 55) : 1),
    );
  const carried = () => s.cash + s.crypto * rate();
  const approval = () =>
    Math.max(
      3,
      Math.round(82 - (79 * Math.log10(1 + s.bank / 1e6)) / 6 - 4 * s.scrutiny),
    );
  function add(value, label, silent = false) {
    s.cash += Math.round(value);
    if (!silent) note("+" + money(value), label);
  }
  function award(amount, name) {
    s.heat = Math.min(6, s.heat + 1);
    add(amount * (s.deal > 0 ? 2 : 1), name);
  }
  function missionDone(value, name) {
    award(value, name);
    s.phase = 9;
  }
  const taking = () => s.chapter === 2 && s.phase === 1;
  function pickup(type, id, value = 0) {
    if (id && s.claims.includes(id)) return;
    if (id) s.claims.push(id);
    const x = s.boost > 0 ? 2 : 1;
    const isCoin = ["gold", "tax", "president", "tariff"].includes(type);
    if (isCoin) s.coins++;
    if (type === "crypto") {
      s.crypto++;
      if (taking()) {
        s.progress++;
        if (s.progress === 6) {
          s.crash = 145;
          s.phase = 9;
          note(
            "The bubble burst!",
            "Vault the crypto before the market hits zero.",
          );
        }
      }
    } else if (type === "pardon") {
      s.heat = 0;
      s.offset = 6;
      note("Pardoned", "No further questions.");
    } else if (type === "order") {
      enact(Math.floor(s.time) % orders.length);
    } else if (type === "invitation") {
      s.progress = Math.min(297, s.progress + value);
      if (s.progress === 297) {
        s.phase = 1;
        note("Guest list full", "Prepare the ballroom.");
      }
    } else {
      const amount =
        {
          gold: 1e3,
          tax: 1e4,
          president: 1e5,
          brief: 1e7,
          foreign: 1e6,
          tariff: 1e4,
        }[type] || value;
      add(
        amount * x,
        {
          president: "Hidden budget",
          tax: "Taxpayer coin",
          brief: "Golden briefcase",
          foreign: "Foreign investment",
          tariff: "Import duties",
        }[type] || "MAGA coin",
        type === "gold" || type === "tax" || type === "tariff",
      );
      if (s.chapter === 1 && s.phase === 0 && isCoin && ++s.progress >= 5) {
        s.phase = 9;
        note("Five coins collected", "Head south to Mar-a-Lago.");
      }
    }
  }
  function deposit() {
    if (!s.underground || !current || distance(current, points.vault) > 3.1)
      return;
    let amount = carried();
    if (!amount) {
      note("Empty pockets", "Find coins in the meadow.");
      return;
    }
    // Licensing, hosting and bailout contracts settle only on delivery.
    const finish = s.phase === 9 && (s.chapter !== 2 || s.crypto >= 1);
    const before = s.bank;
    if (finish && s.chapter === 2) amount += s.deal > 0 ? 2e6 : 1e6;
    if (finish && s.chapter === 8) amount = Math.max(amount, 1e12 - before);
    s.bank = Math.min(1e12, before + amount);
    s.coins = s.cash = s.crypto = s.offset = s.heat = s.crash = 0;
    s.offshore = false;
    if (!finish && s.chapter === 2) s.phase = s.progress = 0;
    api.clear();
    if (finish && s.chapter < 8) {
      s.chapter++;
      s.phase = s.progress = 0;
    }
    const unlocked = rewards.filter(([n]) => before < n && s.bank >= n);
    if (s.bank === 1e12) {
      s.completed = true;
      s.ending = 0.01;
      s.underground = false;
      api.warp(points.entrance);
    }
    const ok = save();
    note(
      "Deposited " + money(s.bank - before),
      ok
        ? unlocked.length
          ? unlocked.map((x) => x[1]).join("  •  ")
          : "Progress saved at Mar-a-Lago"
        : "Local storage unavailable",
    );
    api.fanfare();
  }
  function enact(i) {
    if (!orders[i]) return;
    if (i === 0) s.mute = 90;
    if (i === 1) s.shield = 90;
    if (i === 2) s.deal = 300;
    if (i === 3) {
      s.tariff = true;
      if (s.chapter === 5 && s.phase === 0) s.phase = 1;
    }
    if (i === 4) s.radar = 240;
    if (i === 5) {
      s.heat = 0;
      s.offset = 6;
    }
    if (i === 6) {
      s.paper = 38;
      s.stun = 10;
    }
    note(
      orders[i][0],
      [
        "Press passes now printed in invisible ink.",
        "Gravity filed an appeal.",
        "Double fees. Single receipts.",
        "Imported groceries now cost double.",
        "Nine public budgets exposed.",
        "The shredders can finally rest.",
        "Every word is black. A triumph of transparency.",
      ][i],
    );
  }
  function power(i = s.ability) {
    if (
      !powers[i] ||
      s.bank < powers[i][2] ||
      s.cool > 0 ||
      i === 2 ||
      s.underground
    )
      return;
    if (i === 0) s.stun = s.dance = 8;
    if (i === 1) s.dash = 1.8;
    if (i === 3) s.mute = 30;
    if (i === 4) {
      if (s.heat >= 1) s.heat--;
      else s.offset++;
    }
    if (i === 5) s.boost = 30;
    if (i === 6) s.stun = 12;
    if (i === 7) {
      if (!canSkip()) {
        note(
          "No medical exemption",
          "Try it on the course, tower or cargo run.",
        );
        return;
      }
      if (s.chapter === 7) hole();
      else climb(true);
    }
    if (i === 8) {
      s.decoy = 20;
      s.rally = [current.x + 34, current.z - 30];
    }
    s.cool = i === 1 ? 6 : i === 0 ? 16 : 40;
    s.ability = i;
    note(
      powers[i][0],
      i === 6
        ? "“Many people are asking about the questions people are asking…”"
        : powers[i][1],
    );
  }
  function canSkip() {
    return (
      (s.chapter === 5 || s.chapter === 6 || s.chapter === 7) && s.phase === 1
    );
  }
  function climb(skip = false) {
    const dubai = s.chapter === 6,
      list = dubai ? points.letters : points.cargo;
    if (skip) api.warp(list[s.progress]);
    s.progress++;
    add(
      dubai ? 1e6 : 1e4,
      dubai ? "Naming rights" : "Supply chain surcharge",
      true,
    );
    if (s.progress === list.length)
      missionDone(
        dubai ? 1e10 : 5e8,
        dubai ? "Tower licensing fee" : "Tariff surplus",
      );
    api.fanfare();
  }
  function hole() {
    s.teed = false;
    s.shot = 0;
    s.progress++;
    add(1e5 * (s.tariff ? 2 : 1), "Green fee", true);
    if (s.progress === 18) missionDone(1e11, "Weekend expenses");
    else note("Hole " + s.progress + " paid", "Taxpayers picked up the tab.");
    api.fanfare();
  }
  function putt() {
    if (s.shot > 0) return;
    if (!s.teed) {
      s.wind = 0;
      s.teed = true;
      return;
    }
    s.miss = Math.abs(Math.sin(s.wind * 2.45)) > 0.46;
    s.shot = 1.3;
  }
  function deal(kind, risk) {
    const mult = risk ? 2 : 1;
    if (risk) s.heat += 2;
    if (kind === "vip") {
      s.guests = 297;
      missionDone(1e7 * mult, "29 VIPs bought access");
    }
    if (kind === "license") {
      missionDone(1e10 * mult, "Five letters. Ten billion dollars.");
    }
    if (kind === "offshore") {
      s.cash = Math.round(s.cash * 1.25);
      s.heat += 2;
      s.offshore = true;
      note("Offshore dividend", "25% added to your unbanked cash.");
    }
    if (kind === "store") {
      award(1e6 * mult, "Foreign investment");
      s.merch = 120;
    }
  }
  function target(label, at, action, run, radius = 2.2, auto = false) {
    return { label, at, action, run, radius, auto };
  }
  const goHome = () => target("Deposit at Mar-a-Lago", points.vaultDoor);
  function mission() {
    const p = points;
    if (s.underground) return target("Golden vault", p.vault);
    if (s.phase === 9) return goHome();
    switch (s.chapter) {
      case 1:
        return target(
          "Collect " + s.progress + "/5 coins",
          p.trail.find((_, i) => !s.claims.includes("avenue" + i)) ||
            p.trail[0],
        );
      case 2:
        if (!s.phase)
          return target(
            "Launch a coin at the Oval Office",
            p.desk,
            "Launch $DUCK",
            () => {
              s.phase = 1;
              s.boost = 35;
              note(
                "Trading is live",
                "Go to Wall Street before the bubble bursts.",
              );
            },
          );
        return target(
          "Wall Street · " + s.progress + "/6 crypto",
          p.marketRun[s.progress],
        );
      case 3:
        if (!s.phase)
          return target(
            "Invitations · " + s.progress + "/297",
            p.invites[Math.floor(s.progress / 27)],
          );
        if (s.phase === 1)
          return target(
            "Prepare the ballroom",
            p.ballroom,
            "Set 297 plates",
            () => {
              s.guests = 268;
              s.phase = 2;
              note(
                "Dinner is served",
                "The top 29 guests want a private audience.",
              );
            },
          );
        return target("Welcome the 29 VIPs", p.vip, "Negotiate access", () =>
          api.dialog("vip"),
        );
      case 4: {
        const nights = [p.hotel, p.palm, p.hotel, p.palm];
        return target(
          "Bill the government · " + s.progress + "/4",
          nights[s.progress],
          "Charge for a night",
          () => {
            s.auditor = 40;
            award(1e6 * 2 ** s.progress, "All minibar expenses approved");
            if (++s.progress === 4) missionDone(1e8, "Hospitality contract");
          },
        );
      }
      case 5:
        if (!s.phase)
          return target(
            "Order tariffs at the Oval Office",
            p.desk,
            "Issue Liberation Day",
            () => enact(3),
          );
        return target(
          "Port cargo · " + s.progress + "/" + p.cargo.length,
          p.cargo[s.progress],
          null,
          () => climb(),
          1.02,
          true,
        );
      case 6:
        if (!s.phase)
          return target(
            "Reach the Dubai project",
            p.dubai,
            "License the tower",
            () => {
              s.phase = 1;
              note("Build your brand", "Jump to each golden letter in order.");
            },
          );
        return target(
          "Tower letters · " +
            "TRUMP".slice(0, s.progress) +
            "—".repeat(5 - s.progress),
          p.letters[s.progress],
          null,
          () => climb(),
          1.03,
          true,
        );
      case 7:
        return target(
          "Golf · Hole " + (s.progress + 1) + " of 18",
          p.tees[s.progress],
          s.teed ? "Putt in the green" : "Line up putt",
          () => {
            s.phase = 1;
            putt();
          },
          1.85,
        );
      case 8:
        if (!s.phase)
          return target(
            "Face Congress at the Capitol",
            p.capitol,
            "Take the bailout",
            () => {
              s.phase = 1;
              s.heat = 6;
              s.cash += Math.max(1, 1e12 - s.bank - s.cash);
              s.crypto = 0;
              note(
                "Full transparency",
                "Collect both audit seals and get to the vault.",
              );
            },
          );
        return target(
          s.progress ? "Retrieve the west seal" : "Retrieve the east seal",
          s.progress ? [-70, -146] : [-34, -146],
          null,
          () => {
            api.fanfare();
            if (++s.progress === 2) {
              s.phase = 9;
              note("Both seals secured", "Make one last run for the vault.");
            } else {
              s.boost = 0;
              s.crash = 45;
              note(
                "Wall Street just crashed",
                "Your investors turned witnesses. Jump the gap to the west seal.",
              );
            }
          },
          2,
          true,
        );
    }
  }
  function near(p, m) {
    return (
      m &&
      distance(p, m.at) < m.radius &&
      (m.at[2] == null || Math.abs(p.y - m.at[2]) < 0.48)
    );
  }
  function interaction(p) {
    if (s.underground) {
      if (distance(p, points.vault) < 3.1 && carried() > 0)
        return ["Deposit " + compact(carried()), deposit];
      if (distance(p, points.vault) < 4)
        return [
          "Return upstairs",
          () => {
            s.underground = false;
            api.warp(points.vaultDoor, Math.PI);
          },
        ];
      return null;
    }
    const m = mission();
    if (m.action && near(p, m)) return [m.action, m.run];
    if (distance(p, points.vaultDoor) < 2.45) {
      if (s.chapter === 8 && s.phase === 1)
        return [
          "Audit seals required",
          () =>
            note(
              "Vault frozen",
              "Congress needs both seals from the stone bridge.",
            ),
        ];
      return [
        "Enter vault",
        () => {
          s.underground = true;
          api.warp(points.vault);
        },
      ];
    }
    if (distance(p, points.desk) < 2.6)
      return ["Executive orders", () => api.dialog("orders")];
    if (distance(p, points.store) < 2.25 && !(s.merch > 0))
      return ["Sell naming rights", () => api.dialog("store")];
    if (distance(p, points.cayman) < 3 && s.cash > 0 && !s.offshore)
      return ["Offshore banking", () => api.dialog("offshore")];
    if (distance(p, points.market) < 2.5 && !(s.promo > 0))
      return [
        "Promote $DUCK",
        () => {
          s.boost = 45;
          s.promo = 60;
          s.heat++;
          note("Up 100%", "No underlying product detected.");
        },
      ];
    return null;
  }
  function damage(reason, force = false) {
    if (s.safe || s.grace > 0 || s.shield > 0 || s.underground || s.ending)
      return;
    s.health--;
    s.grace = 2.5;
    const loss = Math.min(
      s.cash,
      force ? 5000 : Math.max(5000, Math.floor(s.cash * 0.045)),
    );
    s.cash -= loss;
    if (force) s.coins = Math.max(0, s.coins - 5);
    if (!s.cash) s.coins = 0;
    if (!carried() && s.chapter === 1) {
      s.progress = s.phase = 0;
      s.claims = s.claims.filter((id) => !id.startsWith("avenue"));
    }
    if (!force) s.slow = 0.7;
    note(
      reason,
      loss ? "−" + money(loss) + " in unbanked funds" : "One heart lost",
    );
    if (s.health <= 0) {
      s.health = 5;
      s.coins = s.cash = s.crypto = s.heat = s.crash = 0;
      s.offset = 0;
      s.teed = false;
      s.shot = 0;
      if (s.chapter === 1)
        s.claims = s.claims.filter((id) => !id.startsWith("avenue"));
      if (s.chapter === 1 || s.chapter === 2 || s.chapter === 8) {
        s.phase = s.progress = 0;
      }
      if (s.phase === 9) s.phase = s.progress = 0;
      api.clear();
      api.warp(points.exit, Math.PI);
      note("Bailed out", "Loose funds lost. Vault deposits intact.");
    }
  }
  function tick(dt, p) {
    current = p;
    s.time += dt;
    if (s.ending) {
      s.ending += dt;
      return;
    }
    for (const k of [
      "shield",
      "grace",
      "cool",
      "flash",
      "dance",
      "dash",
      "stun",
      "mute",
      "boost",
      "deal",
      "radar",
      "decoy",
      "paper",
      "slow",
      "crash",
      "promo",
      "merch",
      "auditor",
    ])
      if (s[k] > 0) s[k] = Math.max(0, s[k] - dt);
    if (s.chapter === 2 && s.phase === 9 && s.crash === 0) {
      s.crypto = 0;
      s.phase = s.progress = 0;
      note("Delisted", "Relaunch from the Oval Office.");
    }
    s.safe = s.underground ? "Golden vault" : refuge(p.x, p.z);
    if (s.safe) {
      s.health = Math.min(5, s.health + dt * 0.7);
      s.scrutiny = 0;
    } else {
      const exposure =
        carried() > 0
          ? Math.min(6, Math.max(1, Math.floor(Math.log10(carried())) - 3))
          : 0;
      s.scrutiny = Math.max(
        0,
        Math.min(6, exposure + Math.floor(s.heat) - s.offset),
      );
      if (s.chapter === 8 && s.phase) {
        s.scrutiny = 6;
        if (s.progress && s.crash > 0) s.mute = 0;
      }
      if (s.auditor > 0) s.scrutiny = Math.max(3, s.scrutiny);
      if (s.chapter === 7 && s.phase === 1) {
        s.expense = (s.expense || 0) + dt * 10000;
        s.scrutiny = Math.max(1, s.scrutiny);
      }
    }
    if (s.shot > 0) {
      s.shot = Math.max(0, s.shot - dt);
      if (!s.shot) {
        if (s.miss) {
          s.teed = false;
          note("A mulligan!", "Try again. Aim for the green band.");
        } else hole();
      }
    } else if (s.teed) {
      s.wind += dt;
      if (distance(p, points.tees[s.progress]) > 1.85) s.teed = false;
    }
    const m = mission();
    if (m.auto && near(p, m)) m.run();
  }
  return {
    s,
    save,
    tick,
    pickup,
    power,
    enact,
    deal,
    mission,
    interaction,
    deposit,
    damage,
    carried,
    rate,
    approval,
    act() {
      if (current) interaction(current)?.[1]();
    },
    newTerm() {
      storage?.setItem(key, JSON.stringify({ ...empty(), term: s.term + 1 }));
    },
  };
}
