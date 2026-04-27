// Canonical key set + fallback values. Page templates ALWAYS read
// from `mergedContent = { ...defaults, ...dbValues }` — so missing
// DB rows never break a render (Phase 03 success criterion).
//
// Lists/objects use JSON; multi-line strings use \n which the
// `nl2br` filter (Phase 03) renders into <br>. Headlines that need
// inline emphasis use a tiny allowlist via sanitize-html on WRITE
// path — DB stores already-clean HTML.

export type ContentDefaults = typeof contentDefaults;
export type ContentKey = keyof ContentDefaults;

export const contentDefaults = {
  // SEO
  'seo.title': 'Vibe Coding for Digital Marketing — Khoá 1 · Khai Giảng 2026',
  'seo.description':
    'Khoá học nâng marketer từ Level 1 (chat-and-paste) lên Level 2-3 — đủ để tự build tool thực thi marketing.',

  // Navbar
  'navbar.brand': 'VibeCoding',
  'navbar.brand_sub': '/ for Digital Marketing',
  'navbar.links': [
    { label: 'Thực trạng', href: '#attention' },
    { label: 'Phá băng', href: '#mindset' },
    { label: '5 Cấp độ', href: '#levels' },
    { label: '3 Tầng', href: '#layers' },
    { label: 'Skill Set', href: '#skill' },
    { label: 'Lộ trình', href: '#desire' },
    { label: 'Học phí', href: '#action' },
  ] as Array<{ label: string; href: string }>,
  'navbar.cta_label': 'Đăng Ký',
  'navbar.cta_href': '#action',

  // Hero
  'hero.eyebrow':
    'Mảnh ghép tiếp theo cho học viên đã học marketing với thầy Hoà',
  'hero.headline': 'Bạn Đã Có Kiến Thức Marketing.',
  'hero.headline_accent': 'Giờ Học Cách Tự Build Tool Thực Thi.',
  'hero.subhead':
    'Khoá <strong>Vibe Coding for Digital Marketing</strong> — không dạy kiến thức marketing (thầy Hoà đã làm tốt rồi). Khoá này nâng bạn từ Level 1 (chat-and-paste) lên Level 2-3 (Intent-Driven + Collaborative Engineer) — đủ để thoát khỏi tool tà đạo và tự build tool thực thi marketing.',
  'hero.cta_primary': 'Đăng Ký Khoá 1',
  'hero.cta_secondary': 'Xem 5 Cấp Độ Vibe Coding',
  'hero.badges': [
    { icon: 'fa-shield-halved', label: '100% White-hat' },
    { icon: 'fa-brands fa-google', label: 'Google AI Stack (free)' },
    { icon: 'fa-rotate-left', label: 'Hoàn 100% sau 1 tuần' },
    { icon: 'fa-gift', label: 'Bonus 3 tháng CLM' },
  ] as Array<{ icon: string; label: string }>,

  // Attention section
  'attention.eyebrow_icon': 'fa-rotate-left',
  'attention.eyebrow': 'Sự Thật Đau Lòng',
  'attention.headline': 'Có Kiến Thức Marketing Rồi',
  'attention.headline_accent': 'Vẫn Mắc Kẹt',
  'attention.subhead':
    'Vì bạn chưa có cây cầu nối giữa "biết phải làm gì" và "tự thực thi nó". Cây cầu đó là <strong class="text-white">vibe coding</strong>.',
  // color: 'danger' | 'orange' — maps to icon + bg color in template
  'attention.cycle_steps': [
    { icon: 'fa-credit-card', label: 'Mua tool lậu', color: 'danger' },
    { icon: 'fa-bolt', label: 'Spam đồng loạt', color: 'orange' },
    { icon: 'fa-ban', label: 'Bay nick / Tool chết', color: 'danger' },
  ] as Array<{ icon: string; label: string; color: 'danger' | 'orange' }>,
  'attention.cycle_note': 'Lặp lại 1-3 tháng/lần · 3-15tr mất theo',
  'attention.footer_line':
    'Bạn không thiếu <span class="gradient-text-danger">kiến thức marketing</span>.<br />Bạn thiếu <span class="gradient-text">khả năng dùng AI ở cấp cao hơn</span> để thực thi.',

  // Mindset (Phá Băng) section — break ice on what vibe coding really is
  'mindset.eyebrow_icon': 'fa-snowflake',
  'mindset.eyebrow': 'Phá Băng — Bắt Đầu Bằng Hiểu Đúng',
  'mindset.headline': 'Vibe Coding Không Phải Là Tool.',
  'mindset.headline_accent': 'Là Mindset Marketer Dùng AI Đúng Cách.',
  'mindset.subhead':
    'Trước khi học bất kỳ tool nào, bạn cần phá vỡ <strong class="text-white">5 hiểu lầm phổ biến</strong> về vibe coding. Vì nếu hiểu sai, bạn học bao nhiêu tool cũng vẫn loanh quanh ở Level 1.',
  'mindset.misconceptions_eyebrow': 'Hiểu Sai',
  'mindset.misconceptions_title': '5 Lầm Tưởng Khiến Bạn Mãi Kẹt',
  'mindset.misconceptions': [
    {
      title: '"Vibe coding = phải học code"',
      description: 'Không cần biết Python/JS. Bạn ra lệnh bằng tiếng Việt — AI lo phần code.',
    },
    {
      title: '"Cứ gõ ChatGPT prompt thật dài là xong"',
      description: 'Đó vẫn là Level 1. Prompt dài ≠ ngữ cảnh đúng.',
    },
    {
      title: '"Vibe coding = một loại tool/IDE mới"',
      description: 'Tool chỉ là phương tiện. Mindset mới là cốt lõi — đổi tool không đổi tư duy thì vẫn kẹt.',
    },
    {
      title: '"Cái này chỉ dành cho dev"',
      description: 'Marketer là target user lý tưởng — vì bạn có ý đồ kinh doanh rõ ràng nhất.',
    },
    {
      title: '"Học xong sẽ thay thế kỹ năng marketing"',
      description: 'Ngược lại — vibe coding nhân hiệu năng marketing của bạn lên 10x, không thay thế.',
    },
  ] as Array<{ title: string; description: string }>,
  'mindset.truths_eyebrow': 'Hiểu Đúng',
  'mindset.truths_title': 'Vibe Coding Thật Sự Là...',
  'mindset.truths': [
    {
      title: 'Tư duy <em>ra lệnh AI</em> dựa trên Ý Định (Intent)',
      description: 'Bạn không "hỏi" — bạn định nghĩa kết quả mình muốn AI tạo ra.',
    },
    {
      title: 'Kỹ năng chuyển từ "hỏi đáp" → "ngữ cảnh + tiêu chuẩn"',
      description: 'AI giỏi đến đâu phụ thuộc vào ngữ cảnh bạn nạp vào nó.',
    },
    {
      title: 'Năng lực đóng gói know-how thành <em>skill tái sử dụng</em>',
      description: 'Mỗi skill = 1 "nhân viên AI" làm việc cho bạn 24/7, không quên, không nghỉ.',
    },
    {
      title: 'Ngôn ngữ điều khiển AI để thực thi marketing nhanh 10x',
      description: 'Cào đối thủ, viết caption, dựng video, cá nhân hoá email — bằng AI có chủ đích.',
    },
    {
      title: 'Là <strong class="text-neon">MINDSET</strong> — không phải tool',
      description: 'Tool đổi mỗi tháng. Mindset đúng dùng được mãi.',
    },
  ] as Array<{ title: string; description: string }>,
  'mindset.pillars_eyebrow_icon': 'fa-brain',
  'mindset.pillars_eyebrow': 'Tư Duy Cốt Lõi',
  'mindset.pillars_headline': '4 Trụ Cột Tư Duy Khi Marketer Dùng AI',
  'mindset.pillars_subhead':
    'Không nắm 4 trụ cột này → tool nào cũng thành tool tà đạo. Nắm được → bất kỳ AI nào cũng thành đối tác.',
  'mindset.pillars': [
    {
      n: 1,
      color: 'warning',
      icon: 'fa-bullseye',
      title: 'Intent over Question',
      tagline: 'Ra lệnh ý định, không hỏi đáp.',
      example_bad: '"Cho tôi caption hay"',
      example_good: '"Caption beauty niche, nữ 25-35, công thức 3-2-1"',
      note: '',
    },
    {
      n: 2,
      color: 'accent',
      icon: 'fa-layer-group',
      title: 'Context is King',
      tagline: 'Ngữ cảnh quyết định chất lượng.',
      example_bad: '',
      example_good: '',
      note: 'Brand voice + Audience + Mục tiêu + Ràng buộc → Output đúng. Thiếu 1 → AI đoán mò.',
    },
    {
      n: 3,
      color: 'neon',
      icon: 'fa-arrows-rotate',
      title: 'Iterate, Don\'t Beg',
      tagline: 'Lặp - tinh chỉnh, không "đi xin".',
      example_bad: 'Output dở → "thử lại đi"',
      example_good: '"Bỏ câu 2, thêm CTA cuối, ngắn 30%"',
      note: '',
    },
    {
      n: 4,
      color: 'pink',
      icon: 'fa-box-archive',
      title: 'Asset, Not Output',
      tagline: 'Đóng gói thành tài sản, không xài rồi quên.',
      example_bad: '',
      example_good: '',
      note: 'Lần này làm tốt → đóng gói thành <strong class="text-pink-400">Skill</strong> → dùng lại mãi (chìa khoá lên Level 3).',
    },
  ] as Array<{
    n: number;
    color: 'warning' | 'accent' | 'neon' | 'pink';
    icon: string;
    title: string;
    tagline: string;
    example_bad: string;
    example_good: string;
    note: string;
  }>,
  'mindset.bottom_quote':
    'Tool chỉ là phần nổi của tảng băng. <span class="gradient-text">80% kết quả đến từ Mindset đúng.</span>',
  'mindset.bottom_note':
    'Khoá này phá băng <strong class="text-white">tầng đáy (Mindset)</strong> trước, rồi mới nâng dần qua Skill Set → Tool Set. Vì sai mindset, học tool nào cũng vô ích.',

  // Levels section
  'levels.eyebrow_icon': 'fa-stairs',
  'levels.eyebrow': 'Định Vị Bản Thân',
  'levels.headline': '5 Cấp Độ Dùng AI —',
  'levels.headline_accent': 'Bạn Sẽ Tiến Hoá Đến Đâu?',
  'levels.subhead':
    'Hầu hết marketer đang ở Level 1: chat ChatGPT, copy-paste kết quả. Khoá học này nâng bạn lên Level 2-3. Level 4-5 là Target Zone — đích đến của tuyến lớp Low Coder.',
  // pill_color: 'slate' | 'yellow' | 'green' | 'purple' | 'pink'
  'levels.items': [
    {
      n: 1,
      subtitle: 'Builder',
      title: 'Trợ Lý Cơ Bản (Coding Assistant)',
      description:
        'AI hoạt động như công cụ autocomplete · Workflow: Copy-paste prompt · Con người tự lắp ráp logic.',
      pill_label: 'Đa số marketer hiện tại',
      pill_icon: 'fa-circle',
      pill_color: 'slate',
    },
    {
      n: 2,
      subtitle: 'Builder',
      title: 'Đối Tác Theo Ý Định (Intent-Driven Partner)',
      description:
        'Mô tả ý định (Intent) · AI sinh file/block code · Người dùng tự hiểu code, tự kết nối và tự debug.',
      pill_label: 'Sau buổi 6 của khoá',
      pill_icon: 'fa-arrow-up',
      pill_color: 'yellow',
    },
    {
      n: 3,
      subtitle: 'Reviewer',
      title: 'Kỹ Sư Cộng Tác (Collaborative Engineer)',
      description:
        'AI nhận thức toàn bộ ngữ cảnh dự án (Project Map) · Workflow: yêu cầu AI sửa lỗi xuyên nhiều file cùng lúc.',
      pill_label: 'Đích đến Khoá 1',
      pill_icon: 'fa-flag',
      pill_color: 'green',
    },
    {
      n: 4,
      subtitle: 'Reviewer / Coordinator',
      title: 'Đặc Vụ Bán Tự Trị (Semi-Autonomous Agent)',
      description:
        'Nhóm chuyên gia AI tự lập kế hoạch, phân task, code, test · Con người chuyển sang vai trò kiểm duyệt và điều phối.',
      pill_label: 'Sau Low Coder 1-2',
      pill_icon: 'fa-bullseye',
      pill_color: 'purple',
    },
    {
      n: 5,
      subtitle: 'Architect / Observer',
      title: 'Tự Trị Hoàn Toàn (Fully Autonomous)',
      description:
        'Hệ thống end-to-end · Từ Idea đến Deploy · AI tự thiết kế kiến trúc, lập trình, kiểm thử và bảo mật.',
      pill_label: 'Target Zone · Low Coder 3',
      pill_icon: 'fa-crown',
      pill_color: 'pink',
    },
  ] as Array<{
    n: number;
    subtitle: string;
    title: string;
    description: string;
    pill_label: string;
    pill_icon: string;
    pill_color: 'slate' | 'yellow' | 'green' | 'purple' | 'pink';
  }>,
  'levels.summary_start_label': 'XUẤT PHÁT',
  'levels.summary_start_value': 'Level 1',
  'levels.summary_start_note': 'Chat ChatGPT · copy-paste · loay hoay',
  'levels.summary_after_label': 'SAU 12 BUỔI',
  'levels.summary_after_value': 'Level 2-3',
  'levels.summary_after_note': 'Intent-Driven · Collaborative Engineer',
  'levels.summary_future_label': 'TƯƠNG LAI',
  'levels.summary_future_value': 'Level 4-5',
  'levels.summary_future_note': 'Target Zone · Low Coder 2-3',

  // Layers section
  'layers.eyebrow_icon': 'fa-layer-group',
  'layers.eyebrow': 'Kiến Trúc Khoá Học',
  'layers.headline': '3 Tầng Tiến Hoá:',
  'layers.headline_accent': 'Mindset → Skill Set → Tool Set',
  'layers.subhead':
    'Các khoá khác chỉ dạy <strong class="text-warning">Tool Set</strong> (liệt kê tool/repo). Khoá này dạy đủ 3 tầng — vì thiếu tầng nào, hệ thống của bạn cũng sập.',
  // icon_color: 'warning' | 'neon' | 'accent'
  'layers.cards': [
    {
      icon: 'fa-brain',
      icon_color: 'warning',
      eyebrow: 'Tầng 1 · Buổi 1-3',
      title: 'Mindset',
      description:
        'Phá tư duy "hỏi-đáp" với AI · Hiểu 5 cấp độ · Ngữ pháp Vibe Prompting để leo từ Level 1 → Level 2.',
      featured: false,
      featured_badge: '',
      bullets: [
        'Định vị bản thân ở Level nào',
        'Vibe Prompting căn bản → nâng cao',
        'Setup Google AI Studio + Gemini + Antigravity',
      ],
    },
    {
      icon: 'fa-toolbox',
      icon_color: 'neon',
      eyebrow: 'Tầng 2 · Buổi 4-6',
      title: 'Skill Set',
      description:
        'Biến <strong class="text-white">kiến thức marketing trong đầu</strong> thành <strong class="text-white">bộ skill AI có thể gọi đi gọi lại</strong>. Đây là tầng khoá AI bình thường bỏ qua.',
      featured: true,
      featured_badge: 'Khác biệt cốt lõi',
      bullets: [
        'Khái niệm Skill / Agent Skill / MCP',
        'Build skill set marketing cá nhân',
        'Tham khảo ClaudeKit Marketing chuẩn',
      ],
    },
    {
      icon: 'fa-brands fa-github',
      icon_color: 'accent',
      eyebrow: 'Tầng 3 · Buổi 7-9',
      title: 'Tool Set',
      description:
        'Năng lực khai thác bất kỳ repo open source nào · Phương pháp 5 bước biến repo lạ thành tool riêng.',
      featured: false,
      featured_badge: '',
      bullets: [
        'Phương pháp 5 bước khai thác repo',
        '5 repo case study tiêu biểu',
        'Catalog 39 repo bonus tự đào sâu',
      ],
    },
  ] as Array<{
    icon: string;
    icon_color: 'warning' | 'neon' | 'accent';
    eyebrow: string;
    title: string;
    description: string;
    featured: boolean;
    featured_badge: string;
    bullets: string[];
  }>,
  'layers.ship_eyebrow': 'Phase cuối · Buổi 10-12',
  'layers.ship_title': 'Build & Ship',
  'layers.ship_description':
    'Ghép Mindset + Skill Set + Tool Set → vibe code 1 chương trình vừa phải bằng Antigravity + landing page bán hàng tự chủ. Demo so sánh Claude Code để thấy "đỉnh núi tiếp theo".',
  'layers.ship_outcome_label': 'Kết quả tốt nghiệp',
  'layers.ship_outcome_value': 'Level 2-3',

  // Skill section
  'skill.eyebrow_icon': 'fa-bolt-lightning',
  'skill.eyebrow': 'Tầng Khác Biệt Của Khoá',
  'skill.headline': 'Biến Kiến Thức Marketing Của Bạn',
  'skill.headline_accent': 'Thành Bộ "Vũ Khí AI"',
  'skill.subhead':
    'Đa số marketer dùng AI theo kiểu Q&A: gõ câu hỏi → nhận trả lời → quên. Lần sau gõ lại từ đầu. Đây là dùng AI ở Level 1. Khoá này dạy bạn <strong class="text-white">đóng gói know-how thành Skill</strong> — AI nạp vào là chạy đúng cách bạn muốn, mãi mãi.',
  'skill.concept_title': 'Skill là gì? Là <em>"công thức nấu ăn"</em> cho AI.',
  'skill.points': [
    {
      n: 1,
      title: 'Skill cơ bản',
      description:
        'Markdown + ngữ cảnh đóng gói know-how của bạn (VD: <em>"viết hook TikTok cho beauty niche theo công thức 3-2-1"</em>). AI nạp vào là viết đúng kiểu bạn dạy.',
    },
    {
      n: 2,
      title: 'Agent Skill',
      description:
        'Skill có thể <strong class="text-white">tự thực thi hành động</strong> — không chỉ trả lời mà còn cào dữ liệu, gọi API, lưu file, đăng bài (bám sát ToS).',
    },
    {
      n: 3,
      title: 'Skill Set',
      description:
        'Bộ sưu tập skill cá nhân — sau 12 buổi bạn có <strong class="text-white">5-10 skill marketing riêng</strong>, dùng đi dùng lại, mỗi tháng càng giàu hơn.',
    },
  ] as Array<{ n: number; title: string; description: string }>,
  'skill.examples_label': '// VÍ DỤ SKILL SET CỦA 1 MARKETER',
  'skill.examples': [
    {
      icon: 'fa-fire',
      icon_color: 'text-orange-400',
      name: '@viral-hook-writer',
      description: 'Sinh hook TikTok theo công thức 3-2-1',
    },
    {
      icon: 'fa-magnifying-glass-chart',
      icon_color: 'text-blue-400',
      name: '@competitor-analyzer',
      description: 'Cào & phân tích USP đối thủ',
    },
    {
      icon: 'fa-pen-fancy',
      icon_color: 'text-purple-400',
      name: '@brand-tone-writer',
      description: 'Viết caption đúng giọng brand X',
    },
    {
      icon: 'fa-envelope',
      icon_color: 'text-green-400',
      name: '@cold-email-personalizer',
      description: 'Cá nhân hoá email outreach 100 lead',
    },
    {
      icon: 'fa-chart-line',
      icon_color: 'text-pink-400',
      name: '@weekly-report-builder',
      description: 'Tự sinh báo cáo tuần cho client',
    },
  ] as Array<{
    icon: string;
    icon_color: string;
    name: string;
    description: string;
  }>,
  'skill.examples_footer': '+ N skill khác bạn tự build trong khoá...',
  'skill.claudekit_eyebrow': 'Skill Chuẩn Của Expert',
  'skill.claudekit_title': 'ClaudeKit Marketing — Tham Khảo Để Học Cách Build',
  'skill.claudekit_description':
    'Nếu skill cá nhân là "công thức nhà bạn nấu", thì <strong class="text-white">ClaudeKit Marketing</strong> tại <a href="https://claudekit.cc" target="_blank" class="text-purple-400 underline">claudekit.cc</a> là "công thức của chuyên gia bán cho bạn". Học viên nhận <strong class="text-white">mã giảm giá riêng</strong> để mua tham khảo.',
  'skill.claudekit_bullets': [
    '<strong class="text-white">Buổi 6</strong> bóc tách 1 vài skill ClaudeKit để học cấu trúc skill chuẩn',
    'Không bắt buộc mua — học viên có thể học cách build skill rồi tự quyết',
    'Mã giảm giá gửi sau khi đăng ký khoá học',
  ] as string[],
  'skill.claudekit_cta_label': 'Mã giảm giá',
  'skill.claudekit_cta_sub': 'Tự mua tại claudekit.cc',

  // Toolset section
  'toolset.eyebrow_icon': 'fa-toolbox',
  'toolset.eyebrow': 'Tầng 3 · Tool Set',
  'toolset.headline': 'Google Stack',
  'toolset.headline_accent': '5 Repo Tiêu Biểu',
  'toolset.subhead':
    'Stack học viên dùng trong khoá: <strong class="gradient-text-google">Google AI Studio + Gemini + Stitch + Antigravity</strong> (free tier đủ học hết khoá). Lớp Low Coder 1 sẽ chuyển sang Claude Code.',
  'toolset.google_stack': [
    { icon: 'fa-flask', title: 'Google AI Studio', description: 'Sandbox prompt + test model' },
    { icon: 'fa-gem', title: 'Google Gemini', description: 'Bộ não viết code' },
    { icon: 'fa-palette', title: 'Google Stitch', description: 'UI design AI' },
    { icon: 'fa-rocket', title: 'Antigravity', description: 'IDE agentic của Google' },
  ] as Array<{ icon: string; title: string; description: string }>,
  'toolset.method_label': 'Phương Pháp 5 Bước · Áp Dụng Cho Bất Kỳ Repo Nào',
  'toolset.method_steps': [
    { n: 1, label: 'Tìm', highlight: false },
    { n: 2, label: 'Đọc', highlight: false },
    { n: 3, label: 'Setup', highlight: false },
    { n: 4, label: 'Vibe Code', highlight: true },
    { n: 5, label: 'Tích hợp', highlight: false },
  ] as Array<{ n: number; label: string; highlight: boolean }>,
  // pill_color: 'blue' | 'purple'
  'toolset.repos': [
    {
      title: 'Crawl4AI',
      n: 1,
      meta: '~58k ⭐ · Apache 2.0',
      description: 'Cào website thành markdown → feed AI sạch sẽ.',
      pill_color: 'blue',
    },
    {
      title: 'ScrapeGraphAI',
      n: 2,
      meta: '~21k ⭐ · MIT',
      description: 'Cào bằng prompt tiếng Việt, không cần XPath.',
      pill_color: 'blue',
    },
    {
      title: 'MoviePy + Whisper',
      n: 3,
      meta: '~14k + ~98k ⭐ · MIT',
      description: 'Edit video + transcribe đa ngôn ngữ batch.',
      pill_color: 'purple',
    },
    {
      title: 'Browser Use',
      n: 4,
      meta: '~65k ⭐ · MIT',
      description: 'AI agent điều khiển browser như con người.',
      pill_color: 'blue',
    },
    {
      title: 'Pillow + rembg',
      n: 5,
      meta: '~12k + ~17k ⭐ · MIT',
      description: 'Batch image processing + remove background.',
      pill_color: 'purple',
    },
  ] as Array<{
    title: string;
    n: number;
    meta: string;
    description: string;
    pill_color: 'blue' | 'purple';
  }>,
  'toolset.repos_extra_label': '+ N repo bạn tự khai thác',
  'toolset.footer_note':
    'Catalog 39 repo open source kèm theo (file HTML interactive) — bonus tự nghiên cứu, không phải nội dung dạy.',

  // CLM section
  'clm.eyebrow_icon': 'fa-utensils',
  'clm.eyebrow': 'Tôi Đang Ăn Chính Món Tôi Nấu',
  'clm.headline': 'CLM',
  'clm.headline_accent': '— Sản Phẩm Vibe Coding Thật',
  'clm.subhead':
    'Giảng viên tự vibe code ra <strong class="text-white">CLM (clm.tonytechlab.com)</strong> — tool auto content đang phục vụ công việc marketing thật mỗi ngày. Học viên được giải phẫu kiến trúc và <strong class="text-white">dùng thử miễn phí 3 tháng</strong>.',
  'clm.demo_url': 'clm.tonytechlab.com',
  'clm.demo_title': 'CLM',
  'clm.demo_subtitle': 'Content Lifecycle Management',
  'clm.demo_cards': [
    { icon: 'fa-magnifying-glass', label: 'Research' },
    { icon: 'fa-pencil', label: 'Sinh content' },
    { icon: 'fa-paper-plane', label: 'Đăng đa kênh' },
  ] as Array<{ icon: string; label: string }>,
  'clm.roles_title': 'CLM trong khoá = 3 vai trò',
  'clm.roles': [
    {
      icon: 'fa-eye',
      title: 'Bằng chứng vibe coding hoạt động thật',
      description: 'Không nghe lý thuyết — bạn nhìn 1 sản phẩm thật, xài thật, bán thật.',
    },
    {
      icon: 'fa-flask',
      title: 'Case study giải phẫu trong lớp',
      description:
        'Buổi 10: bóc tách kiến trúc CLM — từ ý tưởng → vibe prompt → repo nào → ghép ra sao.',
    },
    {
      icon: 'fa-gift',
      title: 'Bonus: 3 tháng dùng CLM miễn phí',
      description:
        'Học viên khoá 1 nhận tài khoản 90 ngày — vừa làm content thật, vừa nhìn thấy "đích đến" của Low Coder 2-3.',
    },
  ] as Array<{ icon: string; title: string; description: string }>,
  'clm.note':
    '<strong class="text-white">Lưu ý:</strong> CLM không phải để bạn "dùng cho xong" — mà để nhìn thấy cái có thể tự build sau khi học hết tuyến Low Coder.',

  // Roadmap section
  'roadmap.eyebrow_icon': 'fa-route',
  'roadmap.eyebrow': 'Lộ Trình 12 Buổi · 4 Phase',
  'roadmap.headline': 'Lộ Trình 12 Buổi',
  'roadmap.headline_gradient': 'Mindset → Skill Set → Tool Set →',
  'roadmap.headline_accent': 'Build & Ship',
  'roadmap.subhead':
    'Mỗi phase 3 buổi · Học đều tay, không nhồi nhét · Buổi nào cũng có thực hành tạo ra output dùng được.',
  // color: 'warning' | 'neon' | 'accent' | 'pink'
  'roadmap.phases': [
    {
      phase_n: 1,
      phase_sub: 'Mindset',
      title: 'Phá Tư Duy & Định Vị',
      sessions_label: 'Buổi 1 → 3',
      color: 'warning',
      featured: false,
      featured_badge: '',
      sessions: [
        {
          title: 'B1. 5 Cấp độ AI · Định vị bản thân · Setup Stack',
          description:
            'Hiểu mình đang ở Level nào · Setup Google AI Studio + Gemini + Antigravity · Tool đầu tiên trong 5 phút.',
        },
        {
          title: 'B2. Vibe Prompting Căn Bản',
          description:
            '10 mẫu prompt template · Phá tư duy "hỏi-đáp" → tư duy "ra lệnh có ngữ cảnh".',
        },
        {
          title: 'B3. Vibe Prompting Nâng Cao',
          description:
            'Multi-turn refinement · Project context · Học cách nâng từ Level 1 lên Level 2.',
        },
      ],
    },
    {
      phase_n: 2,
      phase_sub: 'Skill Set',
      title: 'Build Vũ Khí Marketing',
      sessions_label: 'Buổi 4 → 6',
      color: 'neon',
      featured: true,
      featured_badge: 'Khác biệt cốt lõi',
      sessions: [
        {
          title: 'B4. Khái Niệm Skill / Agent Skill / MCP',
          description:
            'Hiểu thấu skill là gì · Khác biệt skill cơ bản và agent skill · Vì sao đây là chìa khoá Level 3.',
        },
        {
          title: 'B5. Build Skill Set Marketing Cá Nhân',
          description:
            'Đóng gói know-how marketing của bạn thành 3-5 skill đầu tiên · Test & dùng thật trong việc.',
        },
        {
          title: 'B6. ClaudeKit Marketing · Skill Chuyên Nghiệp',
          description:
            'Bóc tách skill chuẩn của expert tại claudekit.cc · Học cấu trúc · Áp dụng vào skill cá nhân.',
        },
      ],
    },
    {
      phase_n: 3,
      phase_sub: 'Tool Set',
      title: 'Khai Thác Repo Như Pro',
      sessions_label: 'Buổi 7 → 9',
      color: 'accent',
      featured: false,
      featured_badge: '',
      sessions: [
        {
          title: 'B7. Phương Pháp 5 Bước · Crawl4AI + ScrapeGraphAI',
          description:
            'Tìm → Đọc → Setup → Vibe Code → Tích hợp · Tool cào đối thủ thực chiến.',
        },
        {
          title: 'B8. Repo Media · MoviePy + Whisper + Pillow',
          description:
            'Batch render reel có sub · Watermark logo · Resize hàng loạt cho campaign.',
        },
        {
          title: 'B9. AI Browser Agent · Browser Use',
          description:
            'Thay thế tool RPA tà đạo · Auto-fill form, đăng bài qua UI an toàn ToS.',
        },
      ],
    },
    {
      phase_n: 4,
      phase_sub: 'Build & Ship',
      title: 'Ghép Tất Cả Thành Sản Phẩm',
      sessions_label: 'Buổi 10 → 12',
      color: 'pink',
      featured: false,
      featured_badge: '',
      sessions: [
        {
          title: 'B10. Giải Phẫu CLM · Vibe Code Chương Trình Vừa Phải',
          description:
            'Mổ xẻ CLM của giảng viên · Dựng skeleton chương trình cá nhân bằng Antigravity (ghép skill set + tool set buổi trước).',
        },
        {
          title: 'B11. Hoàn Thiện Chương Trình + Landing Page Bán Hàng',
          description:
            'Polish chương trình của bạn · Vibe code 1 trang LP AIDA hosted Vercel · Form thu lead → email/Sheet.',
        },
        {
          title: 'B12. Demo Day + Demo Claude Code · Định Hướng',
          description:
            'Trình bày sản phẩm · So sánh nhẹ Antigravity vs Claude Code · Mở cửa Low Coder 1, 2, 3.',
        },
      ],
    },
  ] as Array<{
    phase_n: number;
    phase_sub: string;
    title: string;
    sessions_label: string;
    color: 'warning' | 'neon' | 'accent' | 'pink';
    featured: boolean;
    featured_badge: string;
    sessions: Array<{ title: string; description: string }>;
  }>,
  'roadmap.outcomes': [
    { value: '5+', label: 'Skill marketing cá nhân (tài sản AI)' },
    { value: '3+', label: 'Tool từ repo open source' },
    { value: '1', label: 'Chương trình vừa phải + Landing Page' },
    { value: 'L2-3', label: 'Cấp độ AI tốt nghiệp' },
  ] as Array<{ value: string; label: string }>,
  'roadmap.honest_note':
    '<strong class="text-white">Cam kết trung thực:</strong> Sau 12 buổi, bạn ở Level 2-3 — đủ để tự build công cụ marketing cá nhân, không phụ thuộc tool tà đạo. <strong class="text-white">Bạn KHÔNG có 1 SaaS thương mại bán được</strong> — đó là Level 4-5, thuộc phạm vi Vibe Coding For Low Coder 2-3.',
  'roadmap.sessions': [] as Array<{
    n: number;
    title: string;
    deliverable: string;
    layer: string;
  }>,

  // Instructor section
  'instructor.eyebrow_icon': 'fa-user-tie',
  'instructor.eyebrow': 'Đội Ngũ',
  'instructor.headline': 'Người Hướng Dẫn',
  'instructor.name': '',
  'instructor.bio': '',
  'instructor.avatar': '',
  'instructor.cards': [
    {
      eyebrow_color: 'neon',
      eyebrow: 'Giảng Viên Chính',
      name: 'Vibe Coder · Marketer · Học trò thầy Hoà',
      icon: 'fa-terminal',
      icon_color: 'neon',
      card_border: '',
      bullets: [
        '<strong class="text-white">2 khoá Vibe Coding</strong> đã giảng thành công cho cộng đồng low-coder.',
        '<strong class="text-white">Đang hành nghề Digital Marketing</strong> · <strong class="text-purple-300">Học trò chính thức của thầy Hoà</strong> — hiểu chính xác framework thầy đang dạy.',
        'Tự vibe code ra <strong class="text-pink-300">CLM (clm.tonytechlab.com)</strong> — sản phẩm thật đang bán.',
      ],
      note: '<strong class="text-warning">Trung thực:</strong> Đây là lần đầu giảng cho marketer chuyên ngành — vì vậy có chính sách <strong class="text-white">hoàn 100% sau 1 tuần</strong>.',
      note_icon: 'fa-circle-info',
      note_icon_color: 'text-warning',
    },
    {
      eyebrow_color: 'purple',
      eyebrow: 'Bảo Trợ & Đặt Hàng Nội Dung',
      name: 'Thầy Hoà',
      icon: 'fa-user-graduate',
      icon_color: 'purple',
      card_border: 'border border-purple-500/30',
      bullets: [
        '<strong class="text-white">Chuyên gia Digital Marketing</strong> — chính là người <strong class="text-white">đặt hàng</strong> giảng viên thiết kế khoá này.',
        'Khoá học là <strong class="text-white">mảnh ghép tự nhiên</strong> sau lớp marketing của thầy Hoà.',
        'Cam kết nội dung sát thực tế <strong class="text-white">cho marketer Việt</strong>, không bê tài liệu nước ngoài.',
      ],
      note: '',
      note_icon: '',
      note_icon_color: '',
    },
  ] as Array<{
    eyebrow_color: string;
    eyebrow: string;
    name: string;
    icon: string;
    icon_color: string;
    card_border: string;
    bullets: string[];
    note: string;
    note_icon: string;
    note_icon_color: string;
  }>,
  'instructor.combo_note':
    '<strong class="text-white">Tại sao combo này hợp lý:</strong> Thầy Hoà dạy bạn <em>biết phải làm gì</em> · Học trò thầy dạy bạn <em>tự build skill set + tool set thực thi điều đó</em>.',

  // Final CTA section
  'final_cta.headline': 'Lên Level 3 — Hay Mãi Mắc Kẹt Ở Level 1?',
  'final_cta.subhead':
    'Tháng sau, khi bạn lại phải mua tool mới — học viên khoá này đã có 5 skill marketing riêng và 3 tool tự build.',
  'final_cta.cta_label': 'Tôi Chọn Tiến Hoá',
  'final_cta.cta_href': '#action',
  'final_cta.footer_note': 'Hoàn 100% sau 1 tuần · Không rủi ro',

  // Pricing & schedule
  'pricing.eyebrow': 'Học Phí & Khai Giảng',
  'pricing.headline': 'Đầu Tư 1 Lần — Năng Lực Cả Đời',
  'pricing.start_date': '2026-02-15',
  'pricing.deadline': '2026-02-10',
  // Edit price / savings / includes per tier from /admin/content.
  // `style` is one of: default | accent | highlight | purple — drives
  // card border + CTA button color (see action.njk).
  // `badge` is optional ribbon text (e.g. "Khuyến nghị").
  'pricing.tiers': [
    {
      name: 'Solo',
      eyebrow: 'Cá nhân',
      description: '1 chỗ học · Marketer tự do',
      price: '8.9tr',
      savings: 'Gốc 15tr',
      savings_strike: true,
      includes: [
        '12 buổi Zoom',
        '3 tháng CLM miễn phí',
        'Mã giảm ClaudeKit',
        'Tài liệu vĩnh viễn',
      ],
      cta_label: 'Chọn gói',
      style: 'default',
      badge: null,
    },
    {
      name: 'Pair Coder',
      eyebrow: 'Cặp đôi',
      description: '2 chỗ · Cùng partner / đồng nghiệp',
      price: '14.9tr',
      savings: 'Tiết kiệm 2.9tr',
      savings_strike: false,
      includes: [
        'Mọi quyền lợi Solo · ×2',
        'Project pair work mỗi buổi',
        '1 buổi 1:1 cho cặp',
      ],
      cta_label: 'Chọn gói',
      style: 'accent',
      badge: null,
    },
    {
      name: 'Power Path',
      eyebrow: 'Lộ trình dài hạn',
      description: 'Foundation + suất ưu tiên Low Coder 1',
      price: '11.9tr',
      savings: 'Khoá lại giá Low Coder 1',
      savings_strike: false,
      includes: [
        'Mọi quyền lợi Solo',
        'Suất ưu tiên Low Coder 1',
        'Giá Low Coder 1 chốt sớm',
        'Mentor 1:1 hàng tháng',
        '6 tháng CLM',
      ],
      cta_label: 'Chọn gói',
      style: 'highlight',
      badge: 'Khuyến nghị',
    },
    {
      name: 'Team Agency',
      eyebrow: 'Doanh nghiệp',
      description: '5 chỗ · Cho team agency / SME',
      price: '34tr',
      savings: 'Tiết kiệm 10.5tr',
      savings_strike: false,
      includes: [
        'Mọi quyền lợi Solo · ×5',
        'Workshop nội bộ team',
        'Tư vấn workflow agency',
        'Hoá đơn VAT',
      ],
      cta_label: 'Liên hệ',
      style: 'purple',
      badge: null,
    },
  ],
  'pricing.subhead': '4 gói combo · Tất cả có chính sách hoàn 100% sau 1 tuần.',

  // CTA / register form labels
  'form.headline': 'Đăng Ký Khoá 1',
  'form.subhead':
    'Để lại thông tin — đội ngũ sẽ liên hệ trong 24h để chốt slot và gửi tài liệu chuẩn bị.',
  'form.field_name': 'Họ và tên',
  'form.field_email': 'Email',
  'form.field_phone': 'Số điện thoại',
  'form.field_message': 'Câu hỏi (tuỳ chọn)',
  'form.submit_label': 'Đăng Ký Ngay',
  'form.success_message': 'Cảm ơn bạn! Đội ngũ sẽ liên hệ trong 24h.',
  'form.error_message':
    'Có lỗi xảy ra. Vui lòng thử lại hoặc liên hệ qua Zalo phía dưới.',

  // FAQ
  'faq.headline': 'Câu Hỏi Thường Gặp',
  'faq.items': [] as Array<{ q: string; a: string }>,

  // Footer
  'footer.tagline': 'Vibe Coding for Digital Marketing',
  'footer.contacts': [] as Array<{ label: string; value: string; href: string }>,
  'footer.copyright': '© 2026 TonyTechLab. All rights reserved.',
} as const;

// Convenience: list of keys that contain HTML and should pass through
// the strict allowlist sanitizer on admin write (Phase 03 + 06).
export const htmlBearingKeys: readonly string[] = [
  'hero.subhead',
  'instructor.bio',
  'pricing.headline',
  // Attention
  'attention.subhead',
  'attention.footer_line',
  // Mindset
  'mindset.subhead',
  'mindset.bottom_quote',
  'mindset.bottom_note',
  // Layers
  'layers.subhead',
  // Skill
  'skill.subhead',
  'skill.concept_title',
  'skill.claudekit_description',
  // Toolset
  'toolset.subhead',
  // CLM
  'clm.subhead',
  'clm.note',
  // Roadmap
  'roadmap.honest_note',
  // Instructor
  'instructor.combo_note',
] as const;
