// Shared helpers for the Cool18 Novels extension. Every script starts with
// load('config.js'); a loaded library must not load another file, so all shared code
// lives here.

// The board itself is a forum: one "post" is one part of a novel, and the later parts
// are posted as replies under the first post. A book is therefore the first post plus
// its content replies.
let BASE_URL = "https://www.cool18.com/bbs4";
try {
    if (DOMAIN) {
        BASE_URL = DOMAIN;
    }
} catch (error) {
}

function siteOrigin() {
    let match = BASE_URL.match(/^(https?:\/\/[^\/]+)/);
    return match ? match[1] : BASE_URL;
}

// Rewrite an incoming url's host to the configured domain, keeping path and query.
// Call this first thing in every url-receiving execute(url).
function normalizeUrl(url) {
    let match = String(url).match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?[^\/\n]+(\/.*)$/);
    return match ? siteOrigin() + match[1] : url;
}

// Resolve a link found on a page into an absolute url.
function absUrl(href) {
    if (!href) return "";
    href = String(href);
    if (/^https?:\/\//i.test(href)) return normalizeUrl(href);
    if (href.charAt(1) === "/") return siteOrigin().replace(/\/\/[^\/]*$/, "") + href;
    if (href.charAt(0) === "/") return siteOrigin() + href;
    return BASE_URL + "/" + href;
}

function threadUrl(tid) {
    return BASE_URL + "/index.php?app=forum&act=threadview&tid=" + tid;
}

function tidOf(url) {
    let match = String(url).match(/[?&]tid=(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
}

function stripTags(value) {
    if (!value) return "";
    return String(value)
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/g, "'")
        .replace(/[\s\u3000]+/g, " ")
        .trim();
}

// List subjects carry the category twice: as a trailing <span> and as a 『…』 label.
function cleanSubject(subject) {
    if (!subject) return "";
    return stripTags(String(subject).replace(/<span[^>]*list-type-show[^>]*>[\s\S]*?<\/span>/gi, ""));
}

function subjectMeta(subject) {
    let match = subject ? String(subject).match(/『([^』]*)』/) : null;
    return { name: cleanSubject(subject), type: match ? match[1] : "" };
}

function isCompleted(subject) {
    return /[（(][^（()）]{0,12}完[)）]|全文完|\[完\]|[（(]\s*全\s*[)）]/.test(subject || "");
}

function absoluteMedia(src) {
    if (!src) return src;
    if (/^(https?:|data:)/i.test(src)) return src;
    if (/^\/\//.test(src)) return "https:" + src;
    return absUrl(src);
}

// A post body lives in <pre> inside #content-section and separates paragraphs with
// either <p></p> or <br />. Turn that into plain reading HTML.
function contentToHtml(html) {
    if (!html) return "";
    let text = String(html)
        // Every paragraph carries a background-coloured site watermark.
        .replace(/<font[^>]*>\s*(?:www\.)?(?:6park|cool18)\.com\s*<\/font>/gi, "")
        // "<br />" followed by the source newline is one line break, not two.
        .replace(/<br\s*\/?>[ \t]*\r?\n/gi, "\n")
        .replace(/<\/p>[ \t]*\r?\n/gi, "</p>")
        .replace(/<p>\s*<\/p>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<p(?:\s[^>]*)?>/gi, "")
        .replace(/<\/p>/gi, "\n")
        .replace(/\r/g, "");
    text = text.replace(/(<img[^>]+src=["'])([^"']+)(["'])/gi, function (all, head, src, tail) {
        return head + absoluteMedia(src) + tail;
    });
    let paragraphs = reflowLines(text.split("\n"));
    let out = [];
    for (let i = 0; i < paragraphs.length; i++) out.push("<p>" + paragraphs[i] + "</p>");
    return out.join("\n");
}

// ---------------------------------------------------------------------------
// Reflow. Many posts are pasted from TXT files that were hard-wrapped at a fixed
// width, so a sentence is cut across lines. Lines are joined back into paragraphs:
//   - a line ending mid-sentence (no closing punctuation) joins the next line;
//   - when the text marks paragraphs by indenting, an unindented line continues
//     the previous one;
//   - blank lines separate paragraphs, unless the post puts one after every line,
//     in which case they carry no information.
// Headings, images and short lines without punctuation (signatures, \u5f85\u7eed) stay alone.
// ---------------------------------------------------------------------------

const REFLOW_TERMINAL = /[\u3002\uff01\uff1f!?\u2026\u201d\u300d\u300f"'\u2019\uff09)\]\u3011\u3015~\uff5e.]$/;
const REFLOW_HEADING = /^(\u7b2c[\s0-9\uff10-\uff19\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e\u5343\u96f6\u4e24\u3007]+[\u7ae0\u8282\u96c6\u5377\u56de\u7bc7\u90e8\u8bdd\u591c]|[\uff08(]?[0-9\uff10-\uff19\u4e00\u4e8c\u4e09\u56db\u4e94\u516d\u4e03\u516b\u4e5d\u5341\u767e]+[\uff09)\u3001.\uff0e]|[\u3010\uff3b\u3014].{0,30}[\u3011\uff3d\u3015]$|(\u6954\u5b50|\u5e8f\u7ae0|\u5e8f\u8a00|\u5f15\u5b50|\u5c3e\u58f0|\u540e\u8bb0|\u756a\u5916|\u6b63\u6587|\u524d\u8a00)(\s|\uff1a|:|$))/;

// Post header lines (credit, date, word count), separators and 待续 marks.
const REFLOW_STANDALONE = /^(作者|译者|譯者|原作|原著|发表于|發表於|首发|首發|字数|字數|发布于|日期|编者|编辑|校对|整理)\s*[：:]|发表于|發表於|首发于|首發於|^[=\-*_~#·.。\s]{3,}$|^[（(【\[]?\s*(待续|待續|未完待续|未完待續|全文完|全书完|全書完|完结|完結|完|续|續)\s*[）)】\]]?$/;

function reflowPlain(line) {
    return String(line).replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").replace(/&#12288;/g, "\u3000");
}

// Display width: CJK and full-width characters count 2, like a byte-wrapped GBK file.
function reflowWidth(text) {
    let width = 0;
    for (let i = 0; i < text.length; i++) width += text.charCodeAt(i) > 0xff ? 2 : 1;
    return width;
}

function reflowLines(rawLines) {
    let lines = [];
    let blankBefore = false;
    for (let i = 0; i < rawLines.length; i++) {
        let raw = rawLines[i];
        let plain = reflowPlain(raw);
        let body = plain.replace(/^[\s\u3000]+|[\s\u3000]+$/g, "");
        let isImage = /<img\b/i.test(raw);
        if (body === "" && !isImage) {
            blankBefore = lines.length > 0;
            continue;
        }
        lines.push({
            html: String(raw).replace(/^(?:[\s\u3000]|&nbsp;|&#12288;)+|(?:[\s\u3000]|&nbsp;|&#12288;)+$/gi, ""),
            text: body,
            indented: /^[\s\u3000]/.test(plain),
            image: isImage,
            blankBefore: blankBefore,
            width: reflowWidth(body)
        });
        blankBefore = false;
    }
    if (lines.length === 0) return [];

    // Blank lines after (almost) every line say nothing about paragraphs.
    let blanks = 0;
    let indents = 0;
    let widths = [];
    for (let i = 0; i < lines.length; i++) {
        if (i > 0 && lines[i].blankBefore) blanks++;
        if (lines[i].indented) indents++;
        if (!lines[i].image && lines[i].text.length >= 4) widths.push(lines[i].width);
    }
    let blanksMeaningful = lines.length < 2 || blanks < (lines.length - 1) * 0.8;
    let indentMode = indents >= lines.length * 0.2 && indents < lines.length * 0.95;
    // Indenting is trusted only if lines after a sentence end are almost always indented.
    let afterEnd = 0;
    let afterEndIndented = 0;
    for (let i = 1; i < lines.length; i++) {
        if (lines[i - 1].image || !REFLOW_TERMINAL.test(lines[i - 1].text)) continue;
        afterEnd++;
        if (lines[i].indented) afterEndIndented++;
    }
    indentMode = indentMode && afterEnd >= 2 && afterEndIndented >= afterEnd * 0.8;

    // Hard-wrapped text has most lines filled to the same width.
    widths.sort(function (a, b) { return a - b; });
    let wrapWidth = widths.length ? widths[Math.floor(widths.length * 0.9)] : 0;
    let full = 0;
    for (let i = 0; i < widths.length; i++) {
        if (widths[i] >= wrapWidth * 0.9) full++;
    }
    let wrapped = widths.length >= 4 && full >= widths.length * 0.35;

    let out = [];
    let current = lines[0].html;
    for (let i = 1; i < lines.length; i++) {
        let prev = lines[i - 1];
        let line = lines[i];
        if (reflowJoins(prev, line, blanksMeaningful, indentMode, wrapped, wrapWidth)) {
            let gap = /[A-Za-z0-9,.;:]$/.test(prev.text) && /^[A-Za-z0-9]/.test(line.text) ? " " : "";
            current += gap + line.html;
            // The merged line takes over as the "previous line" for the next decision.
            lines[i] = {
                html: line.html, text: line.text, indented: line.indented, image: false,
                blankBefore: line.blankBefore, width: line.width, merged: true
            };
        } else {
            out.push(current);
            current = line.html;
        }
    }
    out.push(current);
    return out;
}

function reflowJoins(prev, line, blanksMeaningful, indentMode, wrapped, wrapWidth) {
    if (prev.image || line.image) return false;
    if (line.blankBefore && blanksMeaningful) return false;
    if (REFLOW_STANDALONE.test(line.text) || (REFLOW_STANDALONE.test(prev.text) && !prev.merged)) return false;
    if (REFLOW_HEADING.test(line.text) && !line.merged) return false;
    if (REFLOW_HEADING.test(prev.text) && !prev.merged && !/[\uff0c\u3001\uff1b\uff1a,;:]$/.test(prev.text)) return false;
    if (indentMode && line.indented) return false;

    let endsMid = !REFLOW_TERMINAL.test(prev.text);
    if (endsMid) {
        // Clear mid-sentence punctuation, or a line long enough to be prose.
        if (/[\uff0c\u3001\uff1b\uff1a,;:\u2014\-\uff08(\u201c\u300c\u300e\u300a]$/.test(prev.text)) return true;
        if (wrapped && prev.width >= wrapWidth * 0.75) return true;
        return prev.text.length >= 12;
    }
    // Ends with closing punctuation. In consistently indented text an unindented
    // next line is still the same paragraph (the wrap fell right after the
    // punctuation). Without indenting that case cannot be told apart from a real
    // paragraph end, so it stays a break.
    return indentMode && !line.indented;
}

function contentNode(doc) {
    let node = doc.select("#content-section pre").first();
    if (node === null) node = doc.select("#content-section").first();
    if (node === null) return null;
    node.select(".view_ad_incontent, .ai-detection-feedback, script, style, iframe").remove();
    return node;
}

function postContentHtml(doc) {
    let node = contentNode(doc);
    return node === null ? "" : contentToHtml(node.html());
}

function postText(doc) {
    return stripTags(postContentHtml(doc));
}

// First uid linked from the page, used for the "more by this poster" tab.
function firstUid(doc) {
    let links = doc.select("a");
    for (let i = 0; i < links.size(); i++) {
        let href = links.get(i).attr("href");
        let match = href ? String(href).match(/[?&]uid=(\d+)/) : null;
        if (match) return match[1];
    }
    return "";
}

// The poster's uid on one part thread. The board only publishes it on a thread
// page, so a novel that spans several threads costs one extra fetch to keep the
// "same poster" suggestion.
function posterUidOf(tid) {
    if (!tid) return "";
    let response = fetch(threadUrl(tid));
    if (!response.ok) return "";
    return firstUid(response.html());
}

function categories() {
    let names = ["都市", "校园", "乡野", "古风", "异国", "玄幻", "红绿", "伦理", "独爱", "暴虐", "摄心", "其他"];
    let list = [];
    for (let i = 0; i < names.length; i++) {
        list.push({ title: names[i], input: "cat:" + names[i], script: "list.js" });
    }
    return list;
}

// Board list rows (search / category / uid results).
function parseThreadList(doc) {
    let items = [];
    doc.select("ul.thread-list li").forEach(function (row) {
        let link = row.select("a").first();
        if (link === null) return;
        let href = link.attr("href");
        if (!href || String(href).indexOf("threadview") === -1) return;
        let name = link.text().replace(/[\s\u3000]+/g, " ").trim();
        if (!name) return;
        let poster = row.select("font").first();
        let date = row.select("i").first();
        let bits = [];
        if (poster !== null && poster.text().trim()) bits.push(poster.text().trim());
        if (date !== null && date.text().trim()) bits.push(date.text().trim());
        items.push({
            name: name,
            link: absUrl(href),
            description: bits.join(" · "),
            host: siteOrigin()
        });
    });
    return items;
}

// Next-page token from the pager: the board numbers pages as "p=2", "p=3", …
function nextPageToken(doc) {
    let link = doc.select("nav.pagination-bar a.next").first();
    if (link === null) return "";
    let match = String(link.attr("href") || "").match(/[?&]p=(\d+)/);
    return match ? match[1] : "";
}

function pagedSearchUrl(extra, page) {
    let url = BASE_URL + "/index.php?action=search&act=threadsearch&app=forum&first=1&" +
        extra + "&submit=" + encodeURIComponent("查询");
    if (page) url += "&p=" + encodeURIComponent(page);
    return url;
}

function boardFeed(url) {
    let response = fetch(url);
    if (!response.ok) return null;
    let doc = response.html();
    return { items: parseThreadList(doc), next: nextPageToken(doc) };
}

// Newest posts, from the board's own AJAX feed. `page` is a tid cursor: the feed
// returns posts older than it.
function latestFeed(page) {
    let mtid = page ? String(page) : "0";
    let response = fetch(BASE_URL + "/index.php?app=forum&act=ajax&mtid=" + encodeURIComponent(mtid) + "&aifilter=0");
    if (!response.ok) return null;
    let rows = response.json();
    let items = [];
    let cursor = 0;
    for (let i = 0; i < (rows ? rows.length : 0); i++) {
        let row = rows[i];
        let tid = parseInt(row.tid, 10);
        let uptid = parseInt(row.uptid, 10);
        if (uptid === 0 && (cursor === 0 || tid < cursor)) cursor = tid;
        if (uptid !== 0 || parseInt(row.rootid, 10) !== 0) continue;
        let meta = subjectMeta(row.subject);
        if (!meta.name) continue;
        items.push({
            name: meta.name,
            link: threadUrl(row.tid),
            description: meta.type ? "『" + meta.type + "』" : "",
            tag: meta.type || "",
            host: siteOrigin()
        });
    }
    return { items: items, next: cursor ? String(cursor) : "" };
}

// 精华热帖 — editor-picked threads.
function goldFeed(page) {
    let url = BASE_URL + "/index.php?app=forum&act=gold";
    if (page) url += "&p=" + encodeURIComponent(page);
    let response = fetch(url);
    if (!response.ok) return null;
    let doc = response.html();
    let items = [];
    doc.select("ul.post-list li.post-item a").forEach(function (link) {
        let href = link.attr("href");
        if (!href || String(href).indexOf("threadview") === -1) return;
        let name = stripTags(link.text()).replace(/^[.．·\s]+/, "").trim();
        if (!name) return;
        items.push({ name: name, link: absUrl(href), host: siteOrigin() });
    });
    return { items: items, next: nextPageToken(doc) };
}

// 人气榜 — reading ranking, one page only.
function hotFeed() {
    let response = fetch(BASE_URL + "/index.php?app=forum&act=hot");
    if (!response.ok) return null;
    let doc = response.html();
    let items = [];
    doc.select("tr").forEach(function (row) {
        let link = row.select("td.title-col a").first();
        if (link === null) return;
        let href = link.attr("href");
        if (!href || String(href).indexOf("threadview") === -1) return;
        let raw = stripTags(link.text());
        // The rank row glues "- poster (N bytes) date (M reads)" onto the title.
        let cut = raw.search(/\s-\s[^()]*\([\d,]+ bytes\)/i);
        let name = (cut > 0 ? raw.substring(0, cut) : raw).trim();
        if (!name) return;
        items.push({
            name: name,
            link: absUrl(href),
            tag: stripTags(row.select("td.rank-col").text()),
            host: siteOrigin()
        });
    });
    return { items: items, next: "" };
}

function categoryFeed(name, page) {
    return boardFeed(pagedSearchUrl("type=" + encodeURIComponent(name), page));
}

function keywordFeed(keyword, page) {
    return boardFeed(pagedSearchUrl("keywords=" + encodeURIComponent(keyword), page));
}

function posterFeed(uid, page) {
    return boardFeed(pagedSearchUrl("uid=" + encodeURIComponent(uid), page));
}

// ---------------------------------------------------------------------------
// 书库藏文 — the board's legacy book library.
//
// The mods index the library (留园经典情色书库, served from index.php?app=book)
// with three forum posts. One library book is one or more "bookview" pages, and
// the 2nd/3rd posts list each book as "N 书名" followed by N links. The 1st post
// is a flat list of single-page books.
// ---------------------------------------------------------------------------

let SHU_INDEX = {
    "1": { tid: 14131297, title: "总目录" },
    "2": { tid: 14131299, title: "2-20帖" },
    "3": { tid: 14131300, title: "21帖以上" }
};

function isIndexTid(tid) {
    let key = String(tid);
    for (let part in SHU_INDEX) {
        if (String(SHU_INDEX[part].tid) === key) return true;
    }
    return false;
}

function indexTidOf(url) {
    let match = String(url).match(/[?&]tid=(\d+)/);
    return match ? match[1] : "";
}

function shuPartByTid(tid) {
    let key = String(tid);
    for (let part in SHU_INDEX) {
        if (String(SHU_INDEX[part].tid) === key) return part;
    }
    return "";
}

// A library page (one part of a book) versus a library book (a group of parts).
function isBookView(url) {
    return String(url).indexOf("app=book&act=bookview") !== -1;
}

function isBookGroup(url) {
    return String(url).indexOf("app=book&act=bookgroup") !== -1;
}

// A grouped book has no page of its own, so it is addressed by the index post it
// was listed in plus its position there.
function bookGroupUrl(tid, index) {
    return BASE_URL + "/index.php?app=book&act=bookgroup&tid=" + tid + "&i=" + index;
}

function bookGroupParams(url) {
    let tid = String(url).match(/[?&]tid=(\d+)/);
    let index = String(url).match(/[?&]i=(\d+)/);
    return { tid: tid ? tid[1] : "", index: index ? parseInt(index[1], 10) : -1 };
}

// Parse an index post into books. `grouped` is true for the posts that list a
// book as "N 书名" plus N links; the flat post gives every link its own book.
function parseShuBooks(html, grouped) {
    let books = [];
    let current = null;
    // Some links are written as href=" url " with stray spaces around the url.
    let re = /<a\b[^>]*href\s*=\s*["']?\s*([^"'\s>]+)\s*["']?[^>]*>([\s\S]*?)<\/a>/gi;
    let lastEnd = 0;
    let match;
    while ((match = re.exec(html)) !== null) {
        // The html is re-serialised by the parser, so attribute values come back
        // with "&amp;" instead of "&".
        let href = String(match[1]).replace(/&amp;/gi, "&").replace(/&#38;/g, "&").trim().split("#")[0];
        let label = stripTags(match[2]).replace(/^[.\s\u3000·．]+|[.\s\u3000·．]+$/g, "");
        let gap = html.substring(lastEnd, match.index);
        lastEnd = re.lastIndex;

        // A part is a library page or, for long books, a forum collection post.
        let isPart = href.indexOf("act=bookview") !== -1 || /[?&]tid=\d+/.test(href);
        // The other two index posts are linked from the intro; skip them.
        if (!isPart || !label || isIndexTid(indexTidOf(href))) continue;

        if (grouped) {
            let header = gap.replace(/<[^>]*>/g, " ").replace(/[\s\u3000]+/g, " ").trim();
            // The header is the last "N 书名" in the text before this link.
            let head = header.match(/(?:.*\s|^)(\d+)\s+(\S.*)$/);
            if (head && head[2].length <= 45) {
                current = { name: head[2], parts: [] };
                books.push(current);
            }
        } else {
            current = { name: label, parts: [] };
            books.push(current);
        }
        if (current === null) {
            current = { name: label, parts: [] };
            books.push(current);
        }
        current.parts.push({ name: label, url: absUrl(href) });
    }
    return books;
}

function shuBooks(part) {
    let info = SHU_INDEX[String(part)];
    if (!info) return null;
    let cacheKey = "cool18-shu-v3-" + info.tid;
    let cached = null;
    try {
        cached = cacheStorage.getItem(cacheKey);
    } catch (error) {
    }
    if (cached) {
        try {
            return JSON.parse(cached);
        } catch (error) {
        }
    }

    let response = fetch(threadUrl(info.tid));
    if (!response.ok) return null;
    let node = contentNode(response.html());
    if (node === null) return null;

    let books = parseShuBooks(node.html(), String(part) !== "1");
    try {
        cacheStorage.setItem(cacheKey, JSON.stringify(books));
    } catch (error) {
    }
    return books;
}

// Paged list of the library, one page of the index post at a time.
function shuFeed(part, page) {
    let books = shuBooks(part);
    if (books === null) return null;

    let offset = page ? parseInt(page, 10) : 0;
    if (isNaN(offset) || offset < 0) offset = 0;
    let limit = 300;
    let end = Math.min(offset + limit, books.length);

    let items = [];
    for (let i = offset; i < end; i++) {
        let book = books[i];
        let single = book.parts.length === 1;
        items.push({
            name: book.name,
            link: single ? book.parts[0].url : bookGroupUrl(SHU_INDEX[String(part)].tid, i),
            description: book.parts.length + " phần",
            host: siteOrigin()
        });
    }
    return { items: items, next: end < books.length ? String(end) : "" };
}

// Book-view pages are an old flat template: a "show_content" cell holding the
// title, the poster and one <pre> body between HTML comment markers.
function bookViewBody(doc) {
    let node = doc.select("td.show_content").first();
    if (node === null) return null;
    node.select("script, style, iframe").remove();
    return node;
}

function bookViewTitle(doc) {
    let node = doc.select("td.show_content center b").first();
    if (node !== null) {
        let name = stripTags(node.text());
        if (name) return name;
    }
    let title = doc.select("title").first();
    if (title !== null) {
        let text = stripTags(title.text());
        let cut = text.indexOf(" - ");
        return (cut > 0 ? text.substring(0, cut) : text).trim();
    }
    return "";
}

function bookViewByline(doc) {
    let node = bookViewBody(doc);
    if (node === null) return "";
    let match = node.text().match(/送交者\s*[:：]\s*([^\s]+)/);
    return match ? match[1] : "";
}

function bookViewContent(doc) {
    let node = bookViewBody(doc);
    if (node === null) return "";

    let body = node.select("pre").first();
    let html;
    if (body !== null) {
        body.select("script, style, iframe").remove();
        html = body.html();
    } else {
        // No <pre> body: fall back to the markers the template wraps it in.
        html = node.html();
        let open = "<!--bodybegin-->";
        let close = "<!--bodyend-->";
        let begin = html.indexOf(open);
        if (begin !== -1) {
            let end = html.indexOf(close);
            html = html.substring(begin + open.length, end > begin ? end : html.length);
        }
        html = html.replace(/<\/?pre[^>]*>/gi, "");
    }

    return contentToHtml(html);
}

function bookViewText(doc) {
    return stripTags(bookViewContent(doc));
}

// ---------------------------------------------------------------------------
// Forum serials — one novel posted as one thread per part.
//
// A part thread is titled 【novel】（435-440）作者：X, though plenty of posters write
// it without brackets. Feeds collapse the parts of one novel into a single entry,
// and the entry resolves its chapters through the board's own search. That search
// rejects queries longer than a few characters and matches a superset for a shorter
// prefix, so the title is queried by prefix and the hits are filtered back down by
// full title and credit.
// ---------------------------------------------------------------------------

const SERIES_SEARCH_LENGTH = 7;
const SERIES_MAX_PAGES = 10;
// Replies smaller than this are comments and thanks, not text.
const REPLY_MIN_SIZE = 512;
// Chapter numerals, ASCII or full-width digits or Chinese.
const CHAPTER_NUMERALS = "0-9０-９一二三四五六七八九十百零两";

function isSeries(url) {
    return String(url).indexOf("app=forum&act=series") !== -1;
}

function seriesDisplayName(name, label, author) {
    return "【" + name + "】" + (author ? " " + (label || "作者") + "：" + author : "");
}

function seriesUrl(name, label, author, tid, user) {
    return BASE_URL + "/index.php?app=forum&act=series" +
        "&n=" + encodeURIComponent(name) +
        "&l=" + encodeURIComponent(label || "") +
        "&a=" + encodeURIComponent(author || "") +
        "&t=" + encodeURIComponent(tid || 0) +
        (user ? "&u=" + encodeURIComponent(user) : "");
}

function urlParam(url, key) {
    let match = String(url).match(new RegExp("[?&]" + key + "=([^&]*)"));
    if (match === null) return "";
    let value = match[1].replace(/\+/g, " ");
    try {
        return decodeURIComponent(value);
    } catch (error) {
        return value;
    }
}

function seriesParams(url) {
    return {
        name: urlParam(url, "n"),
        label: urlParam(url, "l"),
        author: urlParam(url, "a"),
        tid: parseInt(urlParam(url, "t"), 10) || 0,
        user: urlParam(url, "u")
    };
}

// The novel title and the author/translator credit carried by one part thread.
function seriesName(subject) {
    let text = cleanSubject(subject).trim();
    let match = text.match(/^\s*[【［]([^】］]+)[】］]/);
    if (match) return match[1].trim();

    // Plenty of posters never bracket the title — "我的妻子是退役空姐（二十二）",
    // "我的警花妻子 （6-7）作者：X" — so fall back to it. A trailing chapter marker
    // is what separates a serial from a one-off post.
    let rest = text
        .replace(/(作者|译者)\s*[:：]?\s*[^\s【】［］（）()]+[\s]*$/, "")
        .replace(/(\[[^\]\n]{0,12}\]|【[^】\n]{0,12}】)[\s]*$/, "")
        .replace(/[\s]*([（(][\s]*(全文)?完结?[\s]*[）)]|全文完|全书完)$/, "")
        .trim();
    let tail = "[" + CHAPTER_NUMERALS + "]+";
    let range = tail + "(?:[\\s]*[-－–—~～至][\\s]*" + tail + ")?";
    let unit = "[章节集卷回篇夜话部]";
    let patterns = [
        // 书名（2-5）, 书名（第6-20章）, 书名（21-25 完）
        "^(.*?)[\\s]*[（(][\\s]*(?:第[\\s]*)?" + range + "[\\s]*" + unit + "?[\\s]*(?:完结?|全文完)?[\\s]*[）)]$",
        // 书名 第99章, 书名第2-5章
        "^(.*?)[\\s]*第[\\s]*" + range + "[\\s]*" + unit + "$",
        // 书名 2-5, 书名 6-20章 (an unbracketed marker needs a space before it)
        "^(.*?)[\\s]+" + range + "[\\s]*" + unit + "?$",
        // 书名51-60, 书名51-60章: glued to the title, so only a real range counts
        "^(.*?[\\u3400-\\u9fff])" + tail + "[\\s]*[-－–—~～至][\\s]*" + tail + "[\\s]*" + unit + "?$",
        // 书名（上）/（中）/（下）
        "^(.*?)[\\s]*[（(][\\s]*[上中下][\\s]*[篇部集]?[\\s]*[）)]$"
    ];
    let marker = null;
    for (let i = 0; i < patterns.length && !marker; i++) {
        marker = rest.match(new RegExp(patterns[i]));
    }
    if (!marker) return "";

    let name = marker[1].replace(/[\s\-－–—:：,，、]+$/, "").trim();
    return name.length >= 2 ? name : "";
}

// The novel a part thread belongs to, or null for a one-off post.
function seriesOfSubject(subject) {
    let name = seriesName(subject);
    if (!name) return null;
    let credit = seriesCredit(subject);
    return { name: name, label: credit.label, author: credit.value };
}

// Trad <-> simplified single characters (from OpenCC TSCharacters / STCharacters).
// Posters mix scripts (黃/黄, 統/统), so titles are compared and searched in both.
let ZH_TRAD = "㑯㑳㑶㓨㘚㜄㜏㠏㥮㩜㩳㩵䁻䃮䊷䋙䋚䋹䋻䍦䎱䙡䜀䝼䥇䥑䥱䦛䦟䯀䰾䱷䱽䲁䲘䴉丟並乾亂亙亞佇佈佔併來侖侶侷俁係俔俠俥俬倀倆倈倉個們倖倫倲偉偑側偵偽傌傑傖傘備傢傭傯傳傴債傷傾僂僅僉僑僕僞僥僨僱價儀儁儂億儈儉儎儐儔儕儘償優儲儷儸儺儻儼兇兌兒兗內兩冊冑冪凈凍凜凱別刪剄則剋剎剗剛剝剮剴創剷劃劄劇劉劊劌劍劏劑劚勁動務勛勝勞勢勩勱勳勵勸勻匭匯匱區協卹卻卽厙厠厤厭厲厴參叄叢吒吳吶呂咼員唄唸問啓啞啟啢喎喚喪喫喬單喲嗆嗇嗊嗎嗚嗩嗶嘆嘍嘓嘔嘖嘗嘜嘩嘮嘯嘰嘵嘸嘽噁噓噚噝噠噥噦噯噲噴噸噹嚀嚇嚌嚐嚕嚙嚥嚦嚨嚮嚲嚳嚴嚶囀囁囂囅囈囉囌囑囪圇國圍園圓圖團垻埡埰執堅堊堖堝堯報場塊塋塏塒塗塚塢塤塵塹墊墜墮墰墳墶墻墾壇壋壎壓壘壙壚壜壞壟壠壢壩壪壯壺壼壽夠夢夥夾奐奧奩奪奬奮奼妝姍姦娛婁婦婭媧媯媰媼媽嫋嫗嫵嫺嫻嫿嬀嬃嬈嬋嬌嬙嬡嬤嬪嬰嬸孃孋孌孫學孿宮寀寢實寧審寫寬寵寶將專尋對導尷屆屍屓屜屢層屨屬岡峯峴島峽崍崑崗崙崢崬嵐嵗嵾嶁嶄嶇嶔嶗嶠嶢嶧嶨嶮嶸嶺嶼嶽巋巒巔巖巰巹帥師帳帶幀幃幓幗幘幟幣幫幬幷幹幾庫廁廂廄廈廎廕廚廝廟廠廡廢廣廩廬廳弒弔弳張強彆彈彌彎彔彙彠彥彫彲彿後徑從徠復徵徹恆恥悅悞悵悶悽惡惱惲惻愛愜愨愴愷愾慄態慍慘慚慟慣慤慪慫慮慳慶慺慼慾憂憊憐憑憒憖憚憤憫憮憲憶懇應懌懍懞懟懣懤懨懲懶懷懸懺懼懾戀戇戔戧戩戰戱戲戶扞拋拚挩挱挾捨捫捱捲掃掄掆掗掙掛採揀揚換揮揯損搖搗搧搵搶摑摜摟摯摳摶摺摻撈撏撐撓撝撟撣撥撫撲撳撻撾撿擁擄擇擊擋擓擔據擠擡擣擬擯擰擱擲擴擷擺擻擼擽擾攄攆攏攔攖攙攛攜攝攢攣攤攪攬敎敓敗敘敵數斂斃斆斕斬斷於旂旣昇時晉晝暈暉暘暢暫曄曆曇曉曏曖曠曨曬書會朧朮東枴柵柺査桿梔梘條梟梲棄棊棖棗棟棡棧棲棶椏椲楊楓楨業極榘榦榪榮榲榿構槍槓槤槧槨槮槳槶槼樁樂樅樑樓標樞樢樣樧樫樳樸樹樺樿橈橋機橢橫檁檉檔檜檟檢檣檮檯檳檸檻櫃櫓櫚櫛櫝櫞櫟櫥櫧櫨櫪櫫櫬櫱櫳櫸櫻欄欅權欏欒欖欞欽歎歐歟歡歲歷歸歿殘殞殤殨殫殭殮殯殰殲殺殻殼毀毆毿氂氈氌氣氫氬氳氾汎汙決沒沖況泝洩洶浹涇涗涼淒淚淥淨淩淪淵淶淺渙減渢渦測渾湊湞湧湯溈準溝溫溮溳溼滄滅滌滎滙滬滯滲滷滸滻滾滿漁漊漚漢漣漬漲漵漸漿潁潑潔潙潚潛潤潯潰潷潿澀澆澇澐澗澠澤澦澩澮澱澾濁濃濄濕濘濚濛濜濟濤濧濫濰濱濺濼濾瀂瀅瀆瀇瀉瀋瀏瀕瀘瀝瀟瀠瀦瀧瀨瀰瀲瀾灃灄灑灕灘灝灡灣灤灧灩災為烏烴無煉煒煙煢煥煩煬煱熅熒熗熱熲熾燁燈燉燒燙燜營燦燬燭燴燶燻燼燾爍爐爛爭爲爺爾牀牆牘牴牽犖犛犢犧狀狹狽猙猶猻獁獃獄獅獎獨獪獫獮獰獱獲獵獷獸獺獻獼玀現琱琺琿瑋瑒瑣瑤瑩瑪瑲璉璡璣璦璫璯環璵璸璽璿瓊瓏瓔瓚甌甕產産畝畢畫異畵當疇疊痙痠痾瘂瘋瘍瘓瘞瘡瘧瘮瘲瘺瘻療癆癇癉癒癘癟癡癢癤癥癧癩癬癭癮癰癱癲發皁皚皰皸皺盃盜盞盡監盤盧盪眞眥眾睏睜睞瞘瞜瞞瞶瞼矇矓矚矯硃硜硤硨硯碕碩碭碸確碼碽磑磚磠磣磧磯磽磾礄礎礙礦礪礫礬礱祕祿禍禎禕禡禦禪禮禰禱禿秈稅稈稏稜稟種稱穀穇穌積穎穠穡穢穩穫穭窩窪窮窯窵窶窺竄竅竇竈竊竪競筆筍筧筴箇箋箏箚節範築篋篔篠篤篩篳簀簍簑簞簡簣簫簹簽簾籃籌籔籙籛籜籟籠籤籩籪籬籮籲粵糉糝糞糧糰糲糴糶糹糾紀紂約紅紆紇紈紉紋納紐紓純紕紖紗紘紙級紛紜紝紡紬紮細紱紲紳紵紹紺紼紿絀終絃組絅絆絎結絕絛絝絞絡絢給絨絰統絲絳絶絹綁綃綆綈綉綌綏綐綑經綜綞綠綢綣綫綬維綯綰綱網綳綴綵綸綹綺綻綽綾綿緄緇緊緋緑緒緓緔緗緘緙線緝緞締緡緣緦編緩緬緯緱緲練緶緹緻緼縈縉縊縋縐縑縕縗縛縝縞縟縣縧縫縭縮縱縲縳縴縵縶縷縹總績繃繅繆繒織繕繚繞繡繢繩繪繫繭繮繯繰繳繸繹繼繽繾繿纇纈纊續纍纏纓纔纖纘纜缽罃罈罌罎罰罵罷羅羆羈羋羣羥羨義羶習翫翬翹翽耬耮聖聞聯聰聲聳聵聶職聹聽聾肅脅脈脛脣脩脫脹腎腖腡腦腫腳腸膃膕膚膞膠膩膽膾膿臉臍臏臘臚臟臠臢臥臨臺與興舉舊舖舘艙艤艦艫艱艷芻苧茲荊莊莖莢莧華菴菸萇萊萬萴萵葉葒葤葦葯葷蒐蒓蒔蒕蒞蒼蓀蓆蓋蓮蓯蓴蓽蔔蔘蔞蔣蔥蔦蔭蕁蕆蕎蕒蕓蕕蕘蕢蕩蕪蕭蕷薀薈薊薌薑薔薘薟薦薩薴薵薹薺藍藎藝藥藪藭藴藶藹藺蘀蘄蘆蘇蘊蘋蘚蘞蘢蘭蘺蘿虆處虛虜號虧虯蛺蛻蜆蝕蝟蝦蝨蝸螄螞螢螮螻螿蟄蟈蟎蟣蟬蟯蟲蟶蟻蠁蠅蠆蠍蠐蠑蠔蠟蠣蠨蠱蠶蠻衆衊術衕衚衛衝袞袷裊裏補裝裡製複褌褘褲褳褸褻襇襉襏襖襝襠襤襪襬襯襲襴覈見覎規覓視覘覡覥覦親覬覯覲覷覺覽覿觀觴觶觸訁訂訃計訊訌討訐訒訓訕訖託記訛訝訟訢訣訥訩訪設許訴訶診註証詁詆詎詐詒詔評詖詗詘詛詞詠詡詢詣試詩詫詬詭詮詰話該詳詵詼詿誄誅誆誇誌認誑誒誕誘誚語誠誡誣誤誥誦誨說説誰課誶誹誼誾調諂諄談諉請諍諏諑諒論諗諛諜諝諞諡諢諤諦諧諫諭諮諱諳諶諷諸諺諼諾謀謁謂謄謅謊謎謐謔謖謗謙謚講謝謠謡謨謫謬謭謳謹謾譁證譎譏譖識譙譚譜譟譫譭譯議譴護譸譽譾讀讅變讋讌讎讒讓讕讖讚讜讞谿豈豎豐豔豬豶貍貓貙貝貞貟負財貢貧貨販貪貫責貯貰貲貳貴貶買貸貺費貼貽貿賀賁賂賃賄賅資賈賊賑賒賓賕賙賚賜賞賠賡賢賣賤賦賧質賫賬賭賰賴賵賺賻購賽賾贄贅贇贈贊贋贍贏贐贓贔贖贗贛贜赬趕趙趨趲跡踐踰踴蹌蹕蹟蹠蹣蹤蹺躂躉躊躋躍躎躑躒躓躕躚躡躥躦躪軀車軋軌軍軑軒軔軛軟軤軫軲軸軹軺軻軼軾較輅輇輈載輊輒輓輔輕輛輜輝輞輟輥輦輩輪輬輯輳輸輻輼輾輿轀轂轄轅轆轉轍轎轔轟轡轢轤辦辭辮辯農迴逕這連週進遊運過達違遙遜遞遠遡適遲遶遷選遺遼邁還邇邊邏邐郟郵鄆鄉鄒鄔鄖鄧鄭鄰鄲鄴鄶鄺酇酈醃醖醜醞醟醣醫醬醱釀釁釃釅釋釐釒釓釔釕釗釘釙針釣釤釦釧釩釵釷釹釺釾鈀鈁鈃鈄鈅鈈鈉鈍鈎鈐鈑鈒鈔鈕鈞鈡鈣鈥鈦鈧鈮鈰鈳鈴鈷鈸鈹鈺鈽鈾鈿鉀鉅鉆鉈鉉鉋鉍鉑鉕鉗鉚鉛鉞鉢鉤鉦鉬鉭鉳鉶鉸鉺鉻鉿銀銃銅銍銑銓銖銘銚銛銜銠銣銥銦銨銩銪銫銬銱銳銷銹銻銼鋁鋃鋅鋇鋌鋏鋒鋙鋝鋟鋣鋤鋥鋦鋨鋩鋪鋭鋮鋯鋰鋱鋶鋸鋼錁錄錆錇錈錏錐錒錕錘錙錚錛錟錠錡錢錦錨錩錫錮錯録錳錶錸錼鍀鍁鍃鍅鍆鍇鍈鍊鍋鍍鍔鍘鍚鍛鍠鍤鍥鍩鍬鍰鍵鍶鍺鍼鍾鎂鎄鎇鎊鎌鎔鎖鎘鎚鎛鎡鎢鎣鎦鎧鎩鎪鎬鎭鎮鎰鎲鎳鎵鎶鎸鎿鏃鏇鏈鏌鏍鏐鏑鏗鏘鏜鏝鏞鏟鏡鏢鏤鏨鏰鏵鏷鏹鏺鏽鐃鐋鐐鐒鐓鐔鐘鐙鐝鐠鐥鐦鐧鐨鐫鐮鐯鐲鐳鐵鐶鐸鐺鐿鑄鑊鑌鑑鑒鑔鑕鑞鑠鑣鑥鑭鑰鑱鑲鑷鑹鑼鑽鑾鑿钁钂長門閂閃閆閈閉開閌閎閏閑閒間閔閘閡閣閤閥閨閩閫閬閭閱閲閶閹閻閼閽閾閿闃闆闇闈闊闋闌闍闐闒闓闔闕闖關闞闠闡闢闤闥陘陝陞陣陰陳陸陽隉隊階隕際隨險隯隱隴隸隻雋雖雙雛雜雞離難雲電霑霢霧霽靂靄靆靈靉靚靜靝靦靨鞏鞝鞦鞽韁韃韆韉韋韌韍韓韙韜韝韞韻響頁頂頃項順頇須頊頌頎頏預頑頒頓頗領頜頡頤頦頭頮頰頲頴頷頸頹頻頽顆題額顎顏顒顓顔願顙顛類顢顥顧顫顬顯顰顱顳顴風颭颮颯颱颳颶颸颺颻颼飀飄飆飈飛飠飢飣飥飩飪飫飭飯飱飲飴飼飽飾飿餃餄餅餈餉養餌餎餏餑餒餓餕餖餘餚餛餜餞餡館餬餱餳餵餶餷餺餼餾餿饁饃饅饈饉饊饋饌饑饒饗饜饞饢馬馭馮馱馳馴馹駁駐駑駒駔駕駘駙駛駝駟駡駢駭駰駱駸駿騁騂騅騌騍騎騏騖騙騤騧騫騭騮騰騶騷騸騾驀驁驂驃驄驅驊驌驍驏驕驗驚驛驟驢驤驥驦驪驫骯髏髒體髕髖髮鬆鬍鬚鬢鬥鬧鬨鬩鬮鬱鬹魎魘魚魛魢魨魯魴魷魺鮁鮃鮊鮋鮍鮎鮐鮑鮒鮓鮚鮜鮝鮞鮣鮦鮪鮫鮭鮮鮳鮶鮺鯀鯁鯇鯉鯊鯒鯔鯕鯖鯗鯛鯝鯡鯢鯤鯧鯨鯪鯫鯰鯴鯷鯽鯿鰁鰂鰃鰆鰈鰉鰌鰍鰏鰐鰒鰓鰛鰜鰟鰠鰣鰥鰧鰨鰩鰭鰮鰱鰲鰳鰵鰷鰹鰺鰻鰼鰾鱂鱅鱈鱉鱒鱔鱖鱗鱘鱝鱟鱠鱣鱤鱧鱨鱭鱯鱷鱸鱺鳥鳧鳩鳬鳲鳳鳴鳶鳾鴆鴇鴉鴒鴕鴛鴝鴞鴟鴣鴦鴨鴯鴰鴴鴷鴻鴿鵁鵂鵃鵐鵑鵒鵓鵜鵝鵠鵡鵪鵬鵮鵯鵰鵲鵷鵾鶄鶇鶉鶊鶓鶖鶘鶚鶡鶥鶩鶪鶬鶯鶲鶴鶹鶺鶻鶼鶿鷀鷁鷂鷄鷉鷊鷓鷖鷗鷙鷚鷥鷦鷫鷯鷲鷳鷴鷸鷹鷺鷽鸂鸇鸊鸌鸏鸕鸘鸚鸛鸝鸞鹵鹹鹺鹼鹽麗麥麩麪麫麯麴麵麼麽黃黌點黨黲黴黶黷黽黿鼂鼉鼕鼴齊齋齎齏齒齔齕齗齙齜齟齠齡齣齦齧齪齬齲齶齷龍龎龐龑龔龕龜鿁鿓";
let ZH_SIMP = "㑔㑇㐹刾㘎㚯㛣㟆㤘㨫㧐擜䀥鿎䌶䌺䌻䌿䌾䍠䎬䙌䜧䞍䦂鿏䥾䦶䦷䯅鲃䲣䲝鳚鳤鹮丢并干乱亘亚伫布占并来仑侣局俣系伣侠伡私伥俩俫仓个们幸伦㑈伟㐽侧侦伪㐷杰伧伞备家佣偬传伛债伤倾偻仅佥侨仆伪侥偾雇价仪俊侬亿侩俭傤傧俦侪尽偿优储俪㑩傩傥俨凶兑儿兖内两册胄幂净冻凛凯别删刭则克刹刬刚剥剐剀创铲划札剧刘刽刿剑㓥剂㔉劲动务勋胜劳势勚劢勋励劝匀匦汇匮区协恤却即厍厕历厌厉厣参叁丛咤吴呐吕呙员呗念问启哑启唡㖞唤丧吃乔单哟呛啬唝吗呜唢哔叹喽啯呕啧尝唛哗唠啸叽哓呒啴恶嘘㖊咝哒哝哕嗳哙喷吨当咛吓哜尝噜啮咽呖咙向亸喾严嘤啭嗫嚣冁呓啰苏嘱囱囵国围园圆图团坝垭采执坚垩垴埚尧报场块茔垲埘涂冢坞埙尘堑垫坠堕坛坟垯墙垦坛垱埙压垒圹垆坛坏垄垅坜坝塆壮壶壸寿够梦伙夹奂奥奁夺奖奋姹妆姗奸娱娄妇娅娲妫㛀媪妈袅妪妩娴娴婳妫媭娆婵娇嫱嫒嬷嫔婴婶娘㛤娈孙学孪宫采寝实宁审写宽宠宝将专寻对导尴届尸屃屉屡层屦属冈峰岘岛峡崃昆岗仑峥岽岚岁㟥嵝崭岖嵚崂峤峣峄峃崄嵘岭屿岳岿峦巅岩巯卺帅师帐带帧帏㡎帼帻帜币帮帱并干几库厕厢厩厦庼荫厨厮庙厂庑废广廪庐厅弑吊弪张强别弹弥弯录汇彟彦雕彨佛后径从徕复征彻恒耻悦悮怅闷凄恶恼恽恻爱惬悫怆恺忾栗态愠惨惭恸惯悫怄怂虑悭庆㥪戚欲忧惫怜凭愦慭惮愤悯怃宪忆恳应怿懔蒙怼懑㤽恹惩懒怀悬忏惧慑恋戆戋戗戬战戯戏户捍抛拼捝挲挟舍扪挨卷扫抡㧏挜挣挂采拣扬换挥搄损摇捣扇揾抢掴掼搂挚抠抟折掺捞挦撑挠㧑挢掸拨抚扑揿挞挝捡拥掳择击挡㧟担据挤抬捣拟摈拧搁掷扩撷摆擞撸㧰扰摅撵拢拦撄搀撺携摄攒挛摊搅揽教敚败叙敌数敛毙敩斓斩断于旗既升时晋昼晕晖旸畅暂晔历昙晓向暧旷昽晒书会胧术东拐栅拐查杆栀枧条枭棁弃棋枨枣栋㭎栈栖梾桠㭏杨枫桢业极矩干杩荣榅桤构枪杠梿椠椁椮桨椢椝桩乐枞梁楼标枢㭤样榝㭴桪朴树桦椫桡桥机椭横檩柽档桧槚检樯梼台槟柠槛柜橹榈栉椟橼栎橱槠栌枥橥榇蘖栊榉樱栏榉权椤栾榄棂钦叹欧欤欢岁历归殁残殒殇㱮殚僵殓殡㱩歼杀壳壳毁殴毵牦毡氇气氢氩氲泛泛污决没冲况溯泄汹浃泾涚凉凄泪渌净凌沦渊涞浅涣减沨涡测浑凑浈涌汤沩准沟温浉涢湿沧灭涤荥汇沪滞渗卤浒浐滚满渔溇沤汉涟渍涨溆渐浆颍泼洁沩㴋潜润浔溃滗涠涩浇涝沄涧渑泽滪泶浍淀㳠浊浓㳡湿泞溁蒙浕济涛㳔滥潍滨溅泺滤澛滢渎㲿泻沈浏濒泸沥潇潆潴泷濑弥潋澜沣滠洒漓滩灏㳕湾滦滟滟灾为乌烃无炼炜烟茕焕烦炀㶽煴荧炝热颎炽烨灯炖烧烫焖营灿毁烛烩㶶熏烬焘烁炉烂争为爷尔床墙牍抵牵荦牦犊牺状狭狈狰犹狲犸呆狱狮奖独狯猃狝狞㺍获猎犷兽獭献猕猡现雕珐珲玮玚琐瑶莹玛玱琏琎玑瑷珰㻅环玙瑸玺璇琼珑璎瓒瓯瓮产产亩毕画异画当畴叠痉酸疴痖疯疡痪瘗疮疟瘆疭瘘瘘疗痨痫瘅愈疠瘪痴痒疖症疬癞癣瘿瘾痈瘫癫发皂皑疱皲皱杯盗盏尽监盘卢荡真眦众困睁睐眍䁖瞒瞆睑蒙眬瞩矫朱硁硖砗砚埼硕砀砜确码䂵硙砖硵碜碛矶硗䃅硚础碍矿砺砾矾砻秘禄祸祯祎祃御禅礼祢祷秃籼税秆䅉棱禀种称谷䅟稣积颖秾穑秽稳获穞窝洼穷窑窎窭窥窜窍窦灶窃竖竞笔笋笕䇲个笺筝札节范筑箧筼筿笃筛筚箦篓蓑箪简篑箫筜签帘篮筹䉤箓篯箨籁笼签笾簖篱箩吁粤粽糁粪粮团粝籴粜纟纠纪纣约红纡纥纨纫纹纳纽纾纯纰纼纱纮纸级纷纭纴纺䌷扎细绂绁绅纻绍绀绋绐绌终弦组䌹绊绗结绝绦绔绞络绚给绒绖统丝绛绝绢绑绡绠绨绣绤绥䌼捆经综缍绿绸绻线绶维绹绾纲网绷缀彩纶绺绮绽绰绫绵绲缁紧绯绿绪绬绱缃缄缂线缉缎缔缗缘缌编缓缅纬缑缈练缏缇致缊萦缙缢缒绉缣缊缞缚缜缟缛县绦缝缡缩纵缧䌸纤缦絷缕缥总绩绷缫缪缯织缮缭绕绣缋绳绘系茧缰缳缲缴䍁绎继缤缱䍀颣缬纩续累缠缨才纤缵缆钵䓨坛罂坛罚骂罢罗罴羁芈群羟羡义膻习玩翚翘翙耧耢圣闻联聪声耸聩聂职聍听聋肃胁脉胫唇修脱胀肾胨脶脑肿脚肠腽腘肤䏝胶腻胆脍脓脸脐膑腊胪脏脔臜卧临台与兴举旧铺馆舱舣舰舻艰艳刍苎兹荆庄茎荚苋华庵烟苌莱万荝莴叶荭荮苇药荤搜莼莳蒀莅苍荪席盖莲苁莼荜卜参蒌蒋葱茑荫荨蒇荞荬芸莸荛蒉荡芜萧蓣蕰荟蓟芗姜蔷荙莶荐萨苧䓓苔荠蓝荩艺药薮䓖蕴苈蔼蔺萚蕲芦苏蕴苹藓蔹茏兰蓠萝蔂处虚虏号亏虬蛱蜕蚬蚀猬虾虱蜗蛳蚂萤䗖蝼螀蛰蝈螨虮蝉蛲虫蛏蚁蚃蝇虿蝎蛴蝾蚝蜡蛎蟏蛊蚕蛮众蔑术同胡卫冲衮夹袅里补装里制复裈袆裤裢褛亵裥裥袯袄裣裆褴袜摆衬袭襕核见觃规觅视觇觋觍觎亲觊觏觐觑觉览觌观觞觯触讠订讣计讯讧讨讦讱训讪讫托记讹讶讼䜣诀讷讻访设许诉诃诊注证诂诋讵诈诒诏评诐诇诎诅词咏诩询诣试诗诧诟诡诠诘话该详诜诙诖诔诛诓夸志认诳诶诞诱诮语诚诫诬误诰诵诲说说谁课谇诽谊訚调谄谆谈诿请诤诹诼谅论谂谀谍谞谝谥诨谔谛谐谏谕咨讳谙谌讽诸谚谖诺谋谒谓誊诌谎谜谧谑谡谤谦谥讲谢谣谣谟谪谬谫讴谨谩哗证谲讥谮识谯谭谱噪谵毁译议谴护诪誉谫读谉变詟䜩雠谗让谰谶赞谠谳溪岂竖丰艳猪豮狸猫䝙贝贞贠负财贡贫货贩贪贯责贮贳赀贰贵贬买贷贶费贴贻贸贺贲赂赁贿赅资贾贼赈赊宾赇赒赉赐赏赔赓贤卖贱赋赕质赍账赌䞐赖赗赚赙购赛赜贽赘赟赠赞赝赡赢赆赃赑赎赝赣赃赪赶赵趋趱迹践逾踊跄跸迹跖蹒踪跷跶趸踌跻跃䟢踯跞踬蹰跹蹑蹿躜躏躯车轧轨军轪轩轫轭软轷轸轱轴轵轺轲轶轼较辂辁辀载轾辄挽辅轻辆辎辉辋辍辊辇辈轮辌辑辏输辐辒辗舆辒毂辖辕辘转辙轿辚轰辔轹轳办辞辫辩农回径这连周进游运过达违遥逊递远溯适迟绕迁选遗辽迈还迩边逻逦郏邮郓乡邹邬郧邓郑邻郸邺郐邝酂郦腌酝丑酝蒏糖医酱酦酿衅酾酽释厘钅钆钇钌钊钉钋针钓钐扣钏钒钗钍钕钎䥺钯钫钘钭钥钚钠钝钩钤钣钑钞钮钧钟钙钬钛钪铌铈钶铃钴钹铍钰钸铀钿钾巨钻铊铉铇铋铂钷钳铆铅钺钵钩钲钼钽锫铏铰铒铬铪银铳铜铚铣铨铢铭铫铦衔铑铷铱铟铵铥铕铯铐铞锐销锈锑锉铝锒锌钡铤铗锋铻锊锓铘锄锃锔锇铓铺锐铖锆锂铽锍锯钢锞录锖锫锩铔锥锕锟锤锱铮锛锬锭锜钱锦锚锠锡锢错录锰表铼镎锝锨锪钫钔锴锳炼锅镀锷铡钖锻锽锸锲锘锹锾键锶锗针钟镁锿镅镑镰镕锁镉锤镈镃钨蓥镏铠铩锼镐镇镇镒镋镍镓鿔镌镎镞旋链镆镙镠镝铿锵镗镘镛铲镜镖镂錾镚铧镤镪䥽锈铙铴镣铹镦镡钟镫镢镨䦅锎锏镄镌镰䦃镯镭铁镮铎铛镱铸镬镔鉴鉴镲锧镴铄镳镥镧钥镵镶镊镩锣钻銮凿镢镋长门闩闪闫闬闭开闶闳闰闲闲间闵闸阂阁合阀闺闽阃阆闾阅阅阊阉阎阏阍阈阌阒板暗闱阔阕阑阇阗阘闿阖阙闯关阚阓阐辟阛闼陉陕升阵阴陈陆阳陧队阶陨际随险陦隐陇隶只隽虽双雏杂鸡离难云电沾霡雾霁雳霭叇灵叆靓静靔腼靥巩绱秋鞒缰鞑千鞯韦韧韨韩韪韬鞲韫韵响页顶顷项顺顸须顼颂颀颃预顽颁顿颇领颌颉颐颏头颒颊颋颕颔颈颓频颓颗题额颚颜颙颛颜愿颡颠类颟颢顾颤颥显颦颅颞颧风飐飑飒台刮飓飔飏飖飕飗飘飙飚飞饣饥饤饦饨饪饫饬饭飧饮饴饲饱饰饳饺饸饼糍饷养饵饹饻饽馁饿馂饾余肴馄馃饯馅馆糊糇饧喂馉馇馎饩馏馊馌馍馒馐馑馓馈馔饥饶飨餍馋馕马驭冯驮驰驯驲驳驻驽驹驵驾骀驸驶驼驷骂骈骇骃骆骎骏骋骍骓骔骒骑骐骛骗骙䯄骞骘骝腾驺骚骟骡蓦骜骖骠骢驱骅骕骁骣骄验惊驿骤驴骧骥骦骊骉肮髅脏体髌髋发松胡须鬓斗闹哄阋阄郁鬶魉魇鱼鱽鱾鲀鲁鲂鱿鲄鲅鲆鲌鲉鲏鲇鲐鲍鲋鲊鲒鲘鲞鲕䲟鲖鲔鲛鲑鲜鲓鲪鲝鲧鲠鲩鲤鲨鲬鲻鲯鲭鲞鲷鲴鲱鲵鲲鲳鲸鲮鲰鲶鲺鳀鲫鳊鳈鲗鳂䲠鲽鳇䲡鳅鲾鳄鳆鳃鳁鳒鳑鳋鲥鳏䲢鳎鳐鳍鳁鲢鳌鳓鳘鲦鲣鲹鳗鳛鳔鳉鳙鳕鳖鳟鳝鳜鳞鲟鲼鲎鲙鳣鳡鳢鲿鲚鳠鳄鲈鲡鸟凫鸠凫鸤凤鸣鸢䴓鸩鸨鸦鸰鸵鸳鸲鸮鸱鸪鸯鸭鸸鸹鸻䴕鸿鸽䴔鸺鸼鹀鹃鹆鹁鹈鹅鹄鹉鹌鹏鹐鹎雕鹊鹓鹍䴖鸫鹑鹒鹋鹙鹕鹗鹖鹛鹜䴗鸧莺鹟鹤鹠鹡鹘鹣鹚鹚鹢鹞鸡䴘鹝鹧鹥鸥鸷鹨鸶鹪鹔鹩鹫鹇鹇鹬鹰鹭鸴㶉鹯䴙鹱鹲鸬鹴鹦鹳鹂鸾卤咸鹾碱盐丽麦麸面面曲曲面么么黄黉点党黪霉黡黩黾鼋鼌鼍冬鼹齐斋赍齑齿龀龁龂龅龇龃龆龄出龈啮龊龉龋腭龌龙厐庞䶮龚龛龟䜤鿒";
let ZH_SIMP_SRC = "㐷㐹㐽㑇㑈㑔㑩㓥㓰㔉㖊㖞㘎㚯㛀㛣㛤㟆㟥㡎㤘㤽㥪㧏㧐㧑㧟㧰㨫㭎㭏㭤㭴㱩㱮㲿㳔㳕㳠㳡㳽㴋㶉㶶㶽㺍㻅䀥䁖䂵䃅䅉䅟䇲䉤䌶䌷䌸䌹䌺䌻䌼䌽䌾䌿䍀䍁䍠䎬䏝䓓䓕䓖䓨䗖䙌䙓䜣䜤䜧䜩䝙䞍䞐䟢䥺䥽䥾䦂䦃䦅䦆䦶䦷䩄䯄䯅䲝䲟䲠䲡䲢䲣䴓䴔䴕䴖䴗䴘䴙䶮万与丑专业丛东丝丢两严丧个丰临为丽举么义乌乐乔习乡书买乱争于亏云亘亚产亩亲亵亸亿仅仆从仑仓仪们价众优伙会伛伞伟传伡伣伤伥伦伧伪伫体余佣佥侠侣侥侦侧侨侩侪侬侭俣俦俨俩俪俫俭债倾偬偻偾偿傤傥傧储傩儿兑兖党兰关兴兹养兽冁内冈册写军农冯冲决况冻净凄准凉减凑凛几凤凫凭凯凶击凿刍划刘则刚创删别刬刭刹刽刾刿剀剂剐剑剥剧劝办务劢动励劲劳势勋勚匀匦匮区医华协单卖占卢卤卧卫却卺厂厅历厉压厌厍厐厕厘厢厣厦厨厩厮县叁参叆叇双发变叙叠台叶号叹叽吁吃后吓吕吗吨听启吴呐呒呓呕呖呗员呙呛呜咏咙咛咝咤咨咸响哑哒哓哔哕哗哙哜哝哟唇唛唝唠唡唢唤啧啬啭啮啯啰啴啸喷喽喾嗫嗳嘘嘤嘱噜嚣团园囱围囵国图圆圣圹场坏块坚坛坜坝坞坟坠垄垅垆垒垦垩垫垭垯垱垲垴埘埙埚堑堕塆墙壮声壳壶壸处备复够头夸夹夺奁奂奋奖奥妆妇妈妩妪妫姗姹娄娅娆娇娈娱娲娴婳婴婵婶媪媭嫒嫔嫱嬷孙学孪宁宝实宠审宪宫宽宾寝对寻导寿将尔尘尝尧尴尸尽层屃屉届属屡屦屿岁岂岖岗岘岚岛岩岭岳岽岿峃峄峡峣峤峥峦峰崂崃崄崭嵘嵚嵝巅巩巯币帅师帏帐帘帜带帧帮帱帻帼幂干并广庄庆床庐庑库应庙庞废庼廪开异弃弑张弥弪弯弹强归当录彟彦彨彻征径徕忆忏忧忾怀态怂怃怄怅怆怜总怼怿恋恒恳恶恸恹恺恻恼恽悦悫悬悭悮悯惊惧惨惩惫惬惭惮惯愠愤愦愿慑慭懑懒懔戆戋戏戗战戬戯户扑执扩扪扫扬扰抚抛抟抠抡抢护报担拟拢拣拥拦拧拨择挂挚挛挜挝挞挟挠挡挢挣挤挥挦捝捞损捡换捣据掳掴掷掸掺掼揽揾揿搀搁搂搄搅携摄摅摆摇摈摊撄撑撵撷撸撺擜擞攒敌敚敛敩数斋斓斗斩断无旧时旷旸昙昵昼昽显晋晒晓晔晕晖暂暧术朴机杀杂权杠条来杨杩杰极构枞枢枣枥枧枨枪枫枭柜柠柽栀栅标栈栉栊栋栌栎栏树栖样栾桠桡桢档桤桥桦桧桨桩桪梦梼梾梿检棁棂椁椝椟椠椢椤椫椭椮楼榄榅榇榈榉榝槚槛槟槠横樯樱橥橱橹橼檩欢欤欧歼殁殇残殒殓殚殡殴毁毂毕毙毡毵氇气氢氩氲汇汉汤汹沄沟没沣沤沥沦沧沨沩沪泞泪泶泷泸泺泻泼泽泾洁洒洼浃浅浆浇浈浉浊测浍济浏浐浑浒浓浔浕涂涌涚涛涝涞涟涠涡涢涣涤润涧涨涩淀渊渌渍渎渐渑渔渖渗温游湾湿溁溃溅溆溇滗滚滞滟滠满滢滤滥滦滨滩滪潆潇潋潍潜潴澛澜濑濒灏灭灯灵灶灾灿炀炉炖炜炝点炼炽烁烂烃烛烟烦烧烨烩烫烬热焕焖焘煴熏爱爷牍牦牵牺犊状犷犸犹狈狝狞独狭狮狯狰狱狲猃猎猕猡猪猫猬献獭玑玙玚玛玮环现玱玺珐珑珰珲琎琏琐琼瑶瑷瑸璎瓒瓮瓯电画畅畴疖疗疟疠疡疬疭疮疯疱疴痈痉痒痖痨痪痫痴瘅瘆瘗瘘瘪瘫瘾瘿癞癣癫皂皑皱皲盏盐监盖盗盘眍眦眬睁睐睑瞆瞒瞩矫矶矾矿砀码砖砗砚砜砺砻砾础硁硕硖硗硙硚确硵碍碛碜碱礼祃祎祢祯祷祸禀禄禅离秃秆种秘积称秽秾稆税稣稳穑穞穷窃窍窎窑窜窝窥窦窭竖竞笃笋笔笕笺笼笾筑筚筛筜筝筹筼签筿简箓箦箧箨箩箪箫篑篓篮篯篱簖籁籴类籼粜粝粤粪粮粽糁糇糍紧絷緼縆纟纠纡红纣纤纥约级纨纩纪纫纬纭纮纯纰纱纲纳纴纵纶纷纸纹纺纻纼纽纾线绀绁绂练组绅细织终绉绊绋绌绍绎经绐绑绒结绔绕绖绗绘给绚绛络绝绞统绠绡绢绣绤绥绦继绨绩绪绫绬续绮绯绰绱绲绳维绵绶绷绸绹绺绻综绽绾绿缀缁缂缃缄缅缆缇缈缉缊缋缌缍缎缏缐缑缒缓缔缕编缗缘缙缚缛缜缝缞缟缠缡缢缣缤缥缦缧缨缩缪缫缬缭缮缯缰缱缲缳缴缵罂网罗罚罢罴羁羟羡群翘翙翚耢耧耸耻聂聋职聍联聩聪肃肠肤肮肴肾肿胀胁胆胜胧胨胪胫胶脉脍脏脐脑脓脔脚脱脶脸腊腌腘腭腻腼腽腾膑膻臜舆舣舰舱舻艰艳艺节芈芗芜芦苁苇苈苋苌苍苎苏苧苹范茎茏茑茔茕茧荆荐荙荚荛荜荝荞荟荠荡荣荤荥荦荧荨荩荪荫荬荭荮药莅莱莲莳莴莶获莸莹莺莼萚萝萤营萦萧萨葱蒀蒇蒉蒋蒌蒏蓝蓟蓠蓣蓥蓦蔂蔷蔹蔺蔼蕰蕲蕴薮藓藴蘖虏虑虚虫虬虮虱虽虾虿蚀蚁蚂蚃蚕蚝蚬蛊蛎蛏蛮蛰蛱蛲蛳蛴蜕蜗蜡蝇蝈蝉蝎蝼蝾螀螨蟏衅衔补衬衮袄袅袆袜袭袯装裆裈裢裣裤裥褛褴襕见观觃规觅视觇览觉觊觋觌觍觎觏觐觑觞触觯訚詟誉誊讠计订讣认讥讦讧讨让讪讫讬训议讯记讱讲讳讴讵讶讷许讹论讻讼讽设访诀证诂诃评诅识诇诈诉诊诋诌词诎诏诐译诒诓诔试诖诗诘诙诚诛诜话诞诟诠诡询诣诤该详诧诨诩诪诫诬语诮误诰诱诲诳说诵诶请诸诹诺读诼诽课诿谀谁谂调谄谅谆谇谈谉谊谋谌谍谎谏谐谑谒谓谔谕谖谗谘谙谚谛谜谝谞谟谠谡谢谣谤谥谦谧谨谩谪谫谬谭谮谯谰谱谲谳谴谵谶豮贝贞负贠贡财责贤败账货质贩贪贫贬购贮贯贰贱贲贳贴贵贶贷贸费贺贻贼贽贾贿赀赁赂赃资赅赆赇赈赉赊赋赌赍赎赏赐赑赒赓赔赕赖赗赘赙赚赛赜赝赞赟赠赡赢赣赪赵赶趋趱趸跃跄跖跞践跶跷跸跹跻踌踪踬踯蹑蹒蹰蹿躏躜躯輼车轧轨轩轪轫转轭轮软轰轱轲轳轴轵轶轷轸轹轺轻轼载轾轿辀辁辂较辄辅辆辇辈辉辊辋辌辍辎辏辐辑辒输辔辕辖辗辘辙辚辞辟辩辫边辽达迁过迈运还这进远违连迟迩迳迹适选逊递逦逻遗遥邓邝邬邮邹邺邻郁郏郐郑郓郦郧郸酂酝酦酱酽酾酿醖采释里鉴銮錾钅钆钇针钉钊钋钌钍钎钏钐钑钒钓钔钕钖钗钘钙钚钛钜钝钞钟钠钡钢钣钤钥钦钧钨钩钪钫钬钭钮钯钰钱钲钳钴钵钶钷钸钹钺钻钼钽钾钿铀铁铂铃铄铅铆铇铈铉铊铋铌铍铎铏铐铑铒铓铔铕铖铗铘铙铚铛铜铝铞铟铠铡铢铣铤铥铦铧铨铩铪铫铬铭铮铯铰铱铲铳铴铵银铷铸铹铺铻铼铽链铿销锁锂锃锄锅锆锇锈锉锊锋锌锍锎锏锐锑锒锓锔锕锖锗锘错锚锛锜锝锞锟锠锡锢锣锤锥锦锧锨锩锪锫锬锭键锯锰锱锲锳锴锵锶锷锸锹锺锻锼锽锾锿镀镁镂镃镄镅镆镇镈镉镊镋镌镍镎镏镐镑镒镓镔镕镖镗镘镙镚镛镜镝镞镟镠镡镢镣镤镥镦镧镨镩镪镫镬镭镮镯镰镱镲镳镴镵镶长门闩闪闫闬闭问闯闰闱闲闳间闵闶闷闸闹闺闻闼闽闾闿阀阁阂阃阄阅阆阇阈阉阊阋阌阍阎阏阐阑阒阓阔阕阖阗阘阙阚阛队阳阴阵阶际陆陇陈陉陕陦陧陨险随隐隶隽难雇雏雠雳雾霁霉霡霭靓靔静靥鞑鞒鞯鞲韦韧韨韩韪韫韬韵页顶顷顸项顺须顼顽顾顿颀颁颂颃预颅领颇颈颉颊颋颌颍颎颏颐频颒颓颔颕颖颗题颙颚颛颜额颞颟颠颡颢颣颤颥颦颧风飏飐飑飒飓飔飕飖飗飘飙飚飞飨餍饣饤饥饦饧饨饩饪饫饬饭饮饯饰饱饲饳饴饵饶饷饸饹饺饻饼饽饾饿馀馁馂馃馄馅馆馇馈馉馊馋馌馍馎馏馐馑馒馓馔馕马驭驮驯驰驱驲驳驴驵驶驷驸驹驺驻驼驽驾驿骀骁骂骃骄骅骆骇骈骉骊骋验骍骎骏骐骑骒骓骔骕骖骗骘骙骚骛骜骝骞骟骠骡骢骣骤骥骦骧髅髋髌鬓鬶魇魉鱼鱽鱾鱿鲀鲁鲂鲃鲄鲅鲆鲇鲈鲉鲊鲋鲌鲍鲎鲏鲐鲑鲒鲓鲔鲕鲖鲗鲘鲙鲚鲛鲜鲝鲞鲟鲠鲡鲢鲣鲤鲥鲦鲧鲨鲩鲪鲫鲬鲭鲮鲯鲰鲱鲲鲳鲴鲵鲶鲷鲸鲹鲺鲻鲼鲽鲾鲿鳀鳁鳂鳃鳄鳅鳆鳇鳈鳉鳊鳋鳌鳍鳎鳏鳐鳑鳒鳓鳔鳕鳖鳗鳘鳙鳚鳛鳜鳝鳞鳟鳠鳡鳢鳣鳤鸟鸠鸡鸢鸣鸤鸥鸦鸧鸨鸩鸪鸫鸬鸭鸮鸯鸰鸱鸲鸳鸴鸵鸶鸷鸸鸹鸺鸻鸼鸽鸾鸿鹀鹁鹂鹃鹄鹅鹆鹇鹈鹉鹊鹋鹌鹍鹎鹏鹐鹑鹒鹓鹔鹕鹖鹗鹘鹙鹚鹛鹜鹝鹞鹟鹠鹡鹢鹣鹤鹥鹦鹧鹨鹩鹪鹫鹬鹭鹮鹯鹰鹱鹲鹳鹴鹾麦麸麹麺麽黄黉黡黩黪黾鼋鼌鼍鼹齐齑齿龀龁龂龃龄龅龆龇龈龉龊龋龌龙龚龛龟鿎鿏鿒鿔";
let ZH_TRAD_DST = "傌㑶偑㑳倲㑯儸劏劃劚噚喎㘚㜄媰㜏孋㠏嵾幓㥮懤慺掆㩳撝擓擽㩜棡椲樢樫殰殨瀇濧灡澾濄瀰潚鸂燶煱獱璯䁻瞜碽磾稏穇筴籔䊷紬縳絅䋙䋚綐綵䋻䋹繿繸䍦䎱膞薵薳藭罃螮䙡襬訢鿁䜀讌貙䝼賰躎釾鏺䥱䥇鐯鐥钁䦛䦟靦騧䯀䱽鮣鰆鰌鰧䱷鳾鵁鴷鶄鶪鷉鸊龑萬與醜專業叢東絲丟兩嚴喪個豐臨爲麗舉麼義烏樂喬習鄉書買亂爭於虧雲亙亞產畝親褻嚲億僅僕從侖倉儀們價衆優夥會傴傘偉傳俥俔傷倀倫傖僞佇體餘傭僉俠侶僥偵側僑儈儕儂儘俁儔儼倆儷倈儉債傾傯僂僨償儎儻儐儲儺兒兌兗黨蘭關興茲養獸囅內岡冊寫軍農馮衝決況凍淨悽準涼減湊凜幾鳳鳧憑凱兇擊鑿芻劃劉則剛創刪別剗剄剎劊㓨劌剴劑剮劍剝劇勸辦務勱動勵勁勞勢勳勩勻匭匱區醫華協單賣佔盧滷臥衛卻巹廠廳歷厲壓厭厙龎廁釐廂厴廈廚廄廝縣叄參靉靆雙發變敘疊臺葉號嘆嘰籲喫後嚇呂嗎噸聽啓吳吶嘸囈嘔嚦唄員咼嗆嗚詠嚨嚀噝吒諮鹹響啞噠嘵嗶噦譁噲嚌噥喲脣嘜嗊嘮啢嗩喚嘖嗇囀齧嘓囉嘽嘯噴嘍嚳囁噯噓嚶囑嚕囂團園囪圍圇國圖圓聖壙場壞塊堅壇壢壩塢墳墜壟壠壚壘墾堊墊埡墶壋塏堖塒壎堝塹墮壪牆壯聲殼壺壼處備復夠頭誇夾奪奩奐奮獎奧妝婦媽嫵嫗嬀姍奼婁婭嬈嬌孌娛媧嫺嫿嬰嬋嬸媼嬃嬡嬪嬙嬤孫學孿寧寶實寵審憲宮寬賓寢對尋導壽將爾塵嘗堯尷屍盡層屓屜屆屬屢屨嶼歲豈嶇崗峴嵐島巖嶺嶽崬巋嶨嶧峽嶢嶠崢巒峯嶗崍嶮嶄嶸嶔嶁巔鞏巰幣帥師幃帳簾幟帶幀幫幬幘幗冪幹並廣莊慶牀廬廡庫應廟龐廢廎廩開異棄弒張彌弳彎彈強歸當錄彠彥彲徹徵徑徠憶懺憂愾懷態慫憮慪悵愴憐總懟懌戀恆懇惡慟懨愷惻惱惲悅愨懸慳悞憫驚懼慘懲憊愜慚憚慣慍憤憒願懾憖懣懶懍戇戔戲戧戰戩戱戶撲執擴捫掃揚擾撫拋摶摳掄搶護報擔擬攏揀擁攔擰撥擇掛摯攣掗撾撻挾撓擋撟掙擠揮撏挩撈損撿換搗據擄摑擲撣摻摜攬搵撳攙擱摟揯攪攜攝攄擺搖擯攤攖撐攆擷擼攛㩵擻攢敵敓斂斆數齋斕鬥斬斷無舊時曠暘曇暱晝曨顯晉曬曉曄暈暉暫曖術樸機殺雜權槓條來楊榪傑極構樅樞棗櫪梘棖槍楓梟櫃檸檉梔柵標棧櫛櫳棟櫨櫟欄樹棲樣欒椏橈楨檔榿橋樺檜槳樁樳夢檮棶槤檢梲欞槨槼櫝槧槶欏樿橢槮樓欖榲櫬櫚櫸樧檟檻檳櫧橫檣櫻櫫櫥櫓櫞檁歡歟歐殲歿殤殘殞殮殫殯毆毀轂畢斃氈毿氌氣氫氬氳匯漢湯洶澐溝沒灃漚瀝淪滄渢潙滬濘淚澩瀧瀘濼瀉潑澤涇潔灑窪浹淺漿澆湞溮濁測澮濟瀏滻渾滸濃潯濜塗湧涗濤澇淶漣潿渦溳渙滌潤澗漲澀澱淵淥漬瀆漸澠漁瀋滲溫遊灣溼濚潰濺漵漊潷滾滯灩灄滿瀅濾濫灤濱灘澦瀠瀟瀲濰潛瀦瀂瀾瀨瀕灝滅燈靈竈災燦煬爐燉煒熗點煉熾爍爛烴燭煙煩燒燁燴燙燼熱煥燜燾熅燻愛爺牘犛牽犧犢狀獷獁猶狽獮獰獨狹獅獪猙獄猻獫獵獼玀豬貓蝟獻獺璣璵瑒瑪瑋環現瑲璽琺瓏璫琿璡璉瑣瓊瑤璦璸瓔瓚甕甌電畫暢疇癤療瘧癘瘍癧瘲瘡瘋皰痾癰痙癢瘂癆瘓癇癡癉瘮瘞瘻癟癱癮癭癩癬癲皁皚皺皸盞鹽監蓋盜盤瞘眥矓睜睞瞼瞶瞞矚矯磯礬礦碭碼磚硨硯碸礪礱礫礎硜碩硤磽磑礄確磠礙磧磣鹼禮禡禕禰禎禱禍稟祿禪離禿稈種祕積稱穢穠穭稅穌穩穡穭窮竊竅窵窯竄窩窺竇窶豎競篤筍筆筧箋籠籩築篳篩簹箏籌篔籤篠簡籙簀篋籜籮簞簫簣簍籃籛籬籪籟糴類秈糶糲粵糞糧糉糝餱餈緊縶縕緪糹糾紆紅紂纖紇約級紈纊紀紉緯紜紘純紕紗綱納紝縱綸紛紙紋紡紵紖紐紓線紺紲紱練組紳細織終縐絆紼絀紹繹經紿綁絨結絝繞絰絎繪給絢絳絡絕絞統綆綃絹繡綌綏絛繼綈績緒綾緓續綺緋綽鞝緄繩維綿綬繃綢綯綹綣綜綻綰綠綴緇緙緗緘緬纜緹緲緝縕繢緦綞緞緶線緱縋緩締縷編緡緣縉縛縟縝縫縗縞纏縭縊縑繽縹縵縲纓縮繆繅纈繚繕繒繮繾繰繯繳纘罌網羅罰罷羆羈羥羨羣翹翽翬耮耬聳恥聶聾職聹聯聵聰肅腸膚骯餚腎腫脹脅膽勝朧腖臚脛膠脈膾髒臍腦膿臠腳脫腡臉臘醃膕齶膩靦膃騰臏羶臢輿艤艦艙艫艱豔藝節羋薌蕪蘆蓯葦藶莧萇蒼苧蘇薴蘋範莖蘢蔦塋煢繭荊薦薘莢蕘蓽萴蕎薈薺蕩榮葷滎犖熒蕁藎蓀蔭蕒葒葤藥蒞萊蓮蒔萵薟獲蕕瑩鶯蓴蘀蘿螢營縈蕭薩蔥蒕蕆蕢蔣蔞醟藍薊蘺蕷鎣驀虆薔蘞藺藹薀蘄蘊藪蘚蘊櫱虜慮虛蟲虯蟣蝨雖蝦蠆蝕蟻螞蠁蠶蠔蜆蠱蠣蟶蠻蟄蛺蟯螄蠐蛻蝸蠟蠅蟈蟬蠍螻蠑螿蟎蠨釁銜補襯袞襖嫋褘襪襲襏裝襠褌褳襝褲襉褸襤襴見觀覎規覓視覘覽覺覬覡覿覥覦覯覲覷觴觸觶誾讋譽謄訁計訂訃認譏訐訌討讓訕訖託訓議訊記訒講諱謳詎訝訥許訛論訩訟諷設訪訣證詁訶評詛識詗詐訴診詆謅詞詘詔詖譯詒誆誄試詿詩詰詼誠誅詵話誕詬詮詭詢詣諍該詳詫諢詡譸誡誣語誚誤誥誘誨誑說誦誒請諸諏諾讀諑誹課諉諛誰諗調諂諒諄誶談讅誼謀諶諜謊諫諧謔謁謂諤諭諼讒諮諳諺諦謎諞諝謨讜謖謝謠謗諡謙謐謹謾謫譾謬譚譖譙讕譜譎讞譴譫讖豶貝貞負貟貢財責賢敗賬貨質販貪貧貶購貯貫貳賤賁貰貼貴貺貸貿費賀貽賊贄賈賄貲賃賂贓資賅贐賕賑賚賒賦賭齎贖賞賜贔賙賡賠賧賴賵贅賻賺賽賾贗贊贇贈贍贏贛赬趙趕趨趲躉躍蹌蹠躒踐躂蹺蹕躚躋躊蹤躓躑躡蹣躕躥躪躦軀轀車軋軌軒軑軔轉軛輪軟轟軲軻轤軸軹軼軤軫轢軺輕軾載輊轎輈輇輅較輒輔輛輦輩輝輥輞輬輟輜輳輻輯轀輸轡轅轄輾轆轍轔辭闢辯辮邊遼達遷過邁運還這進遠違連遲邇逕跡適選遜遞邐邏遺遙鄧鄺鄔郵鄒鄴鄰鬱郟鄶鄭鄆酈鄖鄲酇醞醱醬釅釃釀醞採釋裏鑑鑾鏨釒釓釔針釘釗釙釕釷釺釧釤鈒釩釣鍆釹鍚釵鈃鈣鈈鈦鉅鈍鈔鍾鈉鋇鋼鈑鈐鑰欽鈞鎢鉤鈧鈁鈥鈄鈕鈀鈺錢鉦鉗鈷鉢鈳鉕鈽鈸鉞鑽鉬鉭鉀鈿鈾鐵鉑鈴鑠鉛鉚鉋鈰鉉鉈鉍鈮鈹鐸鉶銬銠鉺鋩錏銪鋮鋏鋣鐃銍鐺銅鋁銱銦鎧鍘銖銑鋌銩銛鏵銓鎩鉿銚鉻銘錚銫鉸銥鏟銃鐋銨銀銣鑄鐒鋪鋙錸鋱鏈鏗銷鎖鋰鋥鋤鍋鋯鋨鏽銼鋝鋒鋅鋶鐦鐧銳銻鋃鋟鋦錒錆鍺鍩錯錨錛錡鍀錁錕錩錫錮鑼錘錐錦鑕鍁錈鍃錇錟錠鍵鋸錳錙鍥鍈鍇鏘鍶鍔鍤鍬鍾鍛鎪鍠鍰鎄鍍鎂鏤鎡鐨鎇鏌鎮鎛鎘鑷钂鐫鎳鎿鎦鎬鎊鎰鎵鑌鎔鏢鏜鏝鏍鏰鏞鏡鏑鏃鏇鏐鐔钁鐐鏷鑥鐓鑭鐠鑹鏹鐙鑊鐳鐶鐲鐮鐿鑔鑣鑞鑱鑲長門閂閃閆閈閉問闖閏闈閒閎間閔閌悶閘鬧閨聞闥閩閭闓閥閣閡閫鬮閱閬闍閾閹閶鬩閿閽閻閼闡闌闃闠闊闋闔闐闒闕闞闤隊陽陰陣階際陸隴陳陘陝隯隉隕險隨隱隸雋難僱雛讎靂霧霽黴霢靄靚靝靜靨韃鞽韉韝韋韌韍韓韙韞韜韻頁頂頃頇項順須頊頑顧頓頎頒頌頏預顱領頗頸頡頰頲頜潁熲頦頤頻頮頹頷頴穎顆題顒顎顓顏額顳顢顛顙顥纇顫顬顰顴風颺颭颮颯颶颸颼颻飀飄飆飈飛饗饜飠飣飢飥餳飩餼飪飫飭飯飲餞飾飽飼飿飴餌饒餉餄餎餃餏餅餑餖餓餘餒餕餜餛餡館餷饋餶餿饞饁饃餺餾饈饉饅饊饌饢馬馭馱馴馳驅馹駁驢駔駛駟駙駒騶駐駝駑駕驛駘驍罵駰驕驊駱駭駢驫驪騁驗騂駸駿騏騎騍騅騌驌驂騙騭騤騷騖驁騮騫騸驃騾驄驏驟驥驦驤髏髖髕鬢鬹魘魎魚魛魢魷魨魯魴䰾魺鮁鮃鮎鱸鮋鮓鮒鮊鮑鱟鮍鮐鮭鮚鮳鮪鮞鮦鰂鮜鱠鱭鮫鮮鮺鯗鱘鯁鱺鰱鰹鯉鰣鰷鯀鯊鯇鮶鯽鯒鯖鯪鯕鯫鯡鯤鯧鯝鯢鯰鯛鯨鰺鯴鯔鱝鰈鰏鱨鯷鰮鰃鰓鱷鰍鰒鰉鰁鱂鯿鰠鰲鰭鰨鰥鰩鰟鰜鰳鰾鱈鱉鰻鰵鱅䲁鰼鱖鱔鱗鱒鱯鱤鱧鱣䲘鳥鳩雞鳶鳴鳲鷗鴉鶬鴇鴆鴣鶇鸕鴨鴞鴦鴒鴟鴝鴛鷽鴕鷥鷙鴯鴰鵂鴴鵃鴿鸞鴻鵐鵓鸝鵑鵠鵝鵒鷳鵜鵡鵲鶓鵪鵾鵯鵬鵮鶉鶊鵷鷫鶘鶡鶚鶻鶖鷀鶥鶩鷊鷂鶲鶹鶺鷁鶼鶴鷖鸚鷓鷚鷯鷦鷲鷸鷺䴉鸇鷹鸌鸏鸛鸘鹺麥麩麴麪麼黃黌黶黷黲黽黿鼂鼉鼴齊齏齒齔齕齗齟齡齙齠齜齦齬齪齲齷龍龔龕龜䃮䥑鿓鎶";

let ZH_TO_SIMP = null;
let ZH_TO_TRAD = null;

function zhTable(from, to) {
    let map = {};
    for (let i = 0; i < from.length; i++) map[from.charAt(i)] = to.charAt(i);
    return map;
}

function zhConvert(text, map) {
    let out = "";
    text = String(text || "");
    for (let i = 0; i < text.length; i++) {
        let ch = text.charAt(i);
        out += map[ch] || ch;
    }
    return out;
}

function toSimplified(text) {
    if (ZH_TO_SIMP === null) ZH_TO_SIMP = zhTable(ZH_TRAD, ZH_SIMP);
    return zhConvert(text, ZH_TO_SIMP);
}

function toTraditional(text) {
    if (ZH_TO_TRAD === null) ZH_TO_TRAD = zhTable(ZH_SIMP_SRC, ZH_TRAD_DST);
    return zhConvert(text, ZH_TO_TRAD);
}

// Title key for "same novel": simplified script, no short bracketed asides such
// as （爆焯）/（爆肏）, no punctuation or spacing. Posters vary all of these.
function seriesKey(name) {
    let text = toSimplified(halfWidth(name)).replace(/[（(〔［\[][^（()）〕］\]]{0,10}[）)〕］\]]/g, "");
    return creditKey(text).toLowerCase();
}

// A title the poster cut short: "【穿越黄油世界...】" for "【穿越黄油世界，用系统…】".
function isTruncatedName(name) {
    return /(\.{2,}|…+|。{2,}|．{2,}|·{3,})\s*$/.test(String(name || ""));
}

// Same novel? Equal keys, or one title is a cut-short form of the other. A cut-short
// title only matches when both parts carry the same author credit, so 穿越黄油世界...
// by one author does not swallow every other 穿越黄油世界… novel on the board.
function namesMatch(a, b, authorA, authorB) {
    let x = seriesKey(a);
    let y = seriesKey(b);
    if (!x || !y) return false;
    if (x === y) return true;
    let credited = creditKey(authorA) && creditKey(authorB) && creditsMatch(authorA, authorB);
    if (!credited) return false;
    if (isTruncatedName(a) && x.length >= 4 && y.indexOf(x) === 0) return true;
    if (isTruncatedName(b) && y.length >= 4 && x.indexOf(y) === 0) return true;
    return false;
}

// The fullest spelling of the title among the parts (a cut-short one loses).
function bestSeriesName(name, chapters) {
    let best = name;
    for (let i = 0; i < chapters.length; i++) {
        let candidate = seriesName(chapters[i].subject);
        if (!candidate || isTruncatedName(candidate)) continue;
        if (isTruncatedName(best) || seriesKey(candidate).length > seriesKey(best).length) best = candidate;
    }
    return best;
}

// Exact identity of one part's subject (markers kept), script-insensitive.
function subjectKey(subject) {
    return creditKey(toSimplified(halfWidth(subject))).toLowerCase();
}

function seriesCredit(subject) {
    let match = cleanSubject(subject).match(/(作者|译者)\s*[:：]?\s*([^\s『』【】［］（）()]+)/);
    if (match === null) return { label: "", value: "" };
    return { label: match[1], value: match[2].replace(/[.,，。:：、]+$/, "") };
}

function creditKey(value) {
    return String(value || "").replace(/[^\u4e00-\u9fffa-zA-Z0-9]/g, "");
}

// Credits drift between parts (月乌 / 月烏, a truncated 月), so an empty credit, one
// extending the other, or a shared first character counts as the same author.
function creditsMatch(a, b) {
    let x = creditKey(a);
    let y = creditKey(b);
    if (!x || !y || x === y) return true;
    if (x.indexOf(y) === 0 || y.indexOf(x) === 0) return true;
    return x.charAt(0) === y.charAt(0);
}

function halfWidth(value) {
    return String(value)
        .replace(/[０-９]/g, function (ch) {
            return String.fromCharCode(ch.charCodeAt(0) - 65248);
        })
        .replace(/[－–—~～]/g, "-");
}

// 二十二 -> 22, 九 -> 9, 22 -> 22; -1 when the text is not a number at all.
function chineseNumber(text) {
    let value = String(text === undefined || text === null ? "" : text).trim();
    if (!value) return -1;
    let ascii = halfWidth(value);
    if (/^[0-9]+$/.test(ascii)) return parseInt(ascii, 10);

    let digits = { "零": 0, "〇": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 };
    let total = 0;
    let section = 0;
    let seen = false;
    for (let i = 0; i < value.length; i++) {
        let ch = value.charAt(i);
        if (digits[ch] !== undefined) {
            section = digits[ch];
            seen = true;
        } else if (ch === "十") {
            total += (section || 1) * 10;
            section = 0;
            seen = true;
        } else if (ch === "百") {
            total += (section || 1) * 100;
            section = 0;
            seen = true;
        } else {
            return -1;
        }
    }
    return seen ? total + section : -1;
}

// Reading position of a part, from its "（435-440）", "（二十二）" or "第99章" marker;
// -1 when the subject carries none, which leaves the parts in posting order.
// The part of a subject after the title, where the part marker sits.
function chapterMarkerText(subject) {
    let text = cleanSubject(subject);
    let cut = Math.max(text.indexOf("】"), text.indexOf("］"));
    let rest = cut === -1 ? text : text.substring(cut + 1);
    // Unbracketed titles: read the marker after the title, not digits inside it.
    let name = cut === -1 ? seriesName(text) : "";
    if (name && rest.indexOf(name) !== -1) rest = rest.substring(rest.indexOf(name) + name.length);
    return halfWidth(rest.replace(/(作者|译者)\s*[:：]?\s*[^\s（()）]+/g, " "));
}

// Chapters a part covers: "（360-370）" -> {start: 360, end: 370}, "（13）" -> 13..13;
// null when the subject has no numbered marker.
function chapterRange(subject) {
    let rest = chapterMarkerText(subject);
    let numerals = "[" + CHAPTER_NUMERALS + "]";
    let range = rest.match(new RegExp("(" + numerals + "+)\\s*[-－–—~～至]\\s*(?:第\\s*)?(" + numerals + "+)"));
    if (range) {
        let start = chineseNumber(range[1]);
        let end = chineseNumber(range[2]);
        if (start >= 0 && end >= start) return { start: start, end: end };
    }
    let order = chapterOrder(subject);
    return order >= 0 && !/[（(]\s*[上中下]/.test(rest) ? { start: order, end: order } : null;
}

function chapterOrder(subject) {
    let rest = chapterMarkerText(subject);
    let numerals = "[" + CHAPTER_NUMERALS + "]";
    let part = rest.match(new RegExp("第\\s*(" + numerals + "+)\\s*[章节集卷回篇部]"));
    if (part) return chineseNumber(part[1]);
    let range = rest.match(new RegExp("[（(]?\\s*(?:第\\s*)?(" + numerals + "+)\\s*[-－–—~～至]"));
    if (range) return chineseNumber(range[1]);
    let single = rest.match(new RegExp("[（(]\\s*(?:第\\s*)?(" + numerals + "+)"));
    if (single) return chineseNumber(single[1]);
    let half = rest.match(/[（(]\s*([上中下])/);
    if (half) return { "上": 1, "中": 2, "下": 3 }[half[1]];
    let bare = rest.match(new RegExp("(?:^|\\s)(" + numerals + "+)\\s*[章节集卷回篇部]?\\s*$"));
    if (bare) return chineseNumber(bare[1]);
    return -1;
}

function compareChapters(a, b) {
    if (a.order >= 0 && b.order >= 0 && a.order !== b.order) return a.order - b.order;
    return a.tid - b.tid;
}

// Collapse the part threads of one novel into a single list entry.
function groupSeries(items) {
    let entries = [];
    let groups = [];
    for (let i = 0; i < items.length; i++) {
        let item = items[i];
        let name = seriesName(item.name);
        if (!name) {
            entries.push(item);
            continue;
        }
        let credit = seriesCredit(item.name);
        let group = null;
        for (let g = 0; g < groups.length; g++) {
            if (namesMatch(groups[g].name, name, groups[g].author, credit.value) && creditsMatch(groups[g].author, credit.value)) {
                group = groups[g];
                break;
            }
        }
        if (group === null) {
            group = { name: name, label: credit.label, author: credit.value, count: 1, item: item };
            groups.push(group);
            entries.push({ series: group });
        } else {
            group.count++;
            if (isTruncatedName(group.name) && !isTruncatedName(name)) group.name = name;
            if (!group.author && credit.value) {
                group.author = credit.value;
                group.label = credit.label;
            }
        }
    }

    let result = [];
    for (let i = 0; i < entries.length; i++) {
        let entry = entries[i];
        if (!entry.series) {
            result.push(entry);
            continue;
        }
        let group = entry.series;
        let item = group.item;
        item.name = seriesDisplayName(group.name, group.label, group.author);
        item.link = seriesUrl(group.name, group.label, group.author, tidOf(item.link));
        // The count is only what this page saw; a novel's other parts live on other
        // pages, so it would understate. Show it only when parts were actually merged.
        if (group.count > 1) item.description = group.count + " phần";
        result.push(item);
    }
    return result;
}

function addSeriesQueries(queries, text) {
    for (let length = Math.min(text.length, SERIES_SEARCH_LENGTH); length >= 4; length--) {
        queries.push(text.substring(0, length));
    }
    if (text.length > 0 && text.length < 4) queries.push(text);
}

// Search words for a novel title. The board matches a query as a substring of the
// subject and refuses long queries, so each query is one unpunctuated run of the
// title (the first run, plus the longest other run as a backup), cut to the length
// limit and spelled in both scripts. All of them are searched and merged: one
// novel's parts often differ in script (黃/黄) or punctuation.
function seriesQueries(name) {
    let base = String(name).replace(/[（(〔［\[][^（()）〕］\]]{0,10}[）)〕］\]]/g, " ");
    let runs = base.split(/[^\u3400-\u9fffA-Za-z0-9０-９]+/);
    let segments = [];
    for (let i = 0; i < runs.length; i++) {
        if (runs[i].length >= 2) segments.push(runs[i]);
    }
    let picks = [];
    if (segments.length > 0) picks.push(segments[0]);
    let longest = "";
    for (let i = 1; i < segments.length; i++) {
        if (segments[i].length > longest.length) longest = segments[i];
    }
    if (longest.length >= 3) picks.push(longest);

    let queries = [];
    for (let i = 0; i < picks.length; i++) {
        let text = picks[i].substring(0, SERIES_SEARCH_LENGTH);
        let forms = [text, toSimplified(text), toTraditional(text)];
        for (let j = 0; j < forms.length; j++) {
            if (queries.indexOf(forms[j]) === -1) queries.push(forms[j]);
        }
    }
    return queries;
}

// Older behaviour, used only when the queries above find nothing: shrinking
// prefixes of the title as written.
function seriesFallbackQueries(name) {
    let queries = [];
    addSeriesQueries(queries, String(name).trim());
    let cleaned = creditKey(name);
    if (cleaned !== String(name).trim()) addSeriesQueries(queries, cleaned);
    let unique = [];
    for (let i = 0; i < queries.length; i++) {
        if (queries[i] && unique.indexOf(queries[i]) === -1) unique.push(queries[i]);
    }
    return unique;
}

function collectSeries(query, name, author) {
    let chapters = [];
    let seen = {};
    let page = "";
    let pages = 0;
    while (pages < SERIES_MAX_PAGES) {
        pages++;
        let feed = boardFeed(pagedSearchUrl("keywords=" + encodeURIComponent(query), page));
        if (feed === null || feed.items.length === 0) break;
        for (let i = 0; i < feed.items.length; i++) {
            let tid = tidOf(feed.items[i].link);
            if (!tid || seen[tid]) continue;
            let subject = cleanSubject(feed.items[i].name);
            // Compare titles loosely: 【】 vs ［］, scripts, stray spaces, cut-short titles.
            let credit = seriesCredit(subject).value;
            if (!namesMatch(seriesName(subject), name, credit, author)) continue;
            if (!creditsMatch(credit, author)) continue;
            seen[tid] = true;
            chapters.push({ tid: tid, subject: subject, order: chapterOrder(subject) });
        }
        if (!feed.next) break;
        page = feed.next;
    }
    return chapters;
}

// A part reposted under the same subject is the same part: keep the first post.
function dedupeChapters(chapters) {
    let bySubject = {};
    let out = [];
    chapters.sort(function (a, b) { return a.tid - b.tid; });
    for (let i = 0; i < chapters.length; i++) {
        // Only subjects with a part marker identify a part; plain titles may repeat.
        let key = chapters[i].order >= 0 ? subjectKey(chapters[i].subject) : "";
        if (key && bySubject[key]) continue;
        if (key) bySubject[key] = true;
        out.push(chapters[i]);
    }
    return out;
}

// ---------------------------------------------------------------------------
// Filling holes from the poster's own thread list. The board search misses parts
// (too many hits for a short title, a title spelled differently), which shows up as
// a hole in the chapter numbers: 360-370, 381-386 but no 371-380. The poster's list
// (index.php?app=forum&act=userview, newest first, ~100 per page) is then read
// page by page until the holes are filled or the list is older than the holes.
// ---------------------------------------------------------------------------

const POSTER_MAX_PAGES = 30;
const POSTER_CACHE_MS = 10 * 60 * 1000;

// The poster's user name, from the 前期主贴 link (or the sender line) of a thread.
function posterNameOf(doc) {
    let links = doc.select("a");
    for (let i = 0; i < links.size(); i++) {
        let href = String(links.get(i).attr("href") || "");
        if (href.indexOf("act=userview") !== -1 && href.indexOf("username=") !== -1) {
            let name = urlParam(href.replace(/&amp;/g, "&"), "username");
            if (name) return name;
        }
    }
    let sender = doc.select(".sender a").first();
    return sender !== null ? sender.text().trim() : "";
}

function threadInfo(tid) {
    let response = fetch(threadUrl(tid));
    if (!response.ok) return { subject: "", user: "" };
    let doc = response.html();
    return { subject: doc.select("h1.main-title").text().trim(), user: posterNameOf(doc) };
}

// One page of the poster's list: [{tid, subject}] plus whether a next page exists.
function posterPage(user, page) {
    let key = "cool18-uv-" + user + "-" + page;
    try {
        let cached = cacheStorage.getItem(key);
        if (cached) {
            let data = JSON.parse(cached);
            if (data && Date.now() - data.t < POSTER_CACHE_MS) return data;
        }
    } catch (error) {
    }
    let url = BASE_URL + "/index.php?app=forum&act=userview&username=" + encodeURIComponent(user) + (page > 1 ? "&p=" + page : "");
    let response = fetch(url);
    if (!response.ok) return null;
    let doc = response.html();
    let rows = [];
    let seen = {};
    doc.select("a").forEach(function (link) {
        let href = String(link.attr("href") || "");
        if (href.indexOf("act=threadview") === -1) return;
        let tid = tidOf(href);
        let subject = cleanSubject(link.text());
        if (!tid || !subject || seen[tid]) return;
        seen[tid] = true;
        rows.push({ tid: tid, subject: subject });
    });
    let next = false;
    doc.select("a").forEach(function (link) {
        let href = String(link.attr("href") || "");
        let match = href.match(/[?&]p=(\d+)/);
        if (match && parseInt(match[1], 10) > page && href.indexOf("act=userview") !== -1) next = true;
    });
    let data = { t: Date.now(), rows: rows, next: next };
    try {
        cacheStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
    }
    return data;
}

// Holes in the chapter numbers, as tid windows to look in. A hole before the first
// known part (it does not start at chapter 1) has no lower tid bound.
function chapterHoles(chapters) {
    let known = [];
    for (let i = 0; i < chapters.length; i++) {
        if (chapters[i].reply) continue;
        let range = chapterRange(chapters[i].subject);
        if (range) known.push({ tid: chapters[i].tid, start: range.start, end: range.end });
    }
    known.sort(function (a, b) { return a.start - b.start || a.tid - b.tid; });
    let holes = [];
    if (known.length === 0) return holes;
    if (known[0].start > 1) holes.push({ from: 0, to: known[0].tid });
    let reach = known[0].end;
    for (let i = 1; i < known.length; i++) {
        if (known[i].start > reach + 1) holes.push({ from: known[i - 1].tid, to: known[i].tid });
        if (known[i].end > reach) reach = known[i].end;
    }
    return holes;
}

function fillFromPoster(chapters, name, author, user) {
    if (!user) return chapters;
    let holes = chapterHoles(chapters);
    if (holes.length === 0) return chapters;
    let lowest = holes[0].from;
    for (let i = 1; i < holes.length; i++) lowest = Math.min(lowest, holes[i].from);
    let seenTid = {};
    let earliest = 0;
    for (let i = 0; i < chapters.length; i++) {
        seenTid[chapters[i].tid] = true;
        if (!earliest || chapters[i].tid < earliest) earliest = chapters[i].tid;
    }
    let dry = 0;
    for (let page = 1; page <= POSTER_MAX_PAGES; page++) {
        let data = posterPage(user, page);
        if (data === null || data.rows.length === 0) break;
        let found = false;
        let pageMin = 0;
        for (let i = 0; i < data.rows.length; i++) {
            let row = data.rows[i];
            if (!pageMin || row.tid < pageMin) pageMin = row.tid;
            if (seenTid[row.tid]) continue;
            let credit = seriesCredit(row.subject).value;
            if (!namesMatch(seriesName(row.subject), name, credit, author)) continue;
            if (!creditsMatch(credit, author)) continue;
            seenTid[row.tid] = true;
            chapters.push({ tid: row.tid, subject: row.subject, order: chapterOrder(row.subject) });
            found = true;
        }
        if (chapterHoles(chapters).length === 0) break;
        // Past every hole with a lower bound: older pages cannot fill them.
        if (lowest > 0 && pageMin && pageMin < lowest) break;
        // A hole before the first part: keep going while older parts still turn up.
        if (lowest === 0 && pageMin && pageMin < earliest) {
            dry = found ? 0 : dry + 1;
            if (dry >= 3) break;
        }
        if (!data.next) break;
    }
    return chapters;
}

// Every part thread of the novel, in reading order. `current` ({tid, subject}) is the
// part the reader opened; it is kept even if the board search misses it. `user` is
// the poster, whose own thread list fills holes the search leaves.
function seriesChapters(name, author, current, user) {
    let chapters = [];
    let seenTid = {};
    let addAll = function (list) {
        for (let i = 0; i < list.length; i++) {
            if (seenTid[list[i].tid]) continue;
            seenTid[list[i].tid] = true;
            chapters.push(list[i]);
        }
    };
    let queries = seriesQueries(name);
    for (let i = 0; i < queries.length; i++) addAll(collectSeries(queries[i], name, author));
    if (chapters.length === 0) {
        let fallback = seriesFallbackQueries(name);
        for (let i = 0; i < fallback.length && chapters.length === 0; i++) {
            if (queries.indexOf(fallback[i]) === -1) addAll(collectSeries(fallback[i], name, author));
        }
    }
    if (current && current.tid) {
        let found = false;
        for (let i = 0; i < chapters.length; i++) {
            if (chapters[i].tid === current.tid) found = true;
        }
        let info = null;
        if (!found || !user) info = current.subject && user ? null : threadInfo(current.tid);
        if (info && !user) user = info.user;
        if (!found) {
            let subject = current.subject || (info ? info.subject : "");
            if (subject) chapters.push({ tid: current.tid, subject: cleanSubject(subject), order: chapterOrder(subject) });
        }
    }
    chapters = fillFromPoster(chapters, name, author, user);
    chapters = dedupeChapters(chapters);
    chapters = withPartReplies(chapters, name, author);
    return sortParts(chapters);
}

// Reading order. A part without a marker sits right after the part posted before
// it, so every part gets a sortable position and the order stays consistent.
function sortParts(chapters) {
    chapters.sort(function (a, b) { return a.tid - b.tid; });
    let last = 0;
    for (let i = 0; i < chapters.length; i++) {
        if (chapters[i].order >= 0) last = chapters[i].order;
        chapters[i].rank = chapters[i].order >= 0 ? chapters[i].order : last;
    }
    chapters.sort(function (a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.tid - b.tid;
    });
    return chapters;
}

function threadSubject(tid) {
    let response = fetch(threadUrl(tid));
    if (!response.ok) return "";
    return response.html().select("h1.main-title").text().trim();
}

// Content replies of one thread: direct replies big enough to be text, not comments.
function contentReplies(tid) {
    let response = fetch(BASE_URL + "/index.php?app=forum&act=achildlist&tid=" + tid);
    if (!response.ok) return [];
    let rows = null;
    try {
        rows = response.json();
    } catch (error) {
        return [];
    }
    let parts = [];
    for (let i = 0; i < (rows ? rows.length : 0); i++) {
        let row = rows[i];
        if (parseInt(row.uptid, 10) !== tid) continue;
        if (parseInt(row.size, 10) < REPLY_MIN_SIZE) continue;
        parts.push(row);
    }
    parts.sort(function (a, b) { return parseInt(a.tid, 10) - parseInt(b.tid, 10); });
    return parts;
}

// Some posters add later parts as replies under an earlier part thread instead of a
// new thread; the board search lists only the threads. Pull in replies that are
// marked as parts (a chapter marker or the novel's title), placed by their marker,
// or right after their parent when they carry none.
function withPartReplies(chapters, name, author) {
    let seen = {};
    for (let i = 0; i < chapters.length; i++) seen[chapters[i].tid] = true;
    let extra = [];
    for (let i = 0; i < chapters.length; i++) {
        let replies = contentReplies(chapters[i].tid);
        for (let j = 0; j < replies.length; j++) {
            let tid = parseInt(replies[j].tid, 10);
            if (seen[tid]) continue;
            let subject = cleanSubject(replies[j].subject);
            let order = chapterOrder(subject);
            let sameName = namesMatch(seriesName(subject), name, seriesCredit(subject).value, author);
            if (order < 0 && !sameName) continue;
            seen[tid] = true;
            extra.push({ tid: tid, subject: subject, order: order >= 0 ? order : chapters[i].order, reply: true });
        }
    }
    return chapters.concat(extra);
}

// Number of separate part threads (replies pulled in under a part do not count).
function threadPartCount(chapters) {
    let count = 0;
    for (let i = 0; i < chapters.length; i++) {
        if (!chapters[i].reply) count++;
    }
    return count;
}

// Opening any one part: the novel it belongs to when the board has other part
// threads of it, else null (an ordinary post read with its replies).
function seriesFromThread(tid, postedSubject, rootSubject, user) {
    let info = seriesOfSubject(postedSubject) || seriesOfSubject(rootSubject);
    if (info === null) return null;
    let chapters = seriesChapters(info.name, info.author, { tid: tid, subject: postedSubject }, user);
    if (threadPartCount(chapters) < 2) return null;
    info.name = bestSeriesName(info.name, chapters);
    info.chapters = chapters;
    info.url = seriesUrl(info.name, info.label, info.author, tid, user);
    return info;
}
