# Prompt mẫu để sinh đề bằng AI

Dùng được với ChatGPT, Gemini, Claude và các AI tương tự. AI trả về mã LaTeX mà trang **Nhập từ LaTeX** của website đọc được ngay.

## Cách dùng

1. Mở **Bài tập**, **Câu hỏi**, **Nhập từ LaTeX**, chọn thẻ **Prompt mẫu**. Chọn cả đề hoặc một câu, điền chủ đề, số câu, mức độ rồi bấm **Sao chép prompt**. Cũng có thể chép thẳng một trong hai prompt bên dưới và sửa phần YÊU CẦU.
2. Gửi prompt cho AI.
3. Dán mã LaTeX nhận được vào ô **Mã LaTeX**, bấm **Phân tích**.
4. Đọc lại từng câu, sửa nếu cần, rồi lưu vào ngân hàng hoặc tạo đề.

AI có thể ra đáp án sai. Luôn tự kiểm tra đáp án trước khi giao cho học sinh.

## Sửa phần YÊU CẦU

| Muốn | Viết |
|---|---|
| Một chủ đề | `- Chủ đề: Phương trình mặt cầu.` |
| Một dạng bài | `- Dạng bài: Tiệm cận.` |
| Một mức độ | `- Mức độ: 3 (vận dụng).` |
| Đổi dạng của câu lẻ | `- Số câu: đúng 1 câu đúng/sai 4 ý.` hoặc `trả lời ngắn`; khi đó nên lấy prompt từ website để phần định dạng khớp dạng câu |
| Yêu cầu riêng | `- Yêu cầu thêm: có 2 câu bài toán thực tế về kinh tế.` |
| Sinh câu tương tự | `- Yêu cầu thêm: tương tự câu sau nhưng đổi số liệu và cách hỏi:` rồi dán câu gốc |

Khi trang này báo lỗi ở một câu, gửi lại cho AI: `Câu 5 báo lỗi "...". Hãy sửa và chỉ trả về câu đó, đúng định dạng cũ.`

## Prompt 1: sinh cả đề 22 câu

<!-- prompt-1 -->
```text
Bạn là giáo viên Toán THPT giàu kinh nghiệm ở Việt Nam, soạn đề theo cấu trúc thi tốt nghiệp THPT từ năm 2025. Hãy soạn một đề theo yêu cầu sau.

YÊU CẦU
- Số câu: 12 câu trắc nghiệm 4 phương án, 4 câu đúng/sai 4 ý, 6 câu trả lời ngắn; tổng 22 câu, xếp đúng thứ tự này.
- Chủ đề: đề tổng hợp, chia đều trong các chủ đề Toán 12: Ứng dụng đạo hàm; Vectơ và hệ toạ độ trong không gian; Mẫu số liệu ghép nhóm; Nguyên hàm và tích phân; Phương trình mặt phẳng; Phương trình đường thẳng; Phương trình mặt cầu; Xác suất có điều kiện.
- Mức độ: khoảng 40% mức 1, 30% mức 2, 20% mức 3, 10% mức 4; trong mỗi phần xếp từ dễ đến khó.

ĐỊNH DẠNG (phần mềm sẽ đọc tự động, sai định dạng là không nhập được)
- Chỉ trả về một khối mã LaTeX duy nhất, không viết gì ngoài khối mã, không có \documentclass hay phần mở đầu.
- Mỗi câu nằm trong \begin{ex} ... \end{ex}. Ngay sau \begin{ex}, trên cùng dòng, ghi %[Mức độ: 1 đến 4]%[Chủ đề: ...]%[Dạng: ...]. Mức 1 nhận biết, 2 thông hiểu, 3 vận dụng, 4 vận dụng cao.
- Ngoài dòng đó không dùng chú thích %. Dấu phần trăm trong đề viết là \%.
- Trắc nghiệm: \choice rồi đúng 4 nhóm {...}; đúng một nhóm bắt đầu bằng \True. Phương án sai phải xuất phát từ lỗi học sinh hay mắc. Vị trí phương án đúng thay đổi giữa các câu.
- Đúng/sai: \choiceTF rồi đúng 4 nhóm {...}; mỗi ý đúng bắt đầu bằng \True, ý sai thì không. Có cả ý đúng và ý sai, độ khó tăng dần.
- Trả lời ngắn: \shortans{...} chỉ chứa một số, tối đa 4 ký tự gồm chữ số, dấu trừ và dấu phẩy thập phân, ví dụ 12 hoặc -1,5 hoặc 0,25. Không ghi đơn vị, phân số hay căn. Kết quả lẻ thì nêu rõ trong đề cần làm tròn đến hàng nào.
- Cuối mỗi câu có \loigiai{...}: lời giải đủ bước, ngắn gọn, nêu rõ kết luận. Các dấu { } phải cân bằng.
- Không tự đánh số "Câu 1", không ghi "A.", "B.", "a)", "b)" ở đầu phương án hoặc mệnh đề.

CÁCH VIẾT TOÁN
- Mọi công thức đặt trong $...$ và chỉ dùng lệnh LaTeX chuẩn mà KaTeX hiển thị được. Không dùng lệnh riêng như \heva, \hoac, \immini, \vv; hệ phương trình dùng \begin{cases} ... \end{cases}, vectơ dùng \overrightarrow.
- Số thập phân trong công thức viết 2{,}5. Toạ độ viết dạng (1;-2;3).
- Bảng số liệu đặt trong $\begin{array}{|c|c|c|} ... \end{array}$, chữ trong bảng đặt trong \text{...}.
- Chỉ vẽ hình khi thật cần, bằng \begin{tikzpicture} ... \end{tikzpicture} với các lệnh TikZ cơ bản, không cần gói ngoài. Không dùng \includegraphics. Không nhắc đến hình nếu không vẽ.
- Viết tiếng Việt chuẩn, đúng thuật ngữ sách giáo khoa, đủ dữ kiện, số liệu hợp lý.

KIỂM TRA TRƯỚC KHI TRẢ LỜI
- Tự giải lại từng câu bằng cách độc lập với lời giải; đáp án phải đúng và duy nhất, khớp với lời giải. Sai thì sửa rồi mới trả lời.
- Đếm lại số câu từng dạng. Các câu không trùng ý, không chỉ khác số liệu.

VÍ DỤ ĐÚNG ĐỊNH DẠNG (chỉ để theo mẫu, không chép lại nội dung)

\begin{ex}%[Mức độ: 1]%[Chủ đề: Ứng dụng đạo hàm]%[Dạng: Tính đơn điệu]
Hàm số $y=x^3-3x$ nghịch biến trên khoảng nào dưới đây?
\choice
{$(0;2)$}
{\True $(-1;1)$}
{$(1;+\infty)$}
{$(-\infty;-1)$}
\loigiai{Ta có $y'=3x^2-3$ và $y'<0 \Leftrightarrow -1<x<1$. Vậy hàm số nghịch biến trên $(-1;1)$.}
\end{ex}

\begin{ex}%[Mức độ: 3]%[Chủ đề: Nguyên hàm và tích phân]%[Dạng: Bài toán chuyển động]
Một ô tô đang chạy thì người lái đạp phanh. Từ lúc đó, ô tô chuyển động chậm dần đều với vận tốc $v(t)=12-2t$ (m/s), trong đó $t$ là thời gian tính bằng giây kể từ lúc đạp phanh.
\choiceTF
{\True Vận tốc của ô tô tại thời điểm $t=2$ là $8$ m/s.}
{Ô tô dừng hẳn sau $5$ giây kể từ lúc đạp phanh.}
{\True Quãng đường ô tô đi được từ lúc đạp phanh đến khi dừng hẳn là $36$ m.}
{Quãng đường ô tô đi được trong $3$ giây đầu là $30$ m.}
\loigiai{a) Đúng: $v(2)=12-4=8$.

b) Sai: $v(t)=0 \Leftrightarrow t=6$.

c) Đúng: $\displaystyle\int_0^6 (12-2t)\,dt=72-36=36$.

d) Sai: $\displaystyle\int_0^3 (12-2t)\,dt=36-9=27$.}
\end{ex}

\begin{ex}%[Mức độ: 2]%[Chủ đề: Xác suất có điều kiện]%[Dạng: Tính xác suất có điều kiện]
Cho hai biến cố $A$, $B$ thoả mãn $P(B)=0{,}4$ và $P(AB)=0{,}1$. Tính $P(A|B)$.
\shortans{0,25}
\loigiai{Ta có $P(A|B)=\dfrac{P(AB)}{P(B)}=\dfrac{0{,}1}{0{,}4}=0{,}25$.}
\end{ex}
```
<!-- /prompt-1 -->

## Prompt 2: sinh một câu

<!-- prompt-2 -->
```text
Bạn là giáo viên Toán THPT giàu kinh nghiệm ở Việt Nam, soạn đề theo cấu trúc thi tốt nghiệp THPT từ năm 2025. Hãy soạn một câu hỏi theo yêu cầu sau.

YÊU CẦU
- Số câu: đúng 1 câu trắc nghiệm 4 phương án.
- Chủ đề: chọn một trong các chủ đề Toán 12: Ứng dụng đạo hàm; Vectơ và hệ toạ độ trong không gian; Mẫu số liệu ghép nhóm; Nguyên hàm và tích phân; Phương trình mặt phẳng; Phương trình đường thẳng; Phương trình mặt cầu; Xác suất có điều kiện.
- Mức độ: 2 (thông hiểu).

ĐỊNH DẠNG (phần mềm sẽ đọc tự động, sai định dạng là không nhập được)
- Chỉ trả về một khối mã LaTeX duy nhất, không viết gì ngoài khối mã, không có \documentclass hay phần mở đầu.
- Mỗi câu nằm trong \begin{ex} ... \end{ex}. Ngay sau \begin{ex}, trên cùng dòng, ghi %[Mức độ: 1 đến 4]%[Chủ đề: ...]%[Dạng: ...]. Mức 1 nhận biết, 2 thông hiểu, 3 vận dụng, 4 vận dụng cao.
- Ngoài dòng đó không dùng chú thích %. Dấu phần trăm trong đề viết là \%.
- Trắc nghiệm: \choice rồi đúng 4 nhóm {...}; đúng một nhóm bắt đầu bằng \True. Phương án sai phải xuất phát từ lỗi học sinh hay mắc. Vị trí phương án đúng thay đổi giữa các câu.
- Cuối mỗi câu có \loigiai{...}: lời giải đủ bước, ngắn gọn, nêu rõ kết luận. Các dấu { } phải cân bằng.
- Không tự đánh số "Câu 1", không ghi "A.", "B.", "a)", "b)" ở đầu phương án hoặc mệnh đề.

CÁCH VIẾT TOÁN
- Mọi công thức đặt trong $...$ và chỉ dùng lệnh LaTeX chuẩn mà KaTeX hiển thị được. Không dùng lệnh riêng như \heva, \hoac, \immini, \vv; hệ phương trình dùng \begin{cases} ... \end{cases}, vectơ dùng \overrightarrow.
- Số thập phân trong công thức viết 2{,}5. Toạ độ viết dạng (1;-2;3).
- Bảng số liệu đặt trong $\begin{array}{|c|c|c|} ... \end{array}$, chữ trong bảng đặt trong \text{...}.
- Chỉ vẽ hình khi thật cần, bằng \begin{tikzpicture} ... \end{tikzpicture} với các lệnh TikZ cơ bản, không cần gói ngoài. Không dùng \includegraphics. Không nhắc đến hình nếu không vẽ.
- Viết tiếng Việt chuẩn, đúng thuật ngữ sách giáo khoa, đủ dữ kiện, số liệu hợp lý.

KIỂM TRA TRƯỚC KHI TRẢ LỜI
- Tự giải lại câu này bằng cách độc lập với lời giải; đáp án phải đúng và duy nhất, khớp với lời giải. Sai thì sửa rồi mới trả lời.

VÍ DỤ ĐÚNG ĐỊNH DẠNG (chỉ để theo mẫu, không chép lại nội dung)

\begin{ex}%[Mức độ: 1]%[Chủ đề: Ứng dụng đạo hàm]%[Dạng: Tính đơn điệu]
Hàm số $y=x^3-3x$ nghịch biến trên khoảng nào dưới đây?
\choice
{$(0;2)$}
{\True $(-1;1)$}
{$(1;+\infty)$}
{$(-\infty;-1)$}
\loigiai{Ta có $y'=3x^2-3$ và $y'<0 \Leftrightarrow -1<x<1$. Vậy hàm số nghịch biến trên $(-1;1)$.}
\end{ex}
```
<!-- /prompt-2 -->
