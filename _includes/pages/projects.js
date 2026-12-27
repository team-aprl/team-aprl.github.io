(() => {
  const section = document.querySelector("#funded-projects");
  if (!section) return;
  let activeProjectRoleFilter = "all";

  const labels = {
    en: {
      Current: "Current",
      CurrentSummary: "Current Projects",
      Completed: "Completed",
      Role: "Role",
      Period: "Period",
      "Funding Source": "Funding Source",
      Program: "Program",
      Title: "Title",
    },
    ko: {
      Current: "진행 중",
      CurrentSummary: "진행 중인 과제",
      Completed: "완료",
      Role: "역할",
      Period: "기간",
      "Funding Source": "지원기관",
      Program: "사업명",
      Title: "과제명",
    },
  };

  const projects = {
    "Regional AX Innovation Technology Development Program": {
      title: "지역거점 AX 혁신 기술개발사업",
      meta: {
        Role: "참여 (1공)",
        "Funding Source": "과학기술정보통신부",
        Program: "2026년도 지역거점 AX 혁신 기술개발사업(휴머노이드 특화 AX 핵심기술개발)",
        Title: "완전자율로봇 다중 감각 인식 센싱 기술개발",
      },
    },
    "4P3S Science and Technology Innovation Support Program": {
      title: "4극3특 과학기술혁신지원사업",
      meta: {
        Role: "참여 (0공)",
        "Funding Source": "과학기술정보통신부",
        Program: "2026년도 4극3특 과학기술혁신지원사업(대경권)",
        Title: "형태증강 기술 기반 멀티암 로봇기술 개발",
      },
    },
    "Robot Industry Technology Development Program": {
      title: "로봇산업기술개발사업",
      meta: {
        Role: "공동연구책임자 (1공)",
        "Funding Source": "산업통상자원부",
        Program: "2026년도 로봇산업기술개발사업(로봇산업핵심기술개발)",
        Title: "휴머노이드 및 사족보행 로봇의 비정형 공간주행을 위한 VLM 기반 공간지능 Robot Foundation Model(RFM) 개발",
      },
    },
    "Basic Research Laboratory (Exploratory Type)": {
      title: "기초연구실(개척형)",
      meta: {
        Role: "참여 (1공)",
        "Funding Source": "과학기술정보통신부",
        Program: "기초연구사업, 기초연구실(개척형) 2026",
        Title: "물리 에이전트 AI 기반 형태발생적 모빌리티 협력 지능 기초연구",
      },
    },
    "Industry Project 2026-1 (Confidential)": {
      title: "산업 과제 2026-1 (비공개)",
      meta: {
        Role: "연구책임자 (0책)",
        "Funding Source": "산업체",
        Program: "산학 기술용역",
        Title: "공장 환경에서의 맵핑 및 위치인식",
      },
    },
    "NRF Early-career Research Program (Type B)": {
      title: "신진연구(유형B)",
      meta: {
        Role: "연구책임자 (1책)",
        "Funding Source": "과학기술정보통신부",
        Program: "기초연구사업, 우수신진연구 유형 B 2026",
        Title: "암묵적 인간 지시를 이해하고 상호작용하는 다중 자율 모빌리티를 위한 메모리 증강 공간지능 개발",
      },
    },
    "Glocal Lab": {
      title: "글로컬랩",
      meta: {
        Role: "참여 (1공)",
        "Funding Source": "교육부",
        Program: "이공분야 학술연구지원사업, 글로컬랩 2025",
        Title: "DGIST 로봇및기계전자공학연구소 트랜스휴먼 로보틱스 연구센터",
      },
    },
    InnoCORE: {
      title: "이노코어",
      meta: {
        Role: "참여 (0공)",
        "Funding Source": "과학기술정보통신부",
        Title: "바이오-임바디드 피지컬 AI DGIST 팀",
      },
    },
    "AI Star Fellowship": {
      title: "AI스타펠로우십",
      meta: {
        Role: "참여 (0공)",
        "Funding Source": "과학기술정보통신부",
        Title: "인간 중심 공생형 임바디드 AI 시스템",
      },
    },
    "Start-up": {
      title: "정착연구",
      meta: {
        Role: "연구책임자 (0책)",
        Title: "자가진화형 로봇-웹 내비게이션 지능",
      },
    },
    P2P: {
      title: "P2P",
      meta: {
        Role: "참여 (1공)",
        "Funding Source": "산업통상자원부",
        Program: "자율주행기술개발혁신사업, 한국산업기술기획평가원",
        Title: "지정구역 기반 Point-to-Point 이동을 위한 Lv.4 승합차급 자율주행 차량 플랫폼 기술 개발",
      },
    },
    "N-HRHR": {
      title: "N-HRHR",
      meta: {
        Role: "참여 (0공)",
        Title: "대형 로봇 시대의 인간-로봇 협업 공존 탐색",
      },
    },
  };

  function setMetaValue(span, value) {
    const label = span.querySelector("b");
    span.textContent = "";
    span.appendChild(label);
    String(value)
      .split("\n")
      .forEach((part, index) => {
        if (index > 0) span.appendChild(document.createElement("br"));
        span.appendChild(document.createTextNode(part));
      });
  }

  function cacheOriginals() {
    section.querySelectorAll(".project-card").forEach((card) => {
      const title = card.querySelector("h3");
      if (!title || card.dataset.projectKey) return;
      card.dataset.projectKey = title.textContent.trim();
      title.dataset.en = title.textContent.trim();
      card.querySelectorAll(".publication-meta span").forEach((span) => {
        const label = span.querySelector("b");
        if (!label) return;
        const labelText = label.textContent.trim();
        span.dataset.enLabel = labelText;
        span.dataset.enValue = Array.from(span.childNodes)
          .filter((node) => node !== label)
          .map((node) => (node.nodeName === "BR" ? "\n" : node.textContent))
          .join("")
          .trim();
      });
    });
  }

  function setLanguage(language) {
    section.querySelectorAll("[data-project-lang]").forEach((button) => {
      const active = button.dataset.projectLang === language;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const textKey = language === "ko" ? "textKo" : "textEn";
    section.querySelectorAll("[data-text-en][data-text-ko]").forEach((el) => {
      el.innerHTML = el.dataset[textKey];
    });

    section.querySelectorAll(".project-status-row span, .publication-year .project-section-label, .project-card .pub-badge").forEach((element) => {
      const original = element.dataset.en || element.textContent.trim();
      element.dataset.en = original;
      const labelKey = element.closest(".project-status-row") && original === "Current" ? "CurrentSummary" : original;
      element.textContent = labels[language][labelKey] || original;
    });

    section.querySelectorAll(".project-card").forEach((card) => {
      const key = card.dataset.projectKey;
      const localized = projects[key];
      const title = card.querySelector("h3");
      if (title) title.textContent = language === "ko" && localized ? localized.title : title.dataset.en;

      card.querySelectorAll(".publication-meta span").forEach((span) => {
        const label = span.querySelector("b");
        if (!label) return;
        const enLabel = span.dataset.enLabel;
        const enValue = span.dataset.enValue;
        label.textContent = labels[language][enLabel] || enLabel;
        const koValue = localized && localized.meta ? localized.meta[enLabel] : "";
        setMetaValue(span, language === "ko" && koValue ? koValue : enValue);
      });
    });
    applyProjectRoleFilter();
  }

  const currentCount = section.querySelectorAll(".project-current-list .project-card").length;
  const completedCount = section.querySelectorAll(".project-completed-list .project-card").length;
  const totalCount = currentCount + completedCount;
  const currentCountEl = section.querySelector("[data-project-count='current']");
  const completedCountEl = section.querySelector("[data-project-count='completed']");
  const headingMetaEl = section.querySelector(".projects-heading-meta");
  if (completedCountEl) completedCountEl.textContent = String(completedCount);
  if (headingMetaEl) {
    const enRaw = headingMetaEl.dataset.textEn || "";
    const koRaw = headingMetaEl.dataset.textKo || "";
    const enDot = enRaw.lastIndexOf("·");
    const koDot = koRaw.lastIndexOf("·");
    const enSuffix = enDot !== -1 ? ` &middot; ${enRaw.slice(enDot + 1).trim()}` : "";
    const koSuffix = koDot !== -1 ? ` &middot; ${koRaw.slice(koDot + 1).trim()}` : "";
    headingMetaEl.dataset.textEn = `${totalCount} projects (${currentCount} current, ${completedCount} completed)${enSuffix}`;
    headingMetaEl.dataset.textKo = `총 ${totalCount}건 (진행 중 ${currentCount}건 · 완료 ${completedCount}건)${koSuffix}`;
  }

  function applyProjectRoleFilter() {
    const filtering = activeProjectRoleFilter !== "all";
    section.querySelectorAll("[data-project-role-filter]").forEach((button) => {
      const active = button.dataset.projectRoleFilter === activeProjectRoleFilter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    let visibleCurrent = 0;
    section.querySelectorAll(".project-current-list .project-card").forEach((card) => {
      const roles = (card.dataset.projectRoles || "").split(/\s+/).filter(Boolean);
      const hidden = filtering && !roles.includes(activeProjectRoleFilter);
      card.classList.toggle("is-hidden", hidden);
      if (!hidden) visibleCurrent += 1;
    });

    if (currentCountEl) {
      currentCountEl.textContent = filtering ? `${visibleCurrent} / ${currentCount}` : String(currentCount);
    }

    section.querySelector(".project-completed-group").hidden = filtering;
  }

  function revealScheduledFigures() {
    const params = new URLSearchParams(window.location.search);
    const forceReveal = params.get("preview-figures") === "1";
    const now = Date.now();
    section.querySelectorAll(".project-figure-placeholder[data-reveal-after]").forEach((placeholder) => {
      const revealAt = Date.parse(placeholder.dataset.revealAfter || "");
      if (!forceReveal && (!Number.isFinite(revealAt) || now < revealAt)) return;
      const link = document.createElement("a");
      link.className = "publication-figure";
      link.href = placeholder.dataset.revealHref || "";
      const img = document.createElement("img");
      img.src = placeholder.dataset.revealSrc || "";
      img.alt = placeholder.dataset.revealAlt || "";
      if (placeholder.dataset.revealWidth) img.width = Number(placeholder.dataset.revealWidth);
      if (placeholder.dataset.revealHeight) img.height = Number(placeholder.dataset.revealHeight);
      img.loading = "lazy";
      img.decoding = "async";
      link.appendChild(img);
      placeholder.replaceWith(link);
    });
  }

  revealScheduledFigures();
  cacheOriginals();
  setLanguage("en");
  section.querySelectorAll("[data-project-role-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextFilter = button.dataset.projectRoleFilter || "all";
      activeProjectRoleFilter = nextFilter === "all" || activeProjectRoleFilter === nextFilter ? "all" : nextFilter;
      applyProjectRoleFilter();
    });
  });
  section.querySelectorAll("[data-project-lang]").forEach((button) => {
    button.addEventListener("click", () => setLanguage(button.dataset.projectLang));
  });
})();
