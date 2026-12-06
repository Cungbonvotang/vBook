# vBook extensions

Thêm nguồn này vào vBook:

```
https://raw.githubusercontent.com/Cungbonvotang/vbook/main/plugin.json
```

| Extension | Trang |
|-----------|-------|
| twkan | https://twkan.com |
| 飘天文学 piaotia | https://www.piaotia.com |

Sửa code trong `<tên>/src`, tăng `version` ở cả `<tên>/plugin.json` lẫn `plugin.json` gốc, rồi đóng gói lại:

```
cd <tên> && rm -f plugin.zip && zip -r -X plugin.zip plugin.json icon.png src
```
