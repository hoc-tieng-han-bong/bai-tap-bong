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
  title: "Bảng chữ cái",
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
  id: "b1", label: "Buổi 1", title: "Bảng chữ cái", date: "18/12",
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
}
];
