function execute() {
    return Response.success([
        {title: "书库", input: "/sort/", script: "gen.js"},
        {title: "玄幻", input: "/sort/xuanhuan/", script: "gen.js"},
        {title: "武侠", input: "/sort/wuxia/", script: "gen.js"},
        {title: "都市", input: "/sort/dushi/", script: "gen.js"},
        {title: "历史", input: "/sort/lishi/", script: "gen.js"},
        {title: "科幻", input: "/sort/kehuan/", script: "gen.js"}
    ]);
}
