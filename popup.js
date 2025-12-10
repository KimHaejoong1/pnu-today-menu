const MEAL_TIMES = {
  breakfast: '08:00 - 11:00',
  lunch: '11:00 - 17:00',
  dinner: '17:00 - 18:30'
};

let mealData = {
  breakfast: [],
  lunch: [],
  dinner: []
};

// 오늘 날짜 표시
function displayDate() {
  const today = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' };
  document.getElementById('today-date').textContent = today.toLocaleDateString('ko-KR', options);
}

// 현재 시간에 맞는 식사 탭 선택
function getDefaultMealTab() {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 17) return 'lunch';
  return 'dinner';
}

// 식단 데이터 파싱
function parseMealData(doc) {
  const data = {
    breakfast: [],
    lunch: [],
    dinner: []
  };

  const mealTypes = ['breakfast', 'lunch', 'dinner'];
  
  // ID로 직접 찾기 (maea1-1: 조식, maea1-2: 중식, maea1-3: 석식)
  const panels = [
    doc.querySelector('#maea1-1'),
    doc.querySelector('#maea1-2'),
    doc.querySelector('#maea1-3')
  ];
  
  panels.forEach((panel, index) => {
    if (!panel) return;
    const mealType = mealTypes[index];
    
    // meal-item 클래스를 가진 ul 안의 li 찾기
    const menuItems = panel.querySelectorAll('.meal-item li');
    
    menuItems.forEach(li => {
      const menuItem = parseMenuItem(li);
      if (menuItem) {
        data[mealType].push(menuItem);
      }
    });
  });

  return data;
}

// 메뉴 아이템 파싱
function parseMenuItem(li) {
  const menuItem = {};
  
  // div.header 안의 p 태그에서 제목+가격 (예: "정식-5,500원")
  const headerP = li.querySelector('div.header p');
  if (headerP) {
    menuItem.title = headerP.textContent.trim();
  }
  
  // span.place에서 위치 (예: "금정회관 교직원 식당")
  const placeEl = li.querySelector('span.place');
  if (placeEl) {
    menuItem.location = placeEl.textContent.trim();
  }
  
  // div.header 바깥의 p 태그에서 메뉴 항목들
  const allP = li.querySelectorAll('p');
  allP.forEach(p => {
    // header 안의 p는 제외
    if (!p.closest('div.header')) {
      const text = p.textContent.trim();
      if (text && text.length > 3) {
        // 줄바꿈을 쉼표+공백으로 변환
        menuItem.items = text.split('\n').map(s => s.trim()).filter(s => s).join(', ');
      }
    }
  });
  
  if (menuItem.title || menuItem.items) {
    return menuItem;
  }
  return null;
}

// 식단 정보 가져오기
async function fetchMealData() {
  try {
    const response = await fetch('https://onestop.pusan.ac.kr/');
    const html = await response.text();
    
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    mealData = parseMealData(doc);
    
    // 기본 탭으로 표시
    const defaultTab = getDefaultMealTab();
    setActiveTab(defaultTab);
    displayMeal(defaultTab);
    
  } catch (error) {
    console.error('식단 정보를 가져오는 중 오류 발생:', error);
    showError();
  }
}

// 에러 표시
function showError() {
  const content = document.getElementById('meal-content');
  content.innerHTML = `
    <div class="error">
      <div class="error-icon">😢</div>
      <p>식단 정보를 불러올 수 없습니다</p>
      <button class="retry-btn" onclick="location.reload()">다시 시도</button>
    </div>
  `;
}

// 메뉴 없음 표시
function showNoMenu(mealType) {
  const content = document.getElementById('meal-content');
  const message = mealType === 'breakfast' 
    ? '방학기간에는 조식을 운영하지 않습니다' 
    : '등록된 메뉴가 없습니다';
  
  content.innerHTML = `
    <div class="no-menu">
      <div class="no-menu-icon">🍽️</div>
      <p>${message}</p>
    </div>
  `;
}

// 메뉴 카드 생성
function createMenuCard(menu) {
  let title = menu.title || '';
  let items = menu.items || '';
  let price = '';
  
  // title에서 가격 추출 (예: "정식-5,500원" → title: "정식", price: "5,500원")
  const priceMatch = title.match(/(\d{1,2},?\d{3}원)/);
  if (priceMatch) {
    price = priceMatch[1];
    title = title.replace(/\s*-?\s*\d{1,2},?\d{3}원/, '').trim();
  }
  
  // & 를 보기 좋게 변환
  title = title.replace(/&amp;/g, '&');
  
  return `
    <div class="menu-card">
      <div class="menu-header">
        <div class="menu-title-row">
          <span class="menu-title">${title || '식단'}</span>
          ${menu.location ? `<span class="menu-location">${menu.location}</span>` : ''}
        </div>
        ${price ? `<span class="menu-price">${price}</span>` : ''}
      </div>
      ${items ? `<div class="menu-items">${items}</div>` : ''}
    </div>
  `;
}

// 식사 시간 표시
function displayMealTime(mealType) {
  const timeEl = document.getElementById('meal-time');
  timeEl.textContent = MEAL_TIMES[mealType];
}

// 식단 표시
function displayMeal(mealType) {
  const content = document.getElementById('meal-content');
  const meals = mealData[mealType];
  
  displayMealTime(mealType);
  
  if (!meals || meals.length === 0) {
    showNoMenu(mealType);
    return;
  }
  
  const menuHTML = meals.map(menu => createMenuCard(menu)).join('');
  content.innerHTML = `<div class="menu-list">${menuHTML}</div>`;
}

// 활성 탭 설정
function setActiveTab(mealType) {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.remove('active');
    if (tab.dataset.meal === mealType) {
      tab.classList.add('active');
    }
  });
}

// 탭 클릭 이벤트
function setupTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const mealType = tab.dataset.meal;
      setActiveTab(mealType);
      displayMeal(mealType);
    });
  });
}

// 초기화
document.addEventListener('DOMContentLoaded', () => {
  displayDate();
  setupTabs();
  fetchMealData();
});
