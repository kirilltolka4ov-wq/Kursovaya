
const TELEGRAM_TOKEN = "8878951175:AAEJcD5YDpGBowiUgLpQFJ_keOcMYUq_okc";
const TELEGRAM_CHAT = "1011279835";

const KLUCH_ANKETA = "sm_fitness_form_state_v1";
const KLUCH_AUTH = "sm_fit_auth_state_v1";
const KLUCH_TG_ZAPAS = "sm_fit_tg_settings_v1";

const $ = (id) => document.getElementById(id);

function chitatAnketu() {
  try {
    return JSON.parse(localStorage.getItem(KLUCH_ANKETA) || "{}");
  } catch {
    return {};
  }
}

function zapisatAnketu(data) {
  localStorage.setItem(KLUCH_ANKETA, JSON.stringify(data));
}

function vosstanovitPola() {
  const data = chitatAnketu();
  document.querySelectorAll(".pole-sokhr").forEach((el) => {
    if (typeof data[el.name] === "string") el.value = data[el.name];
  });
  obnovitProgress();
}

function sohranitPola() {
  const data = {};
  document.querySelectorAll(".pole-sokhr").forEach((el) => {
    data[el.name] = el.value;
  });
  zapisatAnketu(data);
  obnovitProgress();
}

function obnovitProgress() {
  const polya = [...document.querySelectorAll(".pole-sokhr")];
  if (!polya.length) return;
  const zap = polya.filter((el) => el.value.trim()).length;
  const proc = Math.round((zap / polya.length) * 100);
  const lbl = $("formPercent");
  const polosa = $("formBar");
  const podsk = $("planHint");
  if (lbl) lbl.textContent = `${proc}%`;
  if (polosa) polosa.style.width = `${proc}%`;
  if (podsk) {
    const plan = podobratTarif(chitatAnketu());
    podsk.textContent = proc >= 50 ? `Рекомендуем: ${plan}` : "Заполните минимум половину анкеты.";
  }
}

function podobratTarif(data) {
  if (data.frequency === "5+" || data.goal === "Набор массы") return "Годовой";
  if (data.frequency === "3-4" || data.goal === "Похудение") return "Безлимит 3 месяца";
  return "Гостевой визит";
}

function tgNastrojki() {
  let zapas = {};
  try {
    zapas = JSON.parse(localStorage.getItem(KLUCH_TG_ZAPAS) || "{}");
  } catch {

  }
  const token = TELEGRAM_TOKEN || zapas.botToken || "";
  const chat = TELEGRAM_CHAT || zapas.chatId || "";
  return { token, chat };
}

async function otpravitVTelegram(tekst) {
  try {
    const { token, chat } = tgNastrojki();

    if (!token || !chat) {
      console.error("Нет TOKEN или CHAT_ID");
      return { ok: false, netNastroek: true };
    }

    const url = `https://api.telegram.org/bot${token}/sendMessage`;

    const otvet = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chat,
        text: tekst.slice(0, 4000),
      }),
    });

    const data = await otvet.json();

    console.log("Telegram response:", data);

    if (!data.ok) {
      console.error("Ошибка Telegram:", data);
    }

    return {
      ok: data.ok,
      netNastroek: false,
    };
  } catch (err) {
    console.error("Ошибка fetch:", err);

    return {
      ok: false,
      netNastroek: false,
    };
  }
}

function formaVStroku(form) {
  const fd = new FormData(form);
  const stroki = [];
  fd.forEach((znach, klyuch) => {
    stroki.push(`${klyuch}: ${znach}`);
  });
  return stroki.join("\n");
}

function formaVStrokuPoPolyam(form) {
  const stroki = [];
  form.querySelectorAll("input, select, textarea").forEach((el) => {
    if (!el.name) return;
    stroki.push(`${el.name}: ${el.value}`);
  });
  return stroki.join("\n");
}

function pereklyuchitOkno(id, otkryt) {
  const el = $(id);
  if (!el) return;
  el.classList.toggle("okno-vidno", otkryt);
  el.setAttribute("aria-hidden", otkryt ? "false" : "true");
}

function initOkna() {
  $("openVideoModalBtn")?.addEventListener("click", () => pereklyuchitOkno("videoModal", true));

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.dataset.zakrytVhod !== undefined) pereklyuchitOkno("loginModal", false);
    if (t.dataset.zakrytReg !== undefined) pereklyuchitOkno("registerModal", false);
    if (t.dataset.zakrytVideo !== undefined) pereklyuchitOkno("videoModal", false);
  });
}

function initSkrollPolosa() {
  const liniya = $("scrollProgress");
  if (!liniya) return;
  document.addEventListener("scroll", () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const dolya = max > 0 ? window.scrollY / max : 0;
    liniya.style.width = `${Math.max(0, Math.min(100, dolya * 100))}%`;
  });
}

function initKursor() {
  const krug = $("cursorGlow");
  if (!krug) return;
  window.addEventListener("mousemove", (e) => {
    document.body.style.setProperty("--kursor-x", `${e.clientX}px`);
    document.body.style.setProperty("--kursor-y", `${e.clientY}px`);
    krug.style.left = `${e.clientX}px`;
    krug.style.top = `${e.clientY}px`;
  });
  document.querySelectorAll(".nazhatie, button, a").forEach((el) => {
    el.addEventListener("mouseenter", () => document.body.classList.add("kursor-ssylka"));
    el.addEventListener("mouseleave", () => document.body.classList.remove("kursor-ssylka"));
  });
}

function initTarify() {
  const dannye = [
    {
      klass: "tarif-gost",
      metka: "1 день",
      podpis: "Абонемент",
      zag: "Гостевой визит",
      tekst: "Часы в день визита не ограничены",
      punkty: ["Кардио и силовые", "Без заморозки", "Знакомство с клубом"],
    },
    {
      klass: "tarif-kvartal",
      metka: "90 дней",
      podpis: "Абонемент",
      zag: "Безлимит 3 месяца",
      tekst: "Ритм без лимита посещений",
      punkty: ["Входы в часы работы", "1 заморозка до 14 дней", "Скидки по программе"],
    },
    {
      klass: "tarif-god",
      metka: "12 мес.",
      podpis: "Абонемент",
      zag: "Годовой",
      tekst: "Для постоянных тренировок",
      punkty: ["Безлимит на срок", "До 45 дней заморозки", "Приоритет на группы"],
    },
  ];
  const setka = $("plansGrid");
  if (!setka) return;
  setka.innerHTML = dannye
    .map(
      (t) => `<article class="tarif ${t.klass}">
      <div class="tarif-verh">
        <span class="tarif-metka">${t.metka}</span>
        <span class="tarif-podpis">${t.podpis}</span>
      </div>
      <h3 class="tarif-zag">${t.zag}</h3>
      <p class="tarif-tekst">${t.tekst}</p>
      <ul class="tarif-spisok">${t.punkty.map((p) => `<li>${p}</li>`).join("")}</ul>
    </article>`
    )
    .join("");

  const io = new IntersectionObserver(
    (zapisi) => {
      zapisi.forEach((z) => {
        if (z.isIntersecting) {
          z.target.classList.add("pojavilos-vidno");
          io.unobserve(z.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  document.querySelectorAll("[data-lenty]").forEach((blok) => io.observe(blok));
}

function initGenerator() {
  const idei = ["3× силовая + 2× кардио", "2× функционал + растяжка", "4× full-body + интервалы"];
  const knopki = [ $("generateBtn"), $("generateBtnPlans") ];
  knopki.forEach((kn) => {
    kn?.addEventListener("click", () => {
      const ta = document.querySelector('textarea[name="comment"]');
      if (ta) {
        ta.value = idei[Math.floor(Math.random() * idei.length)];
        sohranitPola();
      }
    });
  });
}

function initVideoStatus() {
  const video = $("heroVideo");
  const status = $("visibilityStatus");
  if (!video || !status) return;
  video.addEventListener("error", () => {
    status.textContent = "Видео не загрузилось — проверьте hero.mp4 (H.264) или откройте через локальный сервер.";
  });
  video.addEventListener("loadeddata", () => {
    if (!status.textContent.includes("не загрузилось")) status.textContent = "Видео активно";
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      video.pause();
      status.textContent = "Вкладка в фоне — видео на паузе";
    } else {
      video.play().catch(() => {});
      status.textContent = "Видео активно";
    }
  });
}

function soobshchenieNetTg(elStatus) {
  const t =
    "Telegram не настроен: в начале app.js заполните TELEGRAM_TOKEN и TELEGRAM_CHAT или localStorage sm_fit_tg_settings_v1 как {\"botToken\":\"...\",\"chatId\":\"...\"}";
  if (elStatus) elStatus.textContent = t;
}

function initVhodReg() {
  const loginForm = $("loginForm");
  const regForm = $("registerForm");
  const stVhod = $("loginStatus");
  const stReg = $("registerStatus");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const stroka = `SM Fitness — вход\n${formaVStroku(loginForm)}\nВремя: ${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    localStorage.setItem(KLUCH_AUTH, JSON.stringify({ email: new FormData(loginForm).get("email"), rezhim: "vhod" }));
    if (!rez.ok && rez.netNastroek) soobshchenieNetTg(stVhod);
    else if (stVhod) stVhod.textContent = rez.ok ? "Отправлено в Telegram." : "Ошибка отправки в Telegram.";
  });

  regForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const stroka = `SM Fitness — регистрация\n${formaVStroku(regForm)}\nВремя: ${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    localStorage.setItem(KLUCH_AUTH, JSON.stringify({ rezhim: "registratsiya" }));
    if (!rez.ok && rez.netNastroek) soobshchenieNetTg(stReg);
    else if (stReg) stReg.textContent = rez.ok ? "Отправлено в Telegram." : "Ошибка отправки в Telegram.";
  });
}

function initOstalnyeFormy() {
  $("saveBtn")?.addEventListener("click", async () => {
    sohranitPola();
    const forma = $("clientForm");
    if (!forma) return;
    const stroka = `SM Fitness — анкета\n${formaVStroku(forma)}\nВремя: ${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    const podsk = $("planHint");
    if (!rez.ok && rez.netNastroek && podsk) soobshchenieNetTg(podsk);
  });

  $("saveBtnPlans")?.addEventListener("click", async () => {
    sohranitPola();
    const forma = $("clientFormPlans");
    if (!forma) return;
    const stroka = `SM Fitness — анкета (страница абонементы)\n${formaVStroku(forma)}\nВремя: ${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    if (!rez.ok && rez.netNastroek) alert("Заполните TELEGRAM_TOKEN и TELEGRAM_CHAT в app.js");
  });

  $("otpravitKonsult")?.addEventListener("click", async () => {
    const konsult = $("consultForm");
    if (!konsult) return;
    const stroka = `SM Fitness — звонок тренера\n${formaVStroku(konsult)}\nВремя: ${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    if (!rez.ok && rez.netNastroek) alert("Настройте Telegram в app.js");
  });

  $("knopkaZamorozka")?.addEventListener("click", async () => {
    const zam = $("formaZamorozka");
    if (!zam) return;
    const stroka = `SM Fitness — заморозка\n${formaVStrokuPoPolyam(zam)}\n${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    if (!rez.ok && rez.netNastroek) alert("Настройте Telegram в app.js");
  });

  $("knopkaProbnoe")?.addEventListener("click", async () => {
    const prob = $("formaProbnoe");
    if (!prob) return;
    const stroka = `SM Fitness — пробное\n${formaVStrokuPoPolyam(prob)}\n${new Date().toLocaleString("ru-RU")}`;
    const rez = await otpravitVTelegram(stroka);
    if (!rez.ok && rez.netNastroek) alert("Настройте Telegram в app.js");
  });
}

function initKlavishi() {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      pereklyuchitOkno("loginModal", false);
      pereklyuchitOkno("registerModal", false);
      pereklyuchitOkno("videoModal", false);
    }
  });
}

function otkrytVhodPoAdresu() {
  const rezhim = new URLSearchParams(window.location.search).get("auth");
  if (rezhim === "login") pereklyuchitOkno("loginModal", true);
  if (rezhim === "register") pereklyuchitOkno("registerModal", true);
}

function start() {
  initOkna();
  initSkrollPolosa();
  initKursor();
  initTarify();
  initGenerator();
  initVideoStatus();
  initVhodReg();
  initOstalnyeFormy();
  initKlavishi();

  document.querySelectorAll(".pole-sokhr").forEach((el) => el.addEventListener("input", sohranitPola));
  vosstanovitPola();
  otkrytVhodPoAdresu();
}

document.addEventListener("DOMContentLoaded", start);
