load("config.js");

function execute() {
    var genres = [];
    var seen = {};

    try {
        var res = fetch(BASE_URL + "/class_1_1.html");
        if (res.ok) {
            var doc = res.html();
            doc.select("a[href*=/class_]").forEach(function (el) {
                var title = el.text().trim();
                var href = (el.attr("href") || "").trim();
                if (!title || !href) return;
                if (!/\/class_\d+_1\.html$/.test(href)) return;
                if (title === "書 庫" || title === "書庫") return;
                if (seen[href]) return;
                seen[href] = true;
                genres.push({
                    title: title,
                    input: href,
                    script: "gen.js"
                });
            });
        }
    } catch (e) {
    }

    if (genres.length === 0) {
        genres = [
            { title: "玄幻奇幻", input: "/class_1_1.html", script: "gen.js" },
            { title: "武俠仙俠", input: "/class_2_1.html", script: "gen.js" },
            { title: "現代都市", input: "/class_3_1.html", script: "gen.js" },
            { title: "歷史軍事", input: "/class_4_1.html", script: "gen.js" },
            { title: "科幻小說", input: "/class_5_1.html", script: "gen.js" },
            { title: "遊戲競技", input: "/class_6_1.html", script: "gen.js" },
            { title: "動漫同人", input: "/class_7_1.html", script: "gen.js" },
            { title: "言情小說", input: "/class_8_1.html", script: "gen.js" },
            { title: "其他小說", input: "/class_9_1.html", script: "gen.js" }
        ];
    }

    return Response.success(genres);
}
