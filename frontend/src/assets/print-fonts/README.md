# Font cho bản in đề

Các tệp `.woff2` ở đây chỉ được đổi định dạng nén từ `.otf` gốc trên CTAN, không sửa nét chữ hay bớt ký tự.

| Tệp | Font gốc | Giấy phép |
| --- | --- | --- |
| `lmroman10-*` | Latin Modern Roman 10 | [GUST Font License](GUST-FONT-LICENSE.txt) |
| `pagella-*`, `pagella-math` | TeX Gyre Pagella, TeX Gyre Pagella Math | [GUST Font License](GUST-FONT-LICENSE.txt) |
| `schola-*` | TeX Gyre Schola | [GUST Font License](GUST-FONT-LICENSE.txt) |
| `termes-math` | TeX Gyre Termes Math | [GUST Font License](GUST-FONT-LICENSE.txt) |
| `xits-math` | XITS Math | [SIL OFL 1.1](XITS-OFL.txt) |
| `fira-math` | Fira Math | SIL OFL 1.1, cùng nội dung với [XITS-OFL.txt](XITS-OFL.txt), bản quyền ghi trong tệp font |

Tinos, Arimo và Be Vietnam Pro (đều SIL OFL 1.1) lấy từ gói `@fontsource/*`.

Times New Roman, Arial, Palatino Linotype, MathTime và MTPro2 là font có bản quyền, không được phép phân phối
kèm website, nên ứng dụng dùng font mở tương đương ở trên. Máy có sẵn Times New Roman, Arial thì bản in dùng font gốc.

## Dùng đúng MTPro2

Giấy phép MTPro2 (cả bản Lite miễn phí) cho dùng trên máy của người có giấy phép và nhúng vào PDF, nhưng cấm đưa
tệp font cho người khác. Vì vậy gia sư tự chọn tệp font trên máy mình ở trang in; tệp chỉ nằm trong trình duyệt.
Tuyệt đối không thêm tệp MTPro2 vào kho mã này.

Tạo tệp `MTPro2MathLite.otf` từ MTPro2 đã cài bằng công cụ [mtp2otf](https://ctan.org/tex-archive/fonts/utilities/mtp2otf).
