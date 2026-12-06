/**
 * 게임 소개 글 (검색용 본문)
 *  - 시작 화면(#title)에는 짧은 소개 + '설명 전체 보기' 단추만 둔다.
 *    (좁은 휴대폰에서 소개 칸이 두 줄만 남고, 게임이 화면 끌기를 막아 더 읽을 수 없던 문제)
 *  - 단추를 누르면 화면 전체 읽기 창에서 끝까지 손가락으로 내려 읽는다.
 *  - 게임하는 동안에는 소개가 화면을 차지하지 않는다. 글은 HTML 에 그대로 있어 검색엔진이 읽는다.
 */
(() => {
  "use strict";
  // #title 이나 소개 글이 이 스크립트보다 뒤에 있는 페이지는 다 읽은 뒤에
  if (
    document.readyState === "loading" &&
    !(document.getElementById("title") && document.querySelector(".seo-about"))
  )
    document.addEventListener("DOMContentLoaded", setup);
  else setup();

  function setup() {
    const about = document.querySelector(".seo-about");
    if (!about) return;
    const title = document.getElementById("title");
    if (!title || title.querySelector(".seo-peek")) return;

    const heading = about.querySelector("h2");
    const first = about.querySelector("p");

    // 시작 화면용 짧은 카드
    const card = document.createElement("div");
    card.className = "seo-peek";
    const h = document.createElement("p");
    h.className = "seo-peek-h";
    h.textContent = heading ? heading.textContent : "게임 소개";
    const p = document.createElement("p");
    p.className = "seo-peek-p";
    p.textContent = first ? first.textContent : "";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "seo-peek-btn";
    btn.textContent = "설명 전체 보기";
    card.append(h, p, btn);
    title.appendChild(card);

    // 전체 읽기 창 (원래 소개 글을 옮겨 담음)
    const sheet = document.createElement("div");
    sheet.className = "seo-sheet";
    sheet.hidden = true;
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", h.textContent);
    const box = document.createElement("div");
    box.className = "seo-sheet-box";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "seo-sheet-x";
    close.setAttribute("aria-label", "닫기");
    close.textContent = "✕";
    const close2 = document.createElement("button");
    close2.type = "button";
    close2.className = "seo-sheet-done";
    close2.textContent = "닫고 게임으로";
    box.append(close, about, close2);
    sheet.appendChild(box);
    document.body.appendChild(sheet);

    // 게임이 화면 끌기 · 키를 막아 두어도 이 창 안에서는 읽을 수 있게
    for (const type of [
      "touchstart",
      "touchmove",
      "wheel",
      "pointerdown",
      "pointermove",
      "keydown",
    ]) {
      sheet.addEventListener(type, (e) => e.stopPropagation(), {
        passive: true,
      });
    }
    let lastFocus = null;
    function open() {
      // 게임이 소개 글을 자기 도움말 칸으로 옮겨 간 경우: 그 칸은 두고 읽기 창에는 사본
      if (!box.querySelector(".seo-about"))
        box.insertBefore(about.cloneNode(true), close2);
      lastFocus = document.activeElement;
      sheet.hidden = false;
      box.scrollTop = 0;
      document.documentElement.classList.add("seo-sheet-open");
      close.focus();
    }
    function shut() {
      sheet.hidden = true;
      document.documentElement.classList.remove("seo-sheet-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      open();
    });
    close.addEventListener("click", shut);
    close2.addEventListener("click", shut);
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet) shut();
    });
    sheet.addEventListener("keydown", (e) => {
      if (e.key === "Escape") shut();
    });
  }
})();
