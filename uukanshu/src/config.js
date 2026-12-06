let BASE_URL = "https://uukanshu.cc";
try {
    if (CONFIG_URL) {
        BASE_URL = CONFIG_URL;
    }
} catch (error) {
}

function normalizeUrl(href) {
    href = (href || "") + "";
    href = href.trim();
    if (!href) return "";
    if (href.indexOf("//") === 0) return "https:" + href;
    if (href.indexOf("http://") === 0 || href.indexOf("https://") === 0) return href;
    return href.indexOf("/") === 0 ? BASE_URL + href : BASE_URL + "/" + href;
}

function buildCoverFromUrl(bookUrl) {
    var m = ((bookUrl || "") + "").match(/\/book\/(\d+)/);
    if (!m) return "";
    var id = parseInt(m[1], 10);
    if (isNaN(id)) return "";
    var folder = Math.floor(id / 1000);
    return "https://image.uukanshu.cc/" + folder + "/" + id + "/" + id + "s.jpg";
}
