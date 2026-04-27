// Field schemas for the admin /content page. Drives form rendering
// so non-technical users edit text/lists/select without touching JSON.
//
// Keys not present here fall back to "auto" rendering:
//   - string default → text/textarea (textarea if multiline or >120 chars)
//   - array default  → JSON textarea (graceful degrade)
//
// FieldKind:
//   text       → single-line input
//   textarea   → multi-line input
//   html       → multi-line input + sanitized server-side
//   select     → dropdown (options[])
//   boolean    → checkbox
//   list-string → array of strings (one per line in textarea)
//   list-object → array of objects (repeated cards w/ add/remove)

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'html'
  | 'select'
  | 'boolean'
  | 'list-string'
  | 'list-object';

export interface SubField {
  name: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  itemFields?: SubField[]; // for nested list-object (depth 2)
  help?: string;
}

export interface KeySchema {
  label: string;
  help?: string;
  kind: FieldKind;
  options?: string[];
  itemFields?: SubField[];
  itemTitleField?: string; // which subfield to show in collapsed header
}

const ICON_HELP = 'Tên class FontAwesome (vd: fa-fire, fa-envelope)';

export const contentSchema: Record<string, KeySchema> = {
  // ---------- SEO ----------
  'seo.title': { label: 'Tiêu đề Google', kind: 'text' },
  'seo.description': { label: 'Mô tả meta', kind: 'textarea' },

  // ---------- Navbar ----------
  'navbar.brand': { label: 'Tên thương hiệu', kind: 'text' },
  'navbar.brand_sub': { label: 'Phụ đề thương hiệu', kind: 'text' },
  'navbar.cta_label': { label: 'Nút bấm', kind: 'text' },
  'navbar.cta_href': { label: 'Link nút bấm', kind: 'text' },
  'navbar.links': {
    label: 'Menu links',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'label', label: 'Nhãn hiển thị', kind: 'text' },
      { name: 'href', label: 'Link (#section)', kind: 'text' },
    ],
  },

  // ---------- Hero ----------
  'hero.eyebrow': { label: 'Eyebrow (badge nhỏ trên cùng)', kind: 'text' },
  'hero.headline': { label: 'Tiêu đề chính (dòng 1)', kind: 'text' },
  'hero.headline_accent': { label: 'Tiêu đề chính (dòng 2 — màu)', kind: 'text' },
  'hero.subhead': { label: 'Mô tả ngắn (HTML)', kind: 'html' },
  'hero.cta_primary': { label: 'Nút chính', kind: 'text' },
  'hero.cta_secondary': { label: 'Nút phụ', kind: 'text' },
  'hero.badges': {
    label: 'Badge tin cậy (cuối hero)',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'label', label: 'Nội dung', kind: 'text' },
    ],
  },

  // ---------- Attention ----------
  'attention.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'attention.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'attention.headline': { label: 'Tiêu đề (phần đen)', kind: 'text' },
  'attention.headline_accent': { label: 'Tiêu đề (phần đỏ-cam)', kind: 'text' },
  'attention.subhead': { label: 'Mô tả (HTML)', kind: 'html' },
  'attention.cycle_steps': {
    label: 'Các bước vòng lặp',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'label', label: 'Nội dung', kind: 'text' },
      {
        name: 'color',
        label: 'Màu',
        kind: 'select',
        options: ['danger', 'orange'],
      },
    ],
  },
  'attention.cycle_note': { label: 'Ghi chú dưới vòng lặp', kind: 'text' },
  'attention.footer_line': { label: 'Câu chốt cuối section (HTML)', kind: 'html' },

  // ---------- Mindset ----------
  'mindset.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'mindset.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'mindset.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'mindset.headline_accent': { label: 'Tiêu đề (dòng 2 — gradient)', kind: 'text' },
  'mindset.subhead': { label: 'Mô tả (HTML)', kind: 'html' },
  'mindset.misconceptions_eyebrow': { label: 'Eyebrow cột trái', kind: 'text' },
  'mindset.misconceptions_title': { label: 'Tiêu đề cột trái', kind: 'text' },
  'mindset.misconceptions': {
    label: 'Danh sách hiểu lầm',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'title', label: 'Tiêu đề', kind: 'text' },
      { name: 'description', label: 'Giải thích', kind: 'textarea' },
    ],
  },
  'mindset.truths_eyebrow': { label: 'Eyebrow cột phải', kind: 'text' },
  'mindset.truths_title': { label: 'Tiêu đề cột phải', kind: 'text' },
  'mindset.truths': {
    label: 'Danh sách sự thật',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'title', label: 'Tiêu đề (HTML)', kind: 'html' },
      { name: 'description', label: 'Giải thích', kind: 'textarea' },
    ],
  },
  'mindset.pillars_eyebrow': { label: 'Eyebrow trụ cột', kind: 'text' },
  'mindset.pillars_eyebrow_icon': { label: 'Icon eyebrow trụ cột', kind: 'text', help: ICON_HELP },
  'mindset.pillars_headline': { label: 'Tiêu đề khu vực trụ cột', kind: 'text' },
  'mindset.pillars_subhead': { label: 'Mô tả trụ cột', kind: 'textarea' },
  'mindset.pillars': {
    label: '4 Trụ cột tư duy',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'n', label: 'Số thứ tự', kind: 'text' },
      {
        name: 'color',
        label: 'Màu',
        kind: 'select',
        options: ['warning', 'accent', 'neon', 'pink'],
      },
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'title', label: 'Tên trụ cột', kind: 'text' },
      { name: 'tagline', label: 'Tagline ngắn', kind: 'text' },
      { name: 'example_bad', label: 'Ví dụ sai (để trống nếu không có)', kind: 'text' },
      { name: 'example_good', label: 'Ví dụ đúng (để trống nếu không có)', kind: 'text' },
      { name: 'note', label: 'Ghi chú thay thế ví dụ (HTML, để trống nếu dùng ví dụ)', kind: 'html' },
    ],
  },
  'mindset.bottom_quote': { label: 'Câu trích dẫn cuối (HTML)', kind: 'html' },
  'mindset.bottom_note': { label: 'Ghi chú dưới trích dẫn (HTML)', kind: 'html' },

  // ---------- Levels ----------
  'levels.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'levels.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'levels.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'levels.headline_accent': { label: 'Tiêu đề (dòng 2)', kind: 'text' },
  'levels.subhead': { label: 'Mô tả', kind: 'textarea' },
  'levels.items': {
    label: '5 Cấp độ AI',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'n', label: 'Số cấp', kind: 'text' },
      { name: 'subtitle', label: 'Vai trò (Builder/Reviewer...)', kind: 'text' },
      { name: 'title', label: 'Tên cấp', kind: 'text' },
      { name: 'description', label: 'Mô tả', kind: 'textarea' },
      { name: 'pill_label', label: 'Nhãn pill', kind: 'text' },
      { name: 'pill_icon', label: 'Icon pill', kind: 'text', help: ICON_HELP },
      {
        name: 'pill_color',
        label: 'Màu pill',
        kind: 'select',
        options: ['slate', 'yellow', 'green', 'purple', 'pink'],
      },
    ],
  },
  'levels.summary_start_label': { label: 'Cột Trái — Nhãn', kind: 'text' },
  'levels.summary_start_value': { label: 'Cột Trái — Giá trị', kind: 'text' },
  'levels.summary_start_note': { label: 'Cột Trái — Ghi chú', kind: 'text' },
  'levels.summary_after_label': { label: 'Cột Giữa — Nhãn', kind: 'text' },
  'levels.summary_after_value': { label: 'Cột Giữa — Giá trị', kind: 'text' },
  'levels.summary_after_note': { label: 'Cột Giữa — Ghi chú', kind: 'text' },
  'levels.summary_future_label': { label: 'Cột Phải — Nhãn', kind: 'text' },
  'levels.summary_future_value': { label: 'Cột Phải — Giá trị', kind: 'text' },
  'levels.summary_future_note': { label: 'Cột Phải — Ghi chú', kind: 'text' },

  // ---------- Layers ----------
  'layers.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'layers.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'layers.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'layers.headline_accent': { label: 'Tiêu đề (dòng 2)', kind: 'text' },
  'layers.subhead': { label: 'Mô tả (HTML)', kind: 'html' },
  'layers.cards': {
    label: '3 Thẻ tầng',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      {
        name: 'icon_color',
        label: 'Màu',
        kind: 'select',
        options: ['warning', 'neon', 'accent'],
      },
      { name: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { name: 'title', label: 'Tên tầng', kind: 'text' },
      { name: 'description', label: 'Mô tả (HTML)', kind: 'html' },
      { name: 'featured', label: 'Hiển thị badge nổi bật?', kind: 'boolean' },
      { name: 'featured_badge', label: 'Nội dung badge', kind: 'text' },
      { name: 'bullets', label: 'Bullet points (mỗi dòng 1 item)', kind: 'list-string' },
    ],
  },
  'layers.ship_eyebrow': { label: 'Phase cuối — Eyebrow', kind: 'text' },
  'layers.ship_title': { label: 'Phase cuối — Tiêu đề', kind: 'text' },
  'layers.ship_description': { label: 'Phase cuối — Mô tả', kind: 'textarea' },
  'layers.ship_outcome_label': { label: 'Phase cuối — Nhãn kết quả', kind: 'text' },
  'layers.ship_outcome_value': { label: 'Phase cuối — Giá trị kết quả', kind: 'text' },

  // ---------- Skill ----------
  'skill.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'skill.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'skill.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'skill.headline_accent': { label: 'Tiêu đề (dòng 2)', kind: 'text' },
  'skill.subhead': { label: 'Mô tả (HTML)', kind: 'html' },
  'skill.concept_title': { label: 'Tiêu đề "Skill là gì" (HTML)', kind: 'html' },
  'skill.points': {
    label: '3 Điểm khái niệm Skill',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'n', label: 'Số', kind: 'text' },
      { name: 'title', label: 'Tiêu đề', kind: 'text' },
      { name: 'description', label: 'Mô tả (HTML)', kind: 'html' },
    ],
  },
  'skill.examples_label': { label: 'Nhãn ví dụ', kind: 'text' },
  'skill.examples': {
    label: 'Danh sách skill ví dụ',
    kind: 'list-object',
    itemTitleField: 'name',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'icon_color', label: 'Class màu icon (text-orange-400...)', kind: 'text' },
      { name: 'name', label: 'Tên skill', kind: 'text' },
      { name: 'description', label: 'Mô tả ngắn', kind: 'text' },
    ],
  },
  'skill.examples_footer': { label: 'Ghi chú dưới ví dụ', kind: 'text' },
  'skill.claudekit_eyebrow': { label: 'ClaudeKit — Eyebrow', kind: 'text' },
  'skill.claudekit_title': { label: 'ClaudeKit — Tiêu đề', kind: 'text' },
  'skill.claudekit_description': { label: 'ClaudeKit — Mô tả (HTML)', kind: 'html' },
  'skill.claudekit_bullets': {
    label: 'ClaudeKit — Bullet points (mỗi dòng 1 item, hỗ trợ HTML)',
    kind: 'list-string',
  },
  'skill.claudekit_cta_label': { label: 'ClaudeKit — Nhãn CTA', kind: 'text' },
  'skill.claudekit_cta_sub': { label: 'ClaudeKit — Phụ đề CTA', kind: 'text' },

  // ---------- Toolset ----------
  'toolset.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'toolset.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'toolset.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'toolset.headline_accent': { label: 'Tiêu đề (dòng 2)', kind: 'text' },
  'toolset.subhead': { label: 'Mô tả (HTML)', kind: 'html' },
  'toolset.google_stack': {
    label: 'Google Stack (4 ô)',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'title', label: 'Tên tool', kind: 'text' },
      { name: 'description', label: 'Mô tả ngắn', kind: 'text' },
    ],
  },
  'toolset.method_label': { label: 'Nhãn 5 bước', kind: 'text' },
  'toolset.method_steps': {
    label: '5 bước (highlight đúng 1 bước)',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'n', label: 'Số bước', kind: 'text' },
      { name: 'label', label: 'Tên bước', kind: 'text' },
      { name: 'highlight', label: 'Highlight bước này?', kind: 'boolean' },
    ],
  },
  'toolset.repos': {
    label: 'Danh sách repo case study',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'n', label: 'Số thứ tự', kind: 'text' },
      { name: 'title', label: 'Tên repo', kind: 'text' },
      { name: 'meta', label: 'Meta (stars/license)', kind: 'text' },
      { name: 'description', label: 'Mô tả ngắn', kind: 'text' },
      { name: 'pill_color', label: 'Màu pill', kind: 'select', options: ['blue', 'purple'] },
    ],
  },
  'toolset.repos_extra_label': { label: 'Nhãn ô "+ N repo"', kind: 'text' },
  'toolset.footer_note': { label: 'Ghi chú dưới khu repo', kind: 'text' },

  // ---------- CLM ----------
  'clm.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'clm.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'clm.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'clm.headline_accent': { label: 'Tiêu đề (dòng 2)', kind: 'text' },
  'clm.subhead': { label: 'Mô tả (HTML)', kind: 'html' },
  'clm.demo_url': { label: 'URL hiển thị browser bar', kind: 'text' },
  'clm.demo_title': { label: 'Tiêu đề demo card', kind: 'text' },
  'clm.demo_subtitle': { label: 'Phụ đề demo card', kind: 'text' },
  'clm.demo_cards': {
    label: '3 ô tính năng demo',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'label', label: 'Nhãn', kind: 'text' },
    ],
  },
  'clm.roles_title': { label: 'Tiêu đề "3 vai trò"', kind: 'text' },
  'clm.roles': {
    label: '3 Vai trò CLM trong khoá',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'title', label: 'Tiêu đề', kind: 'text' },
      { name: 'description', label: 'Mô tả', kind: 'textarea' },
    ],
  },
  'clm.note': { label: 'Ghi chú cuối CLM (HTML)', kind: 'html' },

  // ---------- Roadmap ----------
  'roadmap.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'roadmap.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'roadmap.headline': { label: 'Tiêu đề (dòng 1)', kind: 'text' },
  'roadmap.headline_gradient': { label: 'Tiêu đề (dòng 2 — gradient)', kind: 'text' },
  'roadmap.headline_accent': { label: 'Tiêu đề (dòng 3 — accent)', kind: 'text' },
  'roadmap.subhead': { label: 'Mô tả', kind: 'textarea' },
  'roadmap.phases': {
    label: '4 Phase × 3 buổi',
    kind: 'list-object',
    itemTitleField: 'title',
    itemFields: [
      { name: 'phase_n', label: 'Số phase', kind: 'text' },
      { name: 'phase_sub', label: 'Tên phase ngắn', kind: 'text' },
      { name: 'title', label: 'Tiêu đề phase', kind: 'text' },
      { name: 'sessions_label', label: 'Nhãn buổi (vd "Buổi 1 → 3")', kind: 'text' },
      {
        name: 'color',
        label: 'Màu',
        kind: 'select',
        options: ['warning', 'neon', 'accent', 'pink'],
      },
      { name: 'featured', label: 'Highlight phase này?', kind: 'boolean' },
      { name: 'featured_badge', label: 'Nội dung badge highlight', kind: 'text' },
      {
        name: 'sessions',
        label: 'Các buổi trong phase',
        kind: 'list-object',
        itemFields: [
          { name: 'title', label: 'Tiêu đề buổi', kind: 'text' },
          { name: 'description', label: 'Mô tả buổi', kind: 'textarea' },
        ],
      },
    ],
  },
  'roadmap.outcomes': {
    label: 'Kết quả tốt nghiệp (4 con số)',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'value', label: 'Giá trị (vd "5+")', kind: 'text' },
      { name: 'label', label: 'Mô tả', kind: 'text' },
    ],
  },
  'roadmap.honest_note': { label: 'Cam kết trung thực (HTML)', kind: 'html' },

  // ---------- Instructor ----------
  'instructor.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'instructor.eyebrow_icon': { label: 'Icon eyebrow', kind: 'text', help: ICON_HELP },
  'instructor.headline': { label: 'Tiêu đề', kind: 'text' },
  'instructor.cards': {
    label: 'Các thẻ giảng viên',
    kind: 'list-object',
    itemTitleField: 'name',
    itemFields: [
      { name: 'eyebrow', label: 'Vai trò (eyebrow)', kind: 'text' },
      { name: 'eyebrow_color', label: 'Màu eyebrow', kind: 'select', options: ['neon', 'purple'] },
      { name: 'name', label: 'Tên hiển thị', kind: 'text' },
      { name: 'icon', label: 'Icon', kind: 'text', help: ICON_HELP },
      { name: 'icon_color', label: 'Màu icon', kind: 'select', options: ['neon', 'purple'] },
      { name: 'card_border', label: 'Class viền card (để trống nếu không cần)', kind: 'text' },
      { name: 'bullets', label: 'Bullet points (mỗi dòng 1 item, hỗ trợ HTML)', kind: 'list-string' },
      { name: 'note', label: 'Ghi chú dưới (HTML, để trống nếu không có)', kind: 'html' },
      { name: 'note_icon', label: 'Icon ghi chú', kind: 'text', help: ICON_HELP },
      { name: 'note_icon_color', label: 'Class màu icon ghi chú', kind: 'text' },
    ],
  },
  'instructor.combo_note': { label: 'Ghi chú combo cuối (HTML)', kind: 'html' },

  // ---------- Final CTA ----------
  'final_cta.headline': { label: 'Tiêu đề', kind: 'text' },
  'final_cta.subhead': { label: 'Mô tả', kind: 'textarea' },
  'final_cta.cta_label': { label: 'Nhãn nút', kind: 'text' },
  'final_cta.cta_href': { label: 'Link nút', kind: 'text' },
  'final_cta.footer_note': { label: 'Ghi chú dưới nút', kind: 'text' },

  // ---------- Pricing ----------
  'pricing.eyebrow': { label: 'Eyebrow', kind: 'text' },
  'pricing.headline': { label: 'Tiêu đề (HTML)', kind: 'html' },
  'pricing.subhead': { label: 'Mô tả', kind: 'textarea' },
  'pricing.start_date': { label: 'Ngày khai giảng (YYYY-MM-DD)', kind: 'text' },
  'pricing.deadline': { label: 'Hạn đăng ký (YYYY-MM-DD)', kind: 'text' },
  'pricing.tiers': {
    label: 'Các gói học (add/remove tự do)',
    kind: 'list-object',
    itemTitleField: 'name',
    itemFields: [
      { name: 'name', label: 'Tên gói', kind: 'text' },
      { name: 'eyebrow', label: 'Phân loại (Cá nhân, Cặp đôi...)', kind: 'text' },
      { name: 'description', label: 'Mô tả ngắn', kind: 'text' },
      { name: 'price', label: 'Giá hiển thị (vd "8.9tr")', kind: 'text' },
      { name: 'savings', label: 'Tiết kiệm hoặc giá gốc', kind: 'text' },
      { name: 'savings_strike', label: 'Gạch ngang giá gốc?', kind: 'boolean' },
      { name: 'includes', label: 'Quyền lợi (mỗi dòng 1 item)', kind: 'list-string' },
      { name: 'cta_label', label: 'Nhãn nút', kind: 'text' },
      {
        name: 'style',
        label: 'Style card',
        kind: 'select',
        options: ['default', 'accent', 'highlight', 'purple'],
      },
      { name: 'badge', label: 'Ribbon badge (vd "Khuyến nghị", để trống nếu không có)', kind: 'text' },
    ],
  },

  // ---------- Form ----------
  'form.headline': { label: 'Tiêu đề form', kind: 'text' },
  'form.subhead': { label: 'Mô tả form', kind: 'textarea' },
  'form.field_name': { label: 'Label ô Họ tên', kind: 'text' },
  'form.field_email': { label: 'Label ô Email', kind: 'text' },
  'form.field_phone': { label: 'Label ô Số điện thoại', kind: 'text' },
  'form.field_message': { label: 'Label ô Câu hỏi', kind: 'text' },
  'form.submit_label': { label: 'Nhãn nút Submit', kind: 'text' },
  'form.success_message': { label: 'Thông báo thành công', kind: 'text' },
  'form.error_message': { label: 'Thông báo lỗi', kind: 'text' },

  // ---------- FAQ ----------
  'faq.headline': { label: 'Tiêu đề FAQ', kind: 'text' },
  'faq.items': {
    label: 'Câu hỏi thường gặp (add/remove tự do)',
    kind: 'list-object',
    itemTitleField: 'q',
    itemFields: [
      { name: 'q', label: 'Câu hỏi', kind: 'text' },
      { name: 'a', label: 'Câu trả lời', kind: 'textarea' },
    ],
  },

  // ---------- Footer ----------
  'footer.tagline': { label: 'Tagline', kind: 'text' },
  'footer.copyright': { label: 'Copyright', kind: 'text' },
  'footer.contacts': {
    label: 'Liên hệ',
    kind: 'list-object',
    itemTitleField: 'label',
    itemFields: [
      { name: 'label', label: 'Loại (Email, Zalo...)', kind: 'text' },
      { name: 'value', label: 'Giá trị hiển thị', kind: 'text' },
      { name: 'href', label: 'Link', kind: 'text' },
    ],
  },
};

// Auto-detect kind for keys missing from schema (graceful fallback).
export function inferKind(value: unknown): FieldKind {
  if (typeof value === 'string') {
    if (value.length > 120 || value.includes('\n')) return 'textarea';
    return 'text';
  }
  if (Array.isArray(value)) return 'list-object'; // best-effort; UI shows JSON
  return 'textarea';
}
