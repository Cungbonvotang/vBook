let BASE_URL = "https://www.biquge.tw";
try {
    if (CONFIG_URL) {
        BASE_URL = CONFIG_URL;
    }
} catch (error) {
}

function getUA() {
    try {
        return UserAgent.android();
    } catch (e) {
        return "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Mobile Safari/537.36";
    }
}

function isChallengeHtml(html) {
    if (!html) return true;
    var lower = (html + "").toLowerCase();
    return lower.indexOf("just a moment") >= 0
        || lower.indexOf("cf-browser-verification") >= 0
        || lower.indexOf("checking your browser") >= 0
        || lower.indexOf("attention required! | cloudflare") >= 0
        || lower.indexOf("enable javascript and cookies to continue") >= 0
        || lower.indexOf("403 forbidden") >= 0;
}

function fetchViaBrowser(url) {
    var browser = Engine.newBrowser();
    try {
        browser.setUserAgent(getUA());
        try {
            browser.block([
                ".*\\.(png|jpg|jpeg|gif|webp|woff|woff2|ttf|svg|ico)(\\?.*)?$"
            ]);
        } catch (e) {
        }
        browser.launch(url, 15000);
        var doc = browser.html();
        var htmlStr = doc ? (doc.html() + "") : "";

        // Nếu trang Cloudflare đang chạy thử thách JS, chờ thêm để hoàn tất
        if (isChallengeHtml(htmlStr)) {
            doc = browser.html(10000);
            htmlStr = doc ? (doc.html() + "") : "";
        }

        if (!doc || isChallengeHtml(htmlStr)) {
            return { ok: false, status: 403, doc: null, html: htmlStr };
        }
        return { ok: true, status: 200, doc: doc, html: htmlStr };
    } catch (e) {
        return { ok: false, status: 403, doc: null, html: "", error: e + "" };
    } finally {
        browser.close();
    }
}

function loadPage(url) {
    try {
        var res = fetch(url, {
            headers: {
                "User-Agent": getUA(),
                "Referer": BASE_URL + "/",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
            },
            timeout: 15000
        });
        if (res.ok) {
            var html = res.text() + "";
            if (!isChallengeHtml(html)) {
                return { ok: true, status: res.status, doc: Html.parse(html), html: html };
            }
        }
    } catch (e) {
    }

    // Tự động chuyển sang WebView Browser tích hợp của vBook khi gặp 403/503/Cloudflare
    return fetchViaBrowser(url);
}

function normalizeUrl(href) {
    href = (href || "") + "";
    href = href.trim();
    if (!href) return "";
    if (href.indexOf("//") === 0) return "https:" + href;
    if (href.indexOf("http://") === 0 || href.indexOf("https://") === 0) return href;
    return href.indexOf("/") === 0 ? BASE_URL + href : BASE_URL + "/" + href;
}

function normalizeHost(url) {
    return ((url || "") + "").replace(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/img, BASE_URL);
}
