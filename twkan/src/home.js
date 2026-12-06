function execute() {
    return Response.success([
        {title: "全部分類", input: "/novels/full/0_{0}.html", script: "gen.js"},
        {title: "玄幻魔法", input: "/novels/full/1_{0}.html", script: "gen.js"},
        {title: "修真武俠", input: "/novels/full/2_{0}.html", script: "gen.js"},
        {title: "言情小說", input: "/novels/full/3_{0}.html", script: "gen.js"},
        {title: "歷史軍事", input: "/novels/full/4_{0}.html", script: "gen.js"},
        {title: "都市小說", input: "/novels/full/9_{0}.html", script: "gen.js"},
        {title: "穿越時空", input: "/novels/full/11_{0}.html", script: "gen.js"}
    ]);
}
