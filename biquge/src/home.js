load("config.js");

function execute() {
    var tabs = [
        { title: "首页推荐", input: "/", script: "homecontent.js" }
    ];
    var seen = { "/": true };

    var page = loadPage(BASE_URL + "/");
    if (page.ok && page.doc) {
        page.doc.select("header a, nav a, .nav a, .menu a").forEach(function (a) {
            var title = (a.text() + "").trim();
            var href = (a.attr("href") + "").trim();
            if (!title || !href) return;
            if (href === "/" || href.indexOf("#") === 0 || href.indexOf("javascript") === 0) return;
            if (href.indexOf("/book/") >= 0 || href.indexOf("/search") >= 0 || href.indexOf("login") >= 0 || href.indexOf("user") >= 0) return;
            if (title === "首页" || title === "首頁" || title.length > 10) return;
            if (seen[href]) return;
            seen[href] = true;
            tabs.push({
                title: title,
                input: href,
                script: "gen.js"
            });
        });
    }

    return Response.success(tabs.slice(0, 8));
}
