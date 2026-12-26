// Nơi lưu bài (Supabase, bảng entries_bong). Để trống supabaseUrl/supabaseKey thì trang chỉ lưu trên máy đang dùng.
window.EPS_CONFIG = {
  supabaseUrl: "https://fqpzrmaitthorthgzmtr.supabase.co",
  supabaseKey: "sb_publishable_2gVa3gIyBHuSjBhoJJ_m1g_FT0ZeH5w",
  table: "entries_bong",
  teacherPin: "2027",
  lecture: {
    remote: true,
    table: "bai_giang", bucket: "sach",
    student: "bong@bong.example", teacher: "chi@bong.example",
    books: [
      { id: "eps1", name: "Sách tiếng Hàn EPS", cover: [3, .045, .037, .915, .925] },
      { id: "th1", name: "Sách tiếng Hàn tổng hợp", scan: true }, // scan: sách là ảnh chụp, trang sẽ tự làm nét chữ,
      { id: "bt1", name: "Sách bài tập tiếng Hàn tổng hợp", short: "Sách bài tập", scan: true,
        offset: 1, answersFrom: 142, // số trang in trong sách = trang PDF - 1; đáp án từ trang 142
        lessons: [["Tiếng Hàn và chữ Hangeul", 5], ["Giới thiệu", 13], ["Trường học", 21], ["Sinh hoạt hàng ngày", 31], ["Ngày và thứ", 39], ["Công việc trong ngày", 47], ["Cuối tuần", 57], ["Mua sắm (1)", 67], ["Thức ăn", 75], ["Nhà cửa", 82], ["Gia đình", 90], ["Thời tiết", 100], ["Điện thoại (1)", 109], ["Sinh nhật", 116], ["Sở thích", 123], ["Giao thông (1)", 132]],
        // Đáp án từng bài bắt đầu ở: [trang in, cột 0 trái / 1 phải, vị trí dọc]
        answerStarts: [[142,0,.157],[142,0,.341],[142,1,.553],[143,1,.108],[144,0,.401],[144,1,.558],[145,1,.108],[146,0,.69],[147,0,.108],[147,1,.359],[148,0,.4],[149,0,.108],[149,1,.489],[150,0,.552],[150,1,.508],[151,1,.108]] }
    ]
  }
};
