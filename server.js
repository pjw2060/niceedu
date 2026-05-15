const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const path = require('path');

// Manual .env loader if dotenv is not installed
if (fs.existsSync('.env')) {
    const envContent = fs.readFileSync('.env', 'utf8');
    envContent.split('\n').forEach(line => {
        const [key, ...valueParts] = line.split('=');
        if (key && valueParts.length > 0) {
            process.env[key.trim()] = valueParts.join('=').trim();
        }
    });
}

const app = express();
const port = 3000;

app.use(cors());
app.use(express.static('public'));

app.get('/api/weather', async (req, res) => {
    try {
        const apiKey = process.env.WEATHER_API_KEY;
        const url = `http://dataservice.accuweather.com/currentconditions/v1/topcities/50?apikey=${apiKey}&language=ko-kr`;
        
        const response = await axios.get(url, { timeout: 5000 });
        
        const weatherData = response.data.map(city => ({
            name: city.LocalizedName,
            text: city.WeatherText,
            temp: city.Temperature.Metric.Value,
            unit: city.Temperature.Metric.Unit
        }));
        
        res.json({ success: true, data: weatherData });
    } catch (error) {
        console.error('Weather API error:', error.message);
        res.status(500).json({ success: false, message: '날씨 정보를 가져오는데 실패했습니다.' });
    }
});

app.get('/api/company', async (req, res) => {
    const { corp_code } = req.query;
    if (!corp_code || corp_code.length !== 8) {
        return res.status(400).json({ success: false, message: '유효한 고유번호 8자리를 입력해주세요.' });
    }

    try {
        const apiKey = process.env.DART_API_KEY;
        const url = `https://opendart.fss.or.kr/api/company.json?crtfc_key=${apiKey}&corp_code=${corp_code}`;
        
        const response = await axios.get(url, { timeout: 10000 });
        
        if (response.data.status === '000') {
            res.json({ success: true, data: response.data });
        } else {
            res.json({ success: false, message: response.data.message || '데이터를 찾을 수 없습니다.' });
        }
    } catch (error) {
        console.error('DART API error:', error.message);
        res.status(500).json({ success: false, message: '기업정보를 가져오는데 실패했습니다.' });
    }
});

app.get('/api/news', async (req, res) => {
    console.log(`[${new Date().toISOString()}] News Request: category=${req.query.category}`);
    try {
        const category = req.query.category || 'all';
        let queryStr = '나이스평가정보';
        
        if (category === 'enterprise') queryStr += ' 기업정보 ESG';
        else if (category === 'credit') queryStr += ' 개인신용평가';
        else if (category === 'mydata') queryStr += ' 마이데이터 신사업';

        const query = encodeURIComponent(queryStr);
        const url = `https://news.google.com/rss/search?q=${query}&hl=ko&gl=KR&ceid=KR:ko`;
        
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            timeout: 15000 // Increase timeout to 15s
        });
        
        const $ = cheerio.load(response.data, { xmlMode: true });
        const newsList = [];
        
        $('item').each((i, element) => {
            const title = $(element).find('title').text();
            const link = $(element).find('link').text();
            const pubDate = $(element).find('pubDate').text();
            const source = $(element).find('source').text();
            const description = $(element).find('description').text();
            
            let summary = title;
            const descHtml = cheerio.load(description);
            if (descHtml.text()) {
                summary = descHtml.text().trim();
            }
            
            const dateObj = new Date(pubDate);
            const timeStr = !isNaN(dateObj) ? dateObj.toLocaleDateString('ko-KR') + ' ' + dateObj.toLocaleTimeString('ko-KR', {hour: '2-digit', minute:'2-digit'}) : pubDate;
            
            if (title && link) {
                newsList.push({ title, link, summary, source, time: timeStr });
            }
        });
        
        res.json({ success: true, data: newsList });
    } catch (error) {
        console.error(`[${new Date().toISOString()}] News error:`, error.message);
        res.status(500).json({ success: false, message: '뉴스 스크래핑에 실패했습니다. 네트워크 상태를 확인해주세요.' });
    }
});

app.get('/api/config', (req, res) => {
    res.json({
        supabaseUrl: process.env.SUPABASE_URL,
        supabaseKey: process.env.SUPABASE_KEY
    });
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
