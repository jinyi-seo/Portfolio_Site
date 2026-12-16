let isSignupMode = false; // false: 로그인 모드, true: 회원가입 모드

$(document).ready(function () {
  updateAuthUI();   // 페이지 로드 시 현재 로그인 상태 확인 및 화면(UI) 동기화
  initAuthEvents(); // E. 회원가입/로그인/로그아웃 이벤트
});

// ==========================================
// [공통 함수] 로그인 여부에 따라 상단 버튼 및 게시판 잠금 상태 전환
// ==========================================
function updateAuthUI() {
  const currentUser = sessionStorage.getItem("loggedInUser");

  if (currentUser) {
    // 1. 로그인 된 상태
    $("#user-greeting").text(`${currentUser}님`).show();
    $("#auth-action-btn")
    .html('<i class="fa-solid fa-right-from-bracket"></i> <span class="btn-text">LOGOUT</span>');

    // 비공개 아카이브 잠금 해제 및 비공개 작품 카드 렌더링
    $("#board-locked").hide();
    $("#board-content").fadeIn(200);
    renderPrivatePortfolio();
  } else {
    // 2. 비로그인 상태
    $("#user-greeting").hide().text("");
    $("#auth-action-btn")
    .html('<i class="fa-solid fa-circle-user"></i> <span class="btn-text">LOGIN</span>');

    // 비공개 아카이브 잠금 및 내부 카드 비우기 (개발자 도구 노출 방지)
    $("#board-content").hide();
    $("#private-portfolio-grid").empty();
    $("#board-locked").show();
  }
}

// ==========================================
// [E] 회원가입 & 로그인 & 로그아웃 처리
// ==========================================
function initAuthEvents() {
  // 1. 우측 상단 파란색 버튼 클릭 시 (로그인 상태면 로그아웃, 아니면 모달 열기)
  $("#auth-action-btn").on("click", function () {
    const currentUser = sessionStorage.getItem("loggedInUser");

    if (currentUser) {
      // 로그아웃 처리
      if (confirm("로그아웃 하시겠습니까?")) {
        sessionStorage.removeItem("loggedInUser");
        updateAuthUI();
        alert("로그아웃 되었습니다.");
      }
    } else {
      // 로그인/회원가입 모달 열기 (기본은 로그인 모드)
      isSignupMode = false;
      setAuthModalMode();
      $("#auth-modal").fadeIn(200);
    }
  });

  // 2. 로그인 <-> 회원가입 모드 전환 버튼
  $("#toggle-auth-mode").on("click", function () {
    isSignupMode = !isSignupMode;
    setAuthModalMode();
  });

  // 3. 모달 닫기
  $("#close-auth-modal").on("click", function () {
    $("#auth-modal").fadeOut(200);
  });

  // 4. 로그인/회원가입 폼 제출 처리
  $("#auth-form").on("submit", function (e) {
    e.preventDefault();
    const userId = $("#user-id").val().trim();
    const userPw = $("#user-pw").val().trim();
    const $error = $("#auth-error");

    // [상태 안내: 입력 오류 검증]
    if (userId.length < 3 || userPw.length < 4) {
      $error.text("⚠ 아이디는 3자 이상, 비밀번호는 4자 이상 입력해 주세요.");
      return;
    }

    // localStorage에서 기존 회원 목록 불러오기 (없으면 빈 배열)
    const users = JSON.parse(localStorage.getItem("portfolio_users") || "[]");

    if (isSignupMode) {
      // --- 회원가입 로직 ---
      const isDuplicate = users.some((u) => u.id === userId);
      if (isDuplicate) {
        $error.text("⚠ 이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.");
        return;
      }

      users.push({ id: userId, pw: userPw });
      localStorage.setItem("portfolio_users", JSON.stringify(users));

      alert("회원가입이 완료되었습니다! 자동 로그인됩니다.");
      sessionStorage.setItem("loggedInUser", userId);
      $("#auth-modal").fadeOut(200);
      updateAuthUI();
    } else {
      // --- 로그인 로직 ---
      const matchedUser = users.find((u) => u.id === userId && u.pw === userPw);
      if (!matchedUser) {
        $error.text("⚠ 아이디 또는 비밀번호가 일치하지 않습니다.");
        return;
      }

      sessionStorage.setItem("loggedInUser", userId);
      $("#auth-modal").fadeOut(200);
      updateAuthUI();
    }
  });
}

// 모달 UI 텍스트를 현재 모드(로그인/회원가입)에 맞게 변경하는 보조 함수
function setAuthModalMode() {
  $("#auth-form")[0].reset();
  $("#auth-error").text("");

  if (isSignupMode) {
    $("#auth-title").text("JOIN");
    $("#auth-submit-btn").text("가입 하기");
    $("#toggle-auth-mode").text("이미 계정이 있으신가요? 로그인으로 전환");
  } else {
    $("#auth-title").text("LOGIN");
    $("#auth-submit-btn").text("로그인");
    $("#toggle-auth-mode").html('<i class="fa-solid fa-user-plus"></i> 회원가입');
  }
}

// ==========================================
// [F] 로그인한 회원에게만 비공개 포트폴리오 렌더링
// ==========================================
function renderPrivatePortfolio() {
  const $privateGrid = $("#private-portfolio-grid");
  $privateGrid.empty();

  // main.js에서 불러온 전체 데이터 중 isPrivate가 true인 항목만 필터링
  const privateItems = allPortfolioData.filter((item) => item.isPrivate === true);

  if (privateItems.length === 0) {
    $privateGrid.append('<p class="status-box">현재 등록된 비공개 작품이 없습니다.</p>');
    return;
  }

  privateItems.forEach(function (item) {
    const badgeText =
      item.type === "webtoon"
        ? '<i class="fa-solid fa-lock"></i> 비공개 웹툰/아트'
        : '<i class="fa-solid fa-lock"></i> 비공개 프로젝트';

    const $card = $(`
      <div class="card" data-id="${item.id}">
        <img src="${item.thumbnail}" alt="${item.title}" loading="lazy" />
        <div class="card-body">
          <span class="badge" style="background:#f3e8ff; color:#6b21a8;">${badgeText}</span>
          <h3>${item.title}</h3>
          <p>${item.summary}</p>
        </div>
      </div>
    `);
    $privateGrid.append($card);
  });
}