document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('news-grid');
    const loading = document.getElementById('loading');
    const error = document.getElementById('error');
    const refreshBtn = document.getElementById('refresh-btn');
    const lastUpdated = document.getElementById('last-updated');
    const searchInput = document.getElementById('detailed-search');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const viewCardBtn = document.getElementById('view-card-btn');
    const viewListBtn = document.getElementById('view-list-btn');
    const exportBtn = document.getElementById('export-btn');
    const weatherTicker = document.getElementById('weather-ticker');
    const newsSection = document.getElementById('news-section');
    const companySection = document.getElementById('company-section');
    const corpCodeInput = document.getElementById('corp-code-input');
    const corpSearchBtn = document.getElementById('corp-search-btn');
    const companyResult = document.getElementById('company-result');
    const errorMessage = document.getElementById('error-message');

    let allNews = [];
    let currentCategory = 'all';
    let bookmarks = JSON.parse(localStorage.getItem('nice_news_bookmarks') || '[]');

    const fetchWeather = async () => {
        try {
            const response = await fetch('/api/weather');
            const data = await response.json();
            if (data.success) {
                renderWeather(data.data);
            }
        } catch (err) {
            console.error('Weather fetch error:', err);
        }
    };

    const renderWeather = (weatherItems) => {
        weatherTicker.innerHTML = '';
        const items = [...weatherItems, ...weatherItems];
        items.forEach(item => {
            const span = document.createElement('div');
            span.className = 'weather-item';
            span.innerHTML = `
                <span class="weather-city">${item.name}</span>
                <span class="weather-text">${item.text}</span>
                <span class="weather-temp">${item.temp}°${item.unit}</span>
            `;
            weatherTicker.appendChild(span);
        });
    };

    const fetchNews = async (category = 'all') => {
        currentCategory = category;
        
        // UI Reset
        grid.classList.add('hidden');
        error.classList.add('hidden');
        loading.classList.remove('hidden');
        
        if (category === 'bookmarks') {
            allNews = bookmarks;
            renderNews(allNews);
            updateTime();
            return;
        }

        try {
            const response = await fetch(`/api/news?category=${category}`);
            const data = await response.json();
            
            if (data.success) {
                allNews = data.data;
                renderNews(allNews);
                updateTime();
            } else {
                showError(data.message);
            }
        } catch (err) {
            console.error('Failed to fetch news:', err);
            showError('뉴스 데이터를 가져오는데 실패했습니다.');
        }
    };

    const fetchCompany = async () => {
        const corpCode = corpCodeInput.value.trim();
        if (corpCode.length !== 8) {
            alert('고유번호 8자리를 입력해주세요.');
            return;
        }

        loading.classList.remove('hidden');
        error.classList.add('hidden');
        companyResult.innerHTML = '';

        try {
            const response = await fetch(`/api/company?corp_code=${corpCode}`);
            const data = await response.json();
            
            loading.classList.add('hidden');
            if (data.success) {
                renderCompany(data.data);
            } else {
                showError(data.message);
            }
        } catch (err) {
            loading.classList.add('hidden');
            showError('기업정보 조회 중 오류가 발생했습니다.');
        }
    };

    const renderCompany = (data) => {
        const fields = [
            { label: '정식명칭', value: data.corp_name },
            { label: '영문명칭', value: data.corp_name_eng },
            { label: '대표자명', value: data.ceo_nm },
            { label: '법인구분', value: data.corp_cls === 'Y' ? '유가증권' : data.corp_cls === 'K' ? '코스닥' : data.corp_cls === 'N' ? '코넥스' : '기타' },
            { label: '종목코드', value: data.stock_code || '-' },
            { label: '사업자번호', value: data.bizr_no },
            { label: '법인번호', value: data.jurir_no },
            { label: '주소', value: data.adres },
            { label: '홈페이지', value: data.hm_url ? `<a href="${data.hm_url}" target="_blank">${data.hm_url}</a>` : '-' },
            { label: '전화번호', value: data.phn_no },
            { label: '팩스번호', value: data.fax_no },
            { label: '업종코드', value: data.induty_code },
            { label: '설립일', value: data.est_dt },
            { label: '결산월', value: data.acc_mt + '월' }
        ];

        companyResult.innerHTML = fields.map(f => `
            <div class="info-item">
                <div class="info-label">${f.label}</div>
                <div class="info-value">${f.value}</div>
            </div>
        `).join('');
    };

    const renderNews = (newsItems) => {
        loading.classList.add('hidden'); // Ensure loading is hidden
        grid.innerHTML = '';
        const searchTerm = searchInput.value.toLowerCase();
        
        const filteredItems = newsItems.filter(item => 
            item.title.toLowerCase().includes(searchTerm) || 
            item.summary.toLowerCase().includes(searchTerm)
        );

        if (filteredItems.length === 0) {
            grid.innerHTML = `
                <div class="news-card" style="grid-column: 1 / -1; text-align: center; padding: 6rem 2rem;">
                    <p style="color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.1em;">No articles found</p>
                </div>
            `;
        } else {
            filteredItems.forEach((item, index) => {
                const isBookmarked = bookmarks.some(b => b.link === item.link);
                const card = document.createElement('div');
                
                let bentoClass = '';
                if (index === 0) bentoClass = 'news-card--large';
                else if (index === 1 || index === 2) bentoClass = 'news-card--medium';
                
                card.className = `news-card ${bentoClass}`;
                card.style.animationDelay = `${index * 0.05}s`;
                
                card.innerHTML = `
                    <div class="news-meta">
                        <span class="news-source">${escapeHtml(item.source)}</span>
                        <div class="news-meta-right">
                            <span class="news-time">${escapeHtml(item.time)}</span>
                            <button class="bookmark-toggle ${isBookmarked ? 'active' : ''}" data-link="${item.link}">
                                ${isBookmarked ? '★' : '☆'}
                            </button>
                        </div>
                    </div>
                    <a href="${item.link}" target="_blank" rel="noopener noreferrer" style="text-decoration: none; color: inherit; display: flex; flex-direction: column; height: 100%;">
                        <h2 class="news-title">${escapeHtml(item.title)}</h2>
                        <p class="news-summary">${escapeHtml(item.summary)}</p>
                    </a>
                `;
                
                const bBtn = card.querySelector('.bookmark-toggle');
                bBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleBookmark(item);
                });

                grid.appendChild(card);
            });
        }
        
        error.classList.add('hidden');
        grid.classList.remove('hidden');
    };

    const toggleBookmark = (item) => {
        const index = bookmarks.findIndex(b => b.link === item.link);
        if (index > -1) {
            bookmarks.splice(index, 1);
        } else {
            bookmarks.push(item);
        }
        localStorage.setItem('nice_news_bookmarks', JSON.stringify(bookmarks));
        
        if (currentCategory === 'bookmarks') {
            renderNews(bookmarks);
        } else {
            renderNews(allNews);
        }
    };

    const showError = (msg) => {
        loading.classList.add('hidden');
        grid.classList.add('hidden');
        error.classList.remove('hidden');
        errorMessage.textContent = msg || '불러오는데 실패했습니다. 다시 시도해주세요.';
    };

    const updateTime = () => {
        const now = new Date();
        const timeString = now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        lastUpdated.textContent = `LAST UPDATED: ${timeString}`;
    };

    const exportToCsv = () => {
        if (allNews.length === 0) return;
        let csvContent = "\uFEFF";
        csvContent += "Source,Time,Title,Link\n";
        allNews.forEach(item => {
            const row = [
                `"${item.source.replace(/"/g, '""')}"`,
                `"${item.time}"`,
                `"${item.title.replace(/"/g, '""')}"`,
                `"${item.link}"`
            ];
            csvContent += row.join(",") + "\n";
        });
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `nice_news_${currentCategory}.csv`);
        link.click();
    };

    const escapeHtml = (unsafe) => {
        if (!unsafe) return '';
        return unsafe.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    };

    // Event Listeners
    refreshBtn.addEventListener('click', () => fetchNews(currentCategory));
    searchInput.addEventListener('input', () => renderNews(allNews));
    corpSearchBtn.addEventListener('click', fetchCompany);
    corpCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchCompany();
    });

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const category = btn.dataset.category;
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            if (category === 'company') {
                newsSection.classList.add('hidden');
                companySection.classList.remove('hidden');
            } else {
                companySection.classList.add('hidden');
                newsSection.classList.remove('hidden');
                fetchNews(category);
            }
        });
    });

    viewCardBtn.addEventListener('click', () => {
        viewCardBtn.classList.add('active');
        viewListBtn.classList.remove('active');
        grid.classList.remove('list-view');
        renderNews(allNews);
    });

    viewListBtn.addEventListener('click', () => {
        viewListBtn.classList.add('active');
        viewCardBtn.classList.remove('active');
        grid.classList.add('list-view');
        renderNews(allNews);
    });

    exportBtn.addEventListener('click', exportToCsv);

    // Initial fetch
    fetchNews('all');
    fetchWeather();
    setInterval(fetchWeather, 600000);
});
