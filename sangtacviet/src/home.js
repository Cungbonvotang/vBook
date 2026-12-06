function execute() {
    return Response.success([
        {title: "Qidian - xem tuần", input: "?find=&host=qidian&minc=0&sort=viewweek&step=1&tag=", script: "gen.js"},
        {title: "Qidian - xem ngày", input: "?find=&host=qidian&minc=0&sort=viewday&step=1&tag=", script: "gen.js"},
        {title: "Fanqie - xem tuần", input: "?find=&host=fanqie&minc=0&sort=viewweek&step=1&tag=", script: "gen.js"},
        {title: "Fanqie - xem ngày", input: "?find=&host=fanqie&minc=0&sort=viewday&step=1&tag=", script: "gen.js"},
        {title: "Nhiều đánh dấu", input: "?find=&minc=0&sort=bookmarked&tag=", script: "gen.js"},
        {title: "Nhiều lượt thích", input: "?find=&minc=0&sort=like&tag=", script: "gen.js"}
    ]);
}
