import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";

let bb;
function getBrowserbase() {
    if (bb) return bb;
    const apiKey = process.env.BROWSERBASE_API_KEY;
    if (!apiKey) return null;
    bb = new Browserbase({ apiKey });
    return bb;
}

export async function checkKeywordRanking(keyword, targetDomain) {
    let browser;
    try {
        const _bb = getBrowserbase();
        if (!_bb) throw new Error('BROWSERBASE_API_KEY is not set.');
        const session = await _bb.sessions.create({ browserSettings: { blockAds: true } });

        // ✅ FIX: wsEndpoint is not a direct property — construct it from session id
        const wsEndpoint = `wss://connect.browserbase.com?apiKey=${process.env.BROWSERBASE_API_KEY}&sessionId=${session.id}`;
        browser = await chromium.connectOverCDP(wsEndpoint);

        const context = await browser.newContext();
        const page = await context.newPage();

        await page.goto('https://www.google.com', { waitUntil: 'networkidle' });
        try {
            const btn = await page.$('button[id="L2AGLb"], form[action*="consent"] button');
            if (btn) { await btn.click(); await page.waitForTimeout(1500); }
        } catch (e) {}

        let found = null;
        let allResults = [];
        const cleanTarget = targetDomain.replace("www.", "").toLowerCase();

        for (let gPage = 0; gPage < 5; gPage++) {
            await page.goto(`https://www.google.com/search?q=${encodeURIComponent(keyword)}&start=${gPage * 10}&num=10&hl=en&gl=us`, { waitUntil: 'networkidle' });

            let pageResults = [];
            for (let retry = 0; retry < 3; retry++) {
                try {
                    await page.waitForSelector('h3', { timeout: 8000 });
                    await page.waitForTimeout(1500);
                    pageResults = await page.evaluate(() =>
                        Array.from(document.querySelectorAll('h3')).map((h3) => {
                            let a = h3.closest('a');
                            if (!a) {
                                let p = h3.parentElement;
                                for (let j = 0; j < 5 && p; j++, p = p.parentElement) {
                                    if (p.tagName === 'A') { a = p; break; }
                                    const sub = p.querySelector('a');
                                    if (sub && sub.contains(h3)) { a = sub; break; }
                                }
                            }
                            if (!a || !a.href.startsWith('http') || a.href.includes('google.com')) return null;
                            let s = '';
                            let c = a.parentElement;
                            for (let j = 0; j < 6 && c; j++, c = c.parentElement) {
                                const text = c.innerText || '';
                                if (text.length > h3.innerText.length + 50) {
                                    s = (text.split('\n').find((l) => l.length > 30 && !l.includes(h3.innerText.substring(0, 20))) || '').trim().substring(0, 300);
                                    if (s) break;
                                }
                            }
                            return { url: a.href, domain: new URL(a.href).hostname.replace('www.', '').toLowerCase(), title: h3.innerText, snippet: s };
                        }).filter(Boolean)
                    );
                    if (pageResults.length > 0) break;
                    await page.reload({ waitUntil: 'networkidle' });
                } catch (err) {
                    if (retry === 2) break;
                    await page.reload({ waitUntil: 'networkidle' });
                }
            }

            for (const r of pageResults) {
                r.position = allResults.length + 1;
                allResults.push(r);
                if (!found && (r.domain.includes(cleanTarget) || cleanTarget.includes(r.domain))) {
                    found = { ...r, page: gPage + 1 };
                }
            }

            if (found) break;
            await page.waitForTimeout(2000 + Math.random() * 2000);
        }

        await browser.close();
        const competitors = allResults.filter((r) => !r.domain.includes(cleanTarget) && !cleanTarget.includes(r.domain)).slice(0, 10);

        return {
            success: true,
            data: { keyword, targetDomain, position: found?.position || null, page: found?.page || null, title: found?.title || null, snippet: found?.snippet || null, competitors, totalResultsScanned: allResults.length }
        };
    } catch (error) {
        console.error('Error checking keyword ranking:', error.message);
        if (browser) await browser.close().catch(() => {});
        return { success: false, message: 'Error checking keyword ranking' };
    }
}

// ✅ FIX: Parameter was named 'keywordTracking' but used as 'tracking' inside — now consistent
export async function trackKeyword(tracking) {
    try {
        let result;

        for (let attempt = 0; attempt <= 2; attempt++) {
            // ✅ FIX: Was calling rankTracker() which was never imported — use checkKeywordRanking
            result = await checkKeywordRanking(tracking.keyword, tracking.domain);
            if (result.success && result.data.totalResultsScanned) break;
            if (attempt < 2) await new Promise((r) => setTimeout(r, result.success ? 3000 : 5000));
        }

        if (result.success) {
            const prev = tracking.currentPosition;
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            tracking.currentPosition = result.data.position;
            tracking.currentPage = result.data.page;
            tracking.competitors = result.data.competitors;
            tracking.lastChecked = new Date();
            tracking.status = 'completed';
            tracking.positionChange = prev && result.data.position ? prev - result.data.position : 0;

            if (result.data.position && (!tracking.bestPosition || result.data.position < tracking.bestPosition)) {
                tracking.bestPosition = result.data.position;
            }

            const historyEntry = {
                date: today,
                position: result.data.position,
                page: result.data.page,
                title: result.data.title,
                snippet: result.data.snippet,
            };
            const idx = tracking.rankHistory.findIndex((h) => h.date.toDateString() === today.toDateString());
            if (idx >= 0) tracking.rankHistory[idx] = historyEntry;
            else tracking.rankHistory.push(historyEntry);

        } else {
            tracking.status = 'failed';
        }

        await tracking.save();
        return result;

    } catch (error) {
        console.error('Rank update error:', error.message);
        tracking.status = 'failed';
        await tracking.save().catch(() => {});
        return { success: false, message: 'Error tracking keyword' };
    }
}