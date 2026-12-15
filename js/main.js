let allPortfolioData = []; // JSON에서 불러온 원본 데이터 저장 배열

$(document).ready(function () {
  initMainSwiper();            // A. 슬라이더 켜기
  initNavigationEvents();      // B. 상단 메뉴/버튼 이벤트 연결
  loadPortfolioData();         // C. JSON 파일 읽어오기
  initPortfolioInteractions(); // D. 필터링 및 상세 모달 이벤트 연결
});

// ==========================================
// [A] Swiper.js 메인 슬라이더 설정
// ==========================================
function initMainSwiper() {
  new Swiper(".main-swiper", {
    loop: true, // 슬라이드 무한 반복
    autoplay: {
      delay: 3500, // 3.5초마다 자동 전환
      disableOnInteraction: false,
    },
    pagination: {
      el: ".swiper-pagination",
      clickable: true,
    }
  });
}

// ==========================================
// [B] 상단 네비게이션 & 버튼 이벤트
// ==========================================
function initNavigationEvents() {
  // 1. 홈페이지 이름 클릭 시 카테고리 창 슬라이드 토글
  $("#brand-dropdown-btn").on("click", function (e) {
    e.stopPropagation(); // 바깥 영역 클릭 이벤트로 전파 방지
    $("#dropdown-menu").stop().slideToggle(200);
    $(this).find("i").toggleClass("fa-list fa-xmark");
  });

  // 화면 다른 곳 클릭 시 드롭다운 닫기
  $(document).on("click", function () {
    $("#dropdown-menu").slideUp(200);
    $("#brand-dropdown-btn i").removeClass("fa-xmark").addClass("fa-list");
  });

  // 2. 드롭다운 메뉴 항목 클릭 시 해당 섹션으로 부드럽게 스크롤 이동
  $(".scroll-link").on("click", function (e) {
    e.preventDefault();
    const targetId = $(this).attr("href");
    const targetOffset = $(targetId).offset().top - 70;

    $("html, body").animate({ scrollTop: targetOffset }, 400);
    $("#dropdown-menu").slideUp(200);
    $("#brand-dropdown-btn i").removeClass("fa-xmark").addClass("fa-list");
  });

  // 3. 우측 상단 CONTACT 버튼 클릭 시 새 창(팝업) 열기
  $("#contact-popup-btn").on("click", function () {
    window.open(
      "contact.html",
      "contactWindow",
      "width=460,height=560,left=200,top=150,scrollbars=yes"
    );
  });
}

// ==========================================
// [C] 포트폴리오 JSON 비동기 통신 & 상태 안내
// ==========================================
async function loadPortfolioData() {
  const $status = $("#portfolio-status");
  const $grid = $("#portfolio-grid");

  $status.text("포트폴리오 데이터를 불러오는 중입니다...").show();
  $grid.empty();

  try {
    const response = await fetch("data/portfolio.json");
    if (!response.ok) {
      throw new Error(`HTTP 오류 (${response.status})`);
    }

    allPortfolioData = await response.json();

    // 일반 PORTFOLIO 영역에는 공개된 작품(!item.isPrivate)만 추출
    const publicItems = allPortfolioData.filter((item) => !item.isPrivate);

    if (publicItems.length === 0) {
      $status.text("등록된 공개 포트폴리오 작품이 없습니다.");
    } else {
      $status.hide();
      renderPortfolioCards(publicItems);
    }

    // 만약 이미 로그인된 상태라면 회원 전용 비공개 작품도 함께 렌더링
    if (sessionStorage.getItem("loggedInUser") && typeof renderPrivatePortfolio === "function") {
      renderPrivatePortfolio();
    }
  } catch (error) {
    console.error("데이터 로드 실패:", error);
    $status
      .text("데이터를 불러오지 못했습니다. (Live Server 또는 웹 서버 환경에서 실행해 주세요)")
      .css("color", "#e74c3c");
  }
}

function renderPortfolioCards(items) {
  const $grid = $("#portfolio-grid");
  $grid.empty();

  if (items.length === 0) {
    $("#portfolio-status").text("해당 카테고리에 등록된 작품이 없습니다.").show();
    return;
  } else {
    $("#portfolio-status").hide();
  }

  items.forEach(function (item) {
    const badgeText = item.type === "webtoon" ? "🎨 웹툰 / 아트" : "💻 소프트웨어 개발";
    const $card = $(`
      <div class="card" data-id="${item.id}">
        <img src="${item.thumbnail}" alt="${item.title}" loading="lazy" />
        <div class="card-body">
          <span class="badge">${badgeText}</span>
          <h3>${item.title}</h3>
          <p>${item.summary}</p>
        </div>
      </div>
    `);
    $grid.append($card);
  });
}

// ==========================================
// [D] 카테고리 필터링 & 세로 스크롤 상세 모달
// ==========================================
function initPortfolioInteractions() {
  // 1. 카테고리 필터 버튼 클릭 이벤트 (공개 작품 중에서만 필터링)
  $(".filter-btn").on("click", function () {
    $(".filter-btn").removeClass("active");
    $(this).addClass("active");

    const filterType = $(this).data("filter");
    const publicItems = allPortfolioData.filter((item) => !item.isPrivate);

    if (filterType === "all") {
      renderPortfolioCards(publicItems);
    } else {
      const filtered = publicItems.filter((item) => item.type === filterType);
      renderPortfolioCards(filtered);
    }
  });

  // 2. 공개 카드(#portfolio-grid) 및 비공개 카드(#private-portfolio-grid) 모두 클릭 시 상세 모달 열기
  $("#portfolio-grid, #private-portfolio-grid").on("click", ".card", function () {
    const itemId = $(this).data("id");
    const item = allPortfolioData.find((data) => data.id === itemId);
    if (!item) return;

    $("#modal-title").text(item.title);
    $("#modal-meta").text(`분야/기술: ${item.techOrGenre}`);
    $("#modal-summary").text(item.summary);

    if (item.link) {
      $("#modal-link").attr("href", item.link).show();
    } else {
      $("#modal-link").hide();
    }

    const $imageContainer = $("#modal-images");
    $imageContainer.empty();

    item.images.forEach(function (imgUrl) {
      $imageContainer.append(`<img src="${imgUrl}" alt="${item.title} 상세 이미지" loading="lazy" />`);
    });

    $(".modal-content").scrollTop(0);
    $("#detail-modal").fadeIn(200);
  });

  // 3. 모달 닫기
  $("#close-modal").on("click", function () {
    $("#detail-modal").fadeOut(200);
  });

  $("#detail-modal").on("click", function (e) {
    if (e.target === this) {
      $(this).fadeOut(200);
    }
  });
}