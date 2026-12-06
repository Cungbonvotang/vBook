function execute() {
    return Response.success([
        {title: "最近更新", input: "/booktoplastupdate/0/1.html", script: "gen.js"},
        {title: "最新入库", input: "/booktoppostdate/0/1.html", script: "gen.js"},
        {title: "总排行榜", input: "/booktopallvisit/0/1.html", script: "gen.js"},
        {title: "月排行榜", input: "/booktopmonthvisit/0/1.html", script: "gen.js"},
        {title: "周排行榜", input: "/booktopweekvisit/0/1.html", script: "gen.js"},
        {title: "总推荐榜", input: "/booktopallvote/0/1.html", script: "gen.js"},
        {title: "总收藏榜", input: "/booktopgoodnum/0/1.html", script: "gen.js"},
        {title: "全本小说", input: "/modules/article/index.php?fullflag=1&page=1", script: "gen.js"}
    ]);
}
