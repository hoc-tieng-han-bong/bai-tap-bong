// Nội dung bài của Bong. Mỗi buổi học thêm một buổi mới vào cuối DAYS, buổi cũ giữ nguyên (không đổi id).
// Khi sửa file này, tăng số ?v=... ở hai dòng <script> trong index.html.
//
// Các loại phần bài (type):
//  words   : luyện viết từ. Mỗi từ: nghe ▶, viết 5 ô (ô đầu có chữ mẫu mờ), nói theo 🎤.
//            item: {ko:"오이", vi:"dưa chuột", emo:"🥒", pr:"[읻따] (không bắt buộc)", g:"tên nhóm (không bắt buộc)"}
//            File nghe: audio/w/<từ>.mp3 và audio/w/<từ>-slow.mp3 (tạo bằng tools/tts.py).
//  inkList : nghe rồi viết tay vào ô. item: {say:"câu đọc", ans:"đáp án"}
//  choice  : chọn đáp án. item: {pre, post, ans, say, opts}
//  compose : viết đoạn ngắn. plan, ans, say
window.DAYS = [
{
  id: "d1",
  label: "Buổi 1",
  date: "18/12",
  title: "Bảng chữ cái: luyện viết, đọc, đánh vần và 받침",
  parts: [
    {
      id: "p1", type: "words",
      title: "Từ quen thuộc",
      items: [
        {ko:"오이", vi:"dưa chuột", emo:"🥒"},
        {ko:"우유", vi:"sữa", emo:"🥛"},
        {ko:"모자", vi:"mũ", emo:"🧢"},
        {ko:"바지", vi:"quần", emo:"👖"},
        {ko:"치마", vi:"váy", emo:"👗"},
        {ko:"사과", vi:"táo", emo:"🍎"},
        {ko:"고기", vi:"thịt", emo:"🥩"},
        {ko:"시계", vi:"đồng hồ", emo:"⌚"},
        {ko:"휴지", vi:"khăn giấy", emo:"🧻"},
        {ko:"돼지", vi:"con lợn", emo:"🐷"},
        {ko:"의자", vi:"ghế", emo:"🪑"},
        {ko:"포도", vi:"nho", emo:"🍇"},
        {ko:"피자", vi:"pizza", emo:"🍕"},
        {ko:"기차", vi:"tàu hỏa", emo:"🚆"},
        {ko:"토끼", vi:"con thỏ", emo:"🐰"}
      ]
    },
    {
      id: "p2", type: "words",
      title: "Từ có 받침",
      items: [
        {g:"ㄱ ㄲ ㅋ → [k]", ko:"책", vi:"quyển sách", emo:"📕"},
        {g:"ㄱ ㄲ ㅋ → [k]", ko:"밖", vi:"bên ngoài", emo:"🌳", pr:"[박]"},
        {g:"ㄱ ㄲ ㅋ → [k]", ko:"부엌", vi:"nhà bếp", emo:"🍳", pr:"[부억]"},
        {g:"ㄴ → [n]", ko:"문", vi:"cánh cửa", emo:"🚪"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"곧", vi:"sắp, ngay", emo:"⏳"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"옷", vi:"quần áo", emo:"👕", pr:"[옫]"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"있다", vi:"có", emo:"✅", pr:"[읻따]"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"낮", vi:"ban ngày", emo:"☀️", pr:"[낟]"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"꽃", vi:"hoa", emo:"🌸", pr:"[꼳]"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"끝", vi:"kết thúc", emo:"🏁", pr:"[끋]"},
        {g:"ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ → [t]", ko:"좋다", vi:"tốt, thích", emo:"👍", pr:"[조타]"},
        {g:"ㄹ → [l]", ko:"물", vi:"nước", emo:"💧"},
        {g:"ㅁ → [m]", ko:"밤", vi:"ban đêm", emo:"🌙"},
        {g:"ㅂ ㅍ → [p]", ko:"밥", vi:"cơm", emo:"🍚"},
        {g:"ㅂ ㅍ → [p]", ko:"앞", vi:"phía trước", emo:"⬆️", pr:"[압]"},
        {g:"ㅇ → [ng]", ko:"방", vi:"căn phòng", emo:"🛏️"},
        {g:"받침 kép", ko:"앉다", vi:"ngồi", emo:"💺", pr:"[안따]"},
        {g:"받침 kép", ko:"많다", vi:"nhiều", emo:"➕", pr:"[만타]"},
        {g:"받침 kép", ko:"읽다", vi:"đọc", emo:"📖", pr:"[익따]"},
        {g:"받침 kép", ko:"삶", vi:"cuộc sống", emo:"🌱", pr:"[삼]"},
        {g:"받침 kép", ko:"넓다", vi:"rộng", emo:"↔️", pr:"[널따]"},
        {g:"받침 kép", ko:"싫다", vi:"ghét", emo:"👎", pr:"[실타]"},
        {g:"받침 kép", ko:"없다", vi:"không có", emo:"❌", pr:"[업따]"}
      ]
    }
  ]
},
{
  id: "d2",
  label: "Buổi 2",
  date: "24/12",
  title: "Chào hỏi và giới thiệu bản thân",
  parts: [
    {
      id: "p1", type: "words", cells: 2, wide: true, ghost: false,
      title: "Hai câu chào",
      note: "Nghe rồi viết chính tả 2 lần. Bí quá thì bấm 👀.",
      items: [
        {ko:"안녕하세요", vi:"Xin chào (thân thiện)", emo:"👋"},
        {ko:"안녕하십니까", vi:"Xin chào (trang trọng)", emo:"🙇"}
      ]
    },
    {
      id: "p2", type: "words", cells: 1, wide: true, ghost: false,
      title: "Giới thiệu bản thân",
      note: "Nghe, viết chính tả 1 lần, rồi nói theo.",
      rule: [
        ["제 이름은 ___입니다", "Tên tôi là ___", "제 = của tôi"],
        ["저는 ___입니다", "Tôi là ___", "저 = tôi"]
      ],
      items: [
        {ko:"제 이름은 퐁입니다.", vi:"Tên tôi là Phong."},
        {ko:"저는 베트남 사람입니다.", vi:"Tôi là người Việt Nam."},
        {ko:"저는 학생입니다.", vi:"Tôi là học sinh."}
      ]
    },
    {
      id: "p3", type: "words", cells: 2,
      title: "Đất nước",
      note: "Nghe, viết 2 lần, nói theo.",
      items: [
        {ko:"한국", vi:"Hàn Quốc", emo:"🇰🇷"},
        {ko:"미국", vi:"Mỹ", emo:"🇺🇸"},
        {ko:"태국", vi:"Thái Lan", emo:"🇹🇭"},
        {ko:"일본", vi:"Nhật Bản", emo:"🇯🇵"},
        {ko:"중국", vi:"Trung Quốc", emo:"🇨🇳"},
        {ko:"영국", vi:"Anh", emo:"🇬🇧"},
        {ko:"호주", vi:"Úc", emo:"🇦🇺"},
        {ko:"독일", vi:"Đức", emo:"🇩🇪"}
      ]
    },
    {
      id: "p4", type: "choice",
      title: "Tiếng nước nào? Người nước nào?",
      note: "Nghe rồi chọn đáp án đúng.",
      rule: [
        ["nước + 어", "tiếng nước đó", "한국 → 한국어 · 영국 → 영어"],
        ["nước + 사람", "người nước đó", "한국 → 한국 사람"]
      ],
      items: [
        {pre:"🇰🇷 tiếng Hàn = ", post:"", ans:"한국어", say:"한국어", opts:["한국어","한국 사람","중국어"]},
        {pre:"🇹🇭 tiếng Thái = ", post:"", ans:"태국어", say:"태국어", opts:["태국","태국어","일본어"]},
        {pre:"🇨🇳 tiếng Trung = ", post:"", ans:"중국어", say:"중국어", opts:["중국어","한국어","중국 사람"]},
        {pre:"🇬🇧 tiếng Anh = ", post:"", ans:"영어", say:"영어", opts:["영국어","영어","영국"]},
        {pre:"🇯🇵 tiếng Nhật = ", post:"", ans:"일본어", say:"일본어", opts:["일본 사람","중국어","일본어"]},
        {pre:"🇩🇪 tiếng Đức = ", post:"", ans:"독일어", say:"독일어", opts:["독일어","독일","태국어"]},
        {pre:"🇺🇸 người Mỹ = ", post:"", ans:"미국 사람", say:"미국 사람", opts:["미국어","미국 사람","영국 사람"]},
        {pre:"🇦🇺 người Úc = ", post:"", ans:"호주 사람", say:"호주 사람", opts:["호주 사람","독일 사람","호주어"]},
        {pre:"🇨🇳 người Trung Quốc = ", post:"", ans:"중국 사람", say:"중국 사람", opts:["중국어","중국 사람","일본 사람"]},
        {pre:"🇬🇧 người Anh = ", post:"", ans:"영국 사람", say:"영국 사람", opts:["영어","미국 사람","영국 사람"]},
        {pre:"🇩🇪 người Đức = ", post:"", ans:"독일 사람", say:"독일 사람", opts:["독일 사람","독일어","태국 사람"]},
        {pre:"🇯🇵 người Nhật = ", post:"", ans:"일본 사람", say:"일본 사람", opts:["중국 사람","일본 사람","일본어"]}
      ]
    },
    {
      id: "p5", type: "words", cells: 2,
      title: "Nghề nghiệp",
      note: "Nghe, viết 2 lần, nói theo.",
      items: [
        {ko:"학생", vi:"học sinh", emo:"🎒"},
        {ko:"선생님", vi:"giáo viên", emo:"👩‍🏫"},
        {ko:"주부", vi:"nội trợ", emo:"🏠"},
        {ko:"회사원", vi:"nhân viên văn phòng", emo:"💼"},
        {ko:"의사", vi:"bác sĩ", emo:"🩺"},
        {ko:"공무원", vi:"công chức", emo:"🏛️"}
      ]
    },
    {
      id: "p6", type: "translate",
      title: "Dịch sang tiếng Hàn",
      note: "Viết câu tiếng Hàn. Viết xong mới bấm 👀 để xem đáp án và nghe.",
      items: [
        {vi:"Tôi là người Trung Quốc.", ko:"저는 중국 사람입니다."},
        {vi:"Tôi là người Anh.", ko:"저는 영국 사람입니다."},
        {vi:"Tôi là người Úc.", ko:"저는 호주 사람입니다."},
        {vi:"Tôi là người Đức.", ko:"저는 독일 사람입니다."},
        {vi:"Tôi là bác sĩ.", ko:"저는 의사입니다."},
        {vi:"Tôi là công chức.", ko:"저는 공무원입니다."},
        {vi:"Tôi là giáo viên tiếng Anh.", ko:"저는 영어 선생님입니다."},
        {vi:"Tôi là nội trợ.", ko:"저는 주부입니다."},
        {vi:"Tôi là nhân viên văn phòng.", ko:"저는 회사원입니다."},
        {vi:"Tôi là học sinh Việt Nam.", ko:"저는 베트남 학생입니다."},
        {vi:"Tôi là học sinh Hàn Quốc.", ko:"저는 한국 학생입니다."},
        {vi:"Tên tôi là Phong.", ko:"제 이름은 퐁입니다."}
      ]
    },
    {
      id: "p7", type: "words", cells: 1, wide: true, ghost: false,
      title: "Câu chào hỏi thông dụng",
      note: "Nghe, viết chính tả 1 lần, nói theo.",
      items: [
        {g:"Lần đầu gặp", ko:"처음 뵙겠습니다", vi:"Lần đầu được gặp bạn", emo:"🤝"},
        {g:"Lần đầu gặp", ko:"만나서 반갑습니다", vi:"Rất vui được gặp bạn", emo:"😊"},
        {g:"Tạm biệt", ko:"안녕히 가세요", vi:"Đi cẩn thận nhé (chào người đi)", emo:"🚶"},
        {g:"Tạm biệt", ko:"안녕히 계세요", vi:"Ở lại nhé (chào người ở lại)", emo:"🏡"},
        {g:"Hẹn gặp lại", ko:"또 만나요", vi:"Hẹn gặp lại", emo:"👋"},
        {g:"Hẹn gặp lại", ko:"또 봅시다", vi:"Lần sau gặp nhé", emo:"🔁"},
        {g:"Xin lỗi", ko:"죄송합니다", vi:"Xin lỗi (rất lịch sự)", emo:"🙇"},
        {g:"Xin lỗi", ko:"미안합니다", vi:"Xin lỗi (lịch sự)", emo:"🙏"},
        {g:"Xin lỗi", ko:"죄송해요", vi:"Xin lỗi (mềm hơn)", emo:"😔"},
        {g:"Xin lỗi", ko:"미안해요", vi:"Xin lỗi (thân mật hơn)", emo:"🥲"}
      ]
    }
  ]
},
{
  id: "d4",
  label: "Buổi 4",
  date: "26/12",
  title: "자기소개: Bạn là ai, người nước nào?",
  parts: [
    {
      id: "p1", type: "words", cells: 2,
      title: "Thêm nước mới",
      note: "Nghe, viết 2 lần, nói theo.",
      items: [
        {ko:"프랑스", vi:"Pháp", emo:"🇫🇷"},
        {ko:"러시아", vi:"Nga", emo:"🇷🇺"},
        {ko:"인도", vi:"Ấn Độ", emo:"🇮🇳"},
        {ko:"인도네시아", vi:"Indonesia", emo:"🇮🇩"},
        {ko:"말레이시아", vi:"Malaysia", emo:"🇲🇾"},
        {ko:"필리핀", vi:"Philippines", emo:"🇵🇭"},
        {ko:"몽골", vi:"Mông Cổ", emo:"🇲🇳"},
        {ko:"네팔", vi:"Nepal", emo:"🇳🇵"},
        {ko:"캄보디아", vi:"Campuchia", emo:"🇰🇭"},
        {ko:"미얀마", vi:"Myanmar", emo:"🇲🇲"},
        {ko:"라오스", vi:"Lào", emo:"🇱🇦"}
      ]
    },
    {
      id: "p2", type: "choice",
      title: "Nghe đoán nước",
      note: "Nghe tên nước rồi chọn. Mấy nước tên dài chỉ cần nhận ra, chưa cần viết.",
      items: [
        {pre:"", post:"", say:"독일", ans:"🇩🇪 Đức", opts:["🇫🇷 Pháp","🇩🇪 Đức","🇯🇵 Nhật Bản"]},
        {pre:"", post:"", say:"우즈베키스탄", ans:"🇺🇿 Uzbekistan", opts:["🇺🇿 Uzbekistan","🇵🇰 Pakistan","🇮🇩 Indonesia"]},
        {pre:"", post:"", say:"호주", ans:"🇦🇺 Úc", opts:["🇬🇧 Anh","🇨🇳 Trung Quốc","🇦🇺 Úc"]},
        {pre:"", post:"", say:"방글라데시", ans:"🇧🇩 Bangladesh", opts:["🇲🇾 Malaysia","🇧🇩 Bangladesh","🇲🇳 Mông Cổ"]},
        {pre:"", post:"", say:"스리랑카", ans:"🇱🇰 Sri Lanka", opts:["🇱🇰 Sri Lanka","🇷🇺 Nga","🇫🇷 Pháp"]},
        {pre:"", post:"", say:"태국", ans:"🇹🇭 Thái Lan", opts:["🇰🇷 Hàn Quốc","🇺🇸 Mỹ","🇹🇭 Thái Lan"]},
        {pre:"", post:"", say:"파키스탄", ans:"🇵🇰 Pakistan", opts:["🇵🇭 Philippines","🇵🇰 Pakistan","🇺🇿 Uzbekistan"]},
        {pre:"", post:"", say:"영국", ans:"🇬🇧 Anh", opts:["🇬🇧 Anh","🇺🇸 Mỹ","🇨🇳 Trung Quốc"]},
        {pre:"", post:"", say:"키르기스스탄", ans:"🇰🇬 Kyrgyzstan", opts:["🇹🇯 Tajikistan","🇵🇰 Pakistan","🇰🇬 Kyrgyzstan"]},
        {pre:"", post:"", say:"타지키스탄", ans:"🇹🇯 Tajikistan", opts:["🇹🇯 Tajikistan","🇰🇬 Kyrgyzstan","🇹🇭 Thái Lan"]},
        {pre:"", post:"", say:"미국", ans:"🇺🇸 Mỹ", opts:["🇲🇲 Myanmar","🇺🇸 Mỹ","🇬🇧 Anh"]},
        {pre:"", post:"", say:"동티모르", ans:"🇹🇱 Đông Timor", opts:["🇩🇪 Đức","🇲🇳 Mông Cổ","🇹🇱 Đông Timor"]}
      ]
    },
    {
      id: "p3", type: "words", cells: 2,
      title: "Từ mới",
      note: "Nghe, viết 2 lần, nói theo.",
      items: [
        {g:"Để hỏi và giới thiệu", ko:"나라", vi:"đất nước", emo:"🌏"},
        {g:"Để hỏi và giới thiệu", ko:"이름", vi:"tên", emo:"🏷️"},
        {g:"Để hỏi và giới thiệu", ko:"국적", vi:"quốc tịch", emo:"🛂", pr:"[국쩍]"},
        {g:"Để hỏi và giới thiệu", ko:"어느", vi:"nào", emo:"❓"},
        {g:"Để hỏi và giới thiệu", ko:"누구", vi:"ai", emo:"🤔"},
        {g:"Thêm nghề nghiệp", ko:"은행원", vi:"nhân viên ngân hàng", emo:"🏦"},
        {g:"Thêm nghề nghiệp", ko:"약사", vi:"dược sĩ", emo:"💊", pr:"[약싸]"},
        {g:"Thêm nghề nghiệp", ko:"운전기사", vi:"lái xe", emo:"🚕"},
        {g:"Thêm nghề nghiệp", ko:"관광 가이드", vi:"hướng dẫn viên du lịch", emo:"🚩"}
      ]
    },
    {
      id: "p4", type: "choice",
      title: "입니다 hay 입니까?",
      note: "Nhìn dấu ở cuối câu và nghĩa rồi chọn.",
      rule: [
        ["___입니다.", "Là ___. (câu kể)", "학생입니다."],
        ["___입니까?", "Có phải là ___ không? (câu hỏi)", "학생입니까?"]
      ],
      opts: ["입니다","입니까"],
      items: [
        {pre:"저는 베트남 사람", post:".", ans:"입니다"},
        {pre:"약사", post:"?", ans:"입니까"},
        {pre:"누구", post:"?", ans:"입니까"},
        {pre:"제 이름은 퐁", post:".", ans:"입니다"},
        {pre:"어느 나라 사람", post:"?", ans:"입니까"},
        {pre:"저는 은행원", post:".", ans:"입니다"}
      ]
    },
    {
      id: "p5", type: "choice",
      title: "어느 hay 누구?",
      note: "Hỏi người thì dùng 누구, hỏi \"nào\" thì dùng 어느.",
      rule: [
        ["누구입니까?", "Ai vậy?", "Trả lời: 퐁입니다."],
        ["어느 나라 사람입니까?", "Bạn là người nước nào?", "Trả lời: 베트남 사람입니다."]
      ],
      opts: ["어느","누구"],
      items: [
        {pre:"(người nước nào?) ", post:" 나라 사람입니까?", ans:"어느"},
        {pre:"(ai vậy?) ", post:"입니까?", ans:"누구"},
        {pre:"가: ", post:"입니까?  나: 선생님입니다.", ans:"누구"},
        {pre:"가: ", post:" 나라 사람입니까?  나: 몽골 사람입니다.", ans:"어느"},
        {pre:"(nước nào?) ", post:" 나라입니까?", ans:"어느"},
        {pre:"가: ", post:"입니까?  나: 퐁입니다.", ans:"누구"}
      ]
    },
    {
      id: "p6", type: "inkList",
      title: "Nhìn hình trả lời",
      note: "Nghe câu hỏi, nhìn hình rồi viết câu trả lời. Ví dụ: 🇻🇳 → 저는 베트남 사람입니다.",
      items: [
        {say:"어느 나라 사람입니까?", show:"🇫🇷 Pháp", ans:"저는 프랑스 사람입니다."},
        {say:"어느 나라 사람입니까?", show:"🇳🇵 Nepal", ans:"저는 네팔 사람입니다."},
        {say:"누구입니까?", show:"💊 dược sĩ", ans:"약사입니다."},
        {say:"어느 나라 사람입니까?", show:"🇷🇺 Nga", ans:"저는 러시아 사람입니다."},
        {say:"누구입니까?", show:"🏦 nhân viên ngân hàng", ans:"은행원입니다."},
        {say:"어느 나라 사람입니까?", show:"🇮🇩 Indonesia", ans:"저는 인도네시아 사람입니다."},
        {say:"누구입니까?", show:"🚕 lái xe", ans:"운전기사입니다."},
        {say:"어느 나라 사람입니까?", show:"🇰🇭 Campuchia", ans:"저는 캄보디아 사람입니다."}
      ]
    },
    {
      id: "p7", type: "choice",
      title: "Tình huống này nói gì?",
      note: "Tưởng tượng mình đang ở đó rồi chọn câu hợp nhất.",
      items: [
        {pre:"Em đi về, chị ở lại. Em chào chị: ", post:"", ans:"안녕히 계세요", opts:["안녕히 가세요","안녕히 계세요","처음 뵙겠습니다"]},
        {pre:"Khách ra về, em ở lại nhà. Em chào khách: ", post:"", ans:"안녕히 가세요", opts:["안녕히 가세요","안녕히 계세요","감사합니다"]},
        {pre:"Câu đầu tiên khi mới gặp một người lần đầu: ", post:"", ans:"처음 뵙겠습니다", opts:["또 만나요","다시 봅시다","처음 뵙겠습니다"]},
        {pre:"Người ta tặng quà cho em: ", post:"", ans:"감사합니다", opts:["미안합니다","감사합니다","안녕하세요"]},
        {pre:"Em lỡ giẫm vào chân một bác lớn tuổi: ", post:"", ans:"죄송합니다", opts:["죄송합니다","고맙습니다","만나서 반갑습니다"]},
        {pre:"Hai người vừa nói tên xong. Em nói rất vui được gặp: ", post:"", ans:"만나서 반갑습니다", opts:["안녕히 가세요","만나서 반갑습니다","죄송해요"]},
        {pre:"Tan học, hẹn bạn hôm sau gặp lại: ", post:"", ans:"또 만나요", opts:["또 만나요","처음 뵙겠습니다","미안해요"]},
        {pre:"Hai người cùng ra về, mỗi người một đường: ", post:"", ans:"안녕히 가세요", opts:["안녕히 계세요","처음 뵙겠습니다","안녕히 가세요"]},
        {pre:"Vào phòng phỏng vấn, chào thật trang trọng: ", post:"", ans:"안녕하십니까", opts:["안녕하십니까","또 만나요","고맙습니다"]},
        {pre:"Bạn giữ cửa giúp em: ", post:"", ans:"고맙습니다", opts:["미안해요","안녕히 계세요","고맙습니다"]}
      ]
    },
    {
      id: "p8", type: "words", cells: 1, wide: true, ghost: false,
      title: "Viết câu chào",
      note: "Nghe, viết chính tả 1 lần, nói theo. Bí quá thì bấm 👀.",
      items: [
        {g:"Câu mới", ko:"감사합니다", vi:"Cảm ơn (trang trọng)", emo:"🙇", pr:"[감사함니다]"},
        {g:"Câu mới", ko:"고맙습니다", vi:"Cảm ơn (gần gũi hơn)", emo:"💐", pr:"[고맙씀니다]"},
        {g:"Câu mới", ko:"다시 봅시다", vi:"Hẹn gặp lại", emo:"🔁", pr:"[다시 봅씨다]"},
        {g:"Ôn lại", ko:"처음 뵙겠습니다", vi:"Lần đầu được gặp bạn", emo:"🤝"},
        {g:"Ôn lại", ko:"안녕히 가세요", vi:"Đi cẩn thận nhé (chào người đi)", emo:"🚶"},
        {g:"Ôn lại", ko:"안녕히 계세요", vi:"Ở lại nhé (chào người ở lại)", emo:"🏡"}
      ]
    },
    {
      id: "p9", type: "translate",
      title: "Dịch sang tiếng Hàn",
      note: "Viết xong mới bấm 👀 để xem đáp án và nghe.",
      items: [
        {vi:"Bạn là người nước nào?", ko:"어느 나라 사람입니까?"},
        {vi:"Tôi là người Nga.", ko:"저는 러시아 사람입니다."},
        {vi:"Ai vậy?", ko:"누구입니까?"},
        {vi:"Bạn là người Philippines phải không?", ko:"필리핀 사람입니까?"},
        {vi:"Tôi là hướng dẫn viên du lịch.", ko:"저는 관광 가이드입니다."},
        {vi:"Bạn là nhân viên ngân hàng phải không?", ko:"은행원입니까?"},
        {vi:"Rất vui được gặp bạn.", ko:"만나서 반갑습니다."},
        {vi:"Cảm ơn. Hẹn gặp lại.", ko:"감사합니다. 또 만나요."}
      ]
    },
    {
      id: "p10", type: "compose",
      title: "Viết đoạn hội thoại",
      note: "Em gặp một bạn người Pháp lần đầu. Viết lời 가 (em) và 나 (bạn ấy): chào nhau, nói tên, hỏi người nước nào, rồi tạm biệt.",
      ans: "가: 안녕하세요? 처음 뵙겠습니다. 제 이름은 퐁입니다. / 나: 안녕하세요? 저는 마리입니다. 만나서 반갑습니다. / 가: 어느 나라 사람입니까? / 나: 저는 프랑스 사람입니다. / 가: 저는 베트남 사람입니다. 또 만나요. / 나: 안녕히 가세요."
    }
  ]
}
];

// Luyện nghe giáo trình. Mỗi lần giao một mục, mục mới đặt lên đầu. Tiến độ riêng, không cần khớp buổi.
// Mẫu:
// { id:"n1", name:"Lần 1 · Sách Tổng hợp, bài 1", tracks:[
//   { id:"t05", name:"Track 5", all:"audio/t05-all.mp3", lines:[ {sp:"가", ko:"안녕하세요?", vi:"Xin chào.", a:"audio/t05-1.mp3"} ] }
// ]}
window.LESSONS = [
];

// Kho từ vựng, chia theo buổi. Gom từ sách, từ chị ghi thêm và từ học trong buổi.
// word: {ko, vi, emo, pr}. Nghe dùng audio/w/<từ>.mp3.
window.VOCAB = [
{
  id: "b1", label: "Buổi 1", title: "Bảng chữ cái: luyện viết, đọc, đánh vần và 받침", date: "18/12",
  words: [
    {ko:"오이", vi:"dưa chuột", emo:"🥒"},
    {ko:"우유", vi:"sữa", emo:"🥛"},
    {ko:"모자", vi:"mũ", emo:"🧢"},
    {ko:"바지", vi:"quần", emo:"👖"},
    {ko:"치마", vi:"váy", emo:"👗"},
    {ko:"사과", vi:"táo", emo:"🍎"},
    {ko:"고기", vi:"thịt", emo:"🥩"},
    {ko:"시계", vi:"đồng hồ", emo:"⌚"},
    {ko:"휴지", vi:"khăn giấy", emo:"🧻"},
    {ko:"돼지", vi:"con lợn", emo:"🐷"},
    {ko:"의자", vi:"ghế", emo:"🪑"},
    {ko:"포도", vi:"nho", emo:"🍇"},
    {ko:"피자", vi:"pizza", emo:"🍕"},
    {ko:"기차", vi:"tàu hỏa", emo:"🚆"},
    {ko:"토끼", vi:"con thỏ", emo:"🐰"},
    {ko:"책", vi:"quyển sách", emo:"📕"},
    {ko:"밖", vi:"bên ngoài", emo:"🌳", pr:"[박]"},
    {ko:"부엌", vi:"nhà bếp", emo:"🍳", pr:"[부억]"},
    {ko:"문", vi:"cánh cửa", emo:"🚪"},
    {ko:"곧", vi:"sắp, ngay", emo:"⏳"},
    {ko:"옷", vi:"quần áo", emo:"👕", pr:"[옫]"},
    {ko:"있다", vi:"có", emo:"✅", pr:"[읻따]"},
    {ko:"낮", vi:"ban ngày", emo:"☀️", pr:"[낟]"},
    {ko:"꽃", vi:"hoa", emo:"🌸", pr:"[꼳]"},
    {ko:"끝", vi:"kết thúc", emo:"🏁", pr:"[끋]"},
    {ko:"좋다", vi:"tốt, thích", emo:"👍", pr:"[조타]"},
    {ko:"물", vi:"nước", emo:"💧"},
    {ko:"밤", vi:"ban đêm", emo:"🌙"},
    {ko:"밥", vi:"cơm", emo:"🍚"},
    {ko:"앞", vi:"phía trước", emo:"⬆️", pr:"[압]"},
    {ko:"방", vi:"căn phòng", emo:"🛏️"},
    {ko:"앉다", vi:"ngồi", emo:"💺", pr:"[안따]"},
    {ko:"많다", vi:"nhiều", emo:"➕", pr:"[만타]"},
    {ko:"읽다", vi:"đọc", emo:"📖", pr:"[익따]"},
    {ko:"삶", vi:"cuộc sống", emo:"🌱", pr:"[삼]"},
    {ko:"넓다", vi:"rộng", emo:"↔️", pr:"[널따]"},
    {ko:"싫다", vi:"ghét", emo:"👎", pr:"[실타]"},
    {ko:"없다", vi:"không có", emo:"❌", pr:"[업따]"}
  ]
},
{
  id: "b2", label: "Buổi 2", title: "Chào hỏi và giới thiệu bản thân", date: "24/12",
  words: [
    {g:"Chào hỏi", ko:"안녕하세요", vi:"xin chào (thân thiện)", emo:"👋"},
    {g:"Chào hỏi", ko:"안녕하십니까", vi:"xin chào (trang trọng)", emo:"🙇"},
    {g:"Chào hỏi", ko:"처음 뵙겠습니다", vi:"lần đầu được gặp bạn", emo:"🤝"},
    {g:"Chào hỏi", ko:"만나서 반갑습니다", vi:"rất vui được gặp bạn", emo:"😊"},
    {g:"Chào hỏi", ko:"안녕히 가세요", vi:"đi cẩn thận (chào người đi)", emo:"🚶"},
    {g:"Chào hỏi", ko:"안녕히 계세요", vi:"ở lại nhé (chào người ở lại)", emo:"🏡"},
    {g:"Chào hỏi", ko:"또 만나요", vi:"hẹn gặp lại", emo:"👋"},
    {g:"Chào hỏi", ko:"또 봅시다", vi:"lần sau gặp nhé", emo:"🔁"},
    {g:"Chào hỏi", ko:"죄송합니다", vi:"xin lỗi (rất lịch sự)", emo:"🙇"},
    {g:"Chào hỏi", ko:"미안합니다", vi:"xin lỗi (lịch sự)", emo:"🙏"},
    {g:"Chào hỏi", ko:"죄송해요", vi:"xin lỗi (mềm hơn)", emo:"😔"},
    {g:"Chào hỏi", ko:"미안해요", vi:"xin lỗi (thân mật hơn)", emo:"🥲"},
    {g:"Giới thiệu", ko:"제", vi:"của tôi", emo:"👤"},
    {g:"Giới thiệu", ko:"이름", vi:"tên", emo:"🏷️"},
    {g:"Giới thiệu", ko:"저", vi:"tôi", emo:"🙋"},
    {g:"Giới thiệu", ko:"사람", vi:"người", emo:"🧍"},
    {g:"Giới thiệu", ko:"제 이름은 ___입니다", say:"제 이름은 퐁입니다", vi:"tên tôi là ___", emo:"📛"},
    {g:"Giới thiệu", ko:"저는 ___입니다", say:"저는 학생입니다", vi:"tôi là ___", emo:"🗣️"},
    {g:"Đất nước", ko:"한국", vi:"Hàn Quốc", emo:"🇰🇷"},
    {g:"Đất nước", ko:"미국", vi:"Mỹ", emo:"🇺🇸"},
    {g:"Đất nước", ko:"태국", vi:"Thái Lan", emo:"🇹🇭"},
    {g:"Đất nước", ko:"일본", vi:"Nhật Bản", emo:"🇯🇵"},
    {g:"Đất nước", ko:"중국", vi:"Trung Quốc", emo:"🇨🇳"},
    {g:"Đất nước", ko:"영국", vi:"Anh", emo:"🇬🇧"},
    {g:"Đất nước", ko:"호주", vi:"Úc", emo:"🇦🇺"},
    {g:"Đất nước", ko:"독일", vi:"Đức", emo:"🇩🇪"},
    {g:"Đất nước", ko:"베트남", vi:"Việt Nam", emo:"🇻🇳"},
    {g:"Tiếng", ko:"한국어", vi:"tiếng Hàn", emo:"🇰🇷"},
    {g:"Tiếng", ko:"태국어", vi:"tiếng Thái", emo:"🇹🇭"},
    {g:"Tiếng", ko:"중국어", vi:"tiếng Trung", emo:"🇨🇳"},
    {g:"Tiếng", ko:"영어", vi:"tiếng Anh", emo:"🇬🇧"},
    {g:"Tiếng", ko:"일본어", vi:"tiếng Nhật", emo:"🇯🇵"},
    {g:"Tiếng", ko:"독일어", vi:"tiếng Đức", emo:"🇩🇪"},
    {g:"Người", ko:"한국 사람", vi:"người Hàn", emo:"🇰🇷"},
    {g:"Người", ko:"미국 사람", vi:"người Mỹ", emo:"🇺🇸"},
    {g:"Người", ko:"중국 사람", vi:"người Trung Quốc", emo:"🇨🇳"},
    {g:"Người", ko:"호주 사람", vi:"người Úc", emo:"🇦🇺"},
    {g:"Người", ko:"독일 사람", vi:"người Đức", emo:"🇩🇪"},
    {g:"Người", ko:"일본 사람", vi:"người Nhật", emo:"🇯🇵"},
    {g:"Người", ko:"영국 사람", vi:"người Anh", emo:"🇬🇧"},
    {g:"Nghề nghiệp", ko:"학생", vi:"học sinh", emo:"🎒"},
    {g:"Nghề nghiệp", ko:"선생님", vi:"giáo viên", emo:"👩‍🏫"},
    {g:"Nghề nghiệp", ko:"주부", vi:"nội trợ", emo:"🏠"},
    {g:"Nghề nghiệp", ko:"회사원", vi:"nhân viên văn phòng", emo:"💼"},
    {g:"Nghề nghiệp", ko:"의사", vi:"bác sĩ", emo:"🩺"},
    {g:"Nghề nghiệp", ko:"공무원", vi:"công chức", emo:"🏛️"}
  ]
},
{
  id: "b4", label: "Buổi 4", title: "자기소개: Bạn là ai, người nước nào?", date: "26/12",
  words: [
    {g:"Hỏi và giới thiệu", ko:"나라", vi:"đất nước", emo:"🌏"},
    {g:"Hỏi và giới thiệu", ko:"국적", vi:"quốc tịch", emo:"🛂", pr:"[국쩍]"},
    {g:"Hỏi và giới thiệu", ko:"어느", vi:"nào", emo:"❓"},
    {g:"Hỏi và giới thiệu", ko:"누구", vi:"ai", emo:"🤔"},
    {g:"Hỏi và giới thiệu", ko:"어느 나라 사람입니까", vi:"bạn là người nước nào?", emo:"🌍"},
    {g:"Hỏi và giới thiệu", ko:"누구입니까", vi:"ai vậy?", emo:"🙋"},
    {g:"Đất nước", ko:"프랑스", vi:"Pháp", emo:"🇫🇷"},
    {g:"Đất nước", ko:"러시아", vi:"Nga", emo:"🇷🇺"},
    {g:"Đất nước", ko:"인도", vi:"Ấn Độ", emo:"🇮🇳"},
    {g:"Đất nước", ko:"인도네시아", vi:"Indonesia", emo:"🇮🇩"},
    {g:"Đất nước", ko:"말레이시아", vi:"Malaysia", emo:"🇲🇾"},
    {g:"Đất nước", ko:"필리핀", vi:"Philippines", emo:"🇵🇭"},
    {g:"Đất nước", ko:"몽골", vi:"Mông Cổ", emo:"🇲🇳"},
    {g:"Đất nước", ko:"네팔", vi:"Nepal", emo:"🇳🇵"},
    {g:"Đất nước", ko:"캄보디아", vi:"Campuchia", emo:"🇰🇭"},
    {g:"Đất nước", ko:"미얀마", vi:"Myanmar", emo:"🇲🇲"},
    {g:"Đất nước", ko:"라오스", vi:"Lào", emo:"🇱🇦"},
    {g:"Nghề nghiệp", ko:"은행원", vi:"nhân viên ngân hàng", emo:"🏦"},
    {g:"Nghề nghiệp", ko:"약사", vi:"dược sĩ", emo:"💊", pr:"[약싸]"},
    {g:"Nghề nghiệp", ko:"운전기사", vi:"lái xe", emo:"🚕"},
    {g:"Nghề nghiệp", ko:"관광 가이드", vi:"hướng dẫn viên du lịch", emo:"🚩"},
    {g:"Chào hỏi", ko:"감사합니다", vi:"cảm ơn (trang trọng)", emo:"🙇", pr:"[감사함니다]"},
    {g:"Chào hỏi", ko:"고맙습니다", vi:"cảm ơn (gần gũi hơn)", emo:"💐", pr:"[고맙씀니다]"},
    {g:"Chào hỏi", ko:"다시 봅시다", vi:"hẹn gặp lại", emo:"🔁", pr:"[다시 봅씨다]"}
  ]
}
];
