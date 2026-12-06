# vBook extensions

Thêm nguồn này vào vBook:

```
https://raw.githubusercontent.com/Cungbonvotang/vBook/main/plugin.json
```

| Extension | Trang |
|-----------|-------|
| twkan | https://twkan.com |
| 飘天文学 piaotia | https://www.piaotia.com |
| Sáng Tác Việt | https://sangtacviet.app |
| 笔趣阁 biquge.tw | https://www.biquge.tw |
| UU看書 uukanshu.cc | https://uukanshu.cc |
| 同人小说网 trxs | https://www.trxs.cc |
| 禁忌书屋 Cool18 Novels | https://www.cool18.com/bbs4 |

Sửa code trong `<tên>/src`, tăng `version` ở cả `<tên>/plugin.json` lẫn `plugin.json` gốc, rồi đóng gói lại:

```
cd <tên> && rm -f plugin.zip && zip -r -X plugin.zip plugin.json icon.png src
```
